const express = require('express');
const router = express.Router();

// GET /api/finance/project — 项目维度的财务数据
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page = 1, pageSize = 20, project_id = '', business_line = '', status = '', start_date = '', end_date = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND p.id = ?'; params.push(project_id); }
    if (business_line) { where += ' AND p.business_line = ?'; params.push(business_line); }
    if (status) { where += ' AND p.status = ?'; params.push(status); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM projects p ${where}`).get(...params).count;

    const list = [];
    const projects = db.prepare(`
      SELECT p.id, p.name as project_name, p.status, p.contract_price, p.total_cost, p.profit_price, p.business_line,
        c.name as customer_name,
        p.created_at
      FROM projects p
      LEFT JOIN customers c ON p.customer_id = c.id
      ${where}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), offset);

    for (const p of projects) {
      const income = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM finance_transactions WHERE project_id = ? AND type = 'income' AND approval_status != 'voided'").get(p.id).total;
      const expense = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM finance_transactions WHERE project_id = ? AND type = 'expense' AND approval_status != 'voided'").get(p.id).total;
      const lastDate = db.prepare("SELECT MAX(transaction_on) as dt FROM finance_transactions WHERE project_id = ? AND approval_status != 'voided'").get(p.id).dt;
      list.push({ ...p, income, expense, last_transaction_date: lastDate });
    }

    const summary = {
      project_count: total,
      total_contract: projects.reduce((s, p) => s + (p.contract_price || 0), 0),
      total_income: list.reduce((s, p) => s + p.income, 0),
      total_expense: list.reduce((s, p) => s + p.expense, 0),
    };

    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/finance/project/:id/transactions — 项目交易明细
router.get('/:id/transactions', (req, res) => {
  try {
    const db = req.db;
    const list = db.prepare(`
      SELECT ft.*, fa.name as account_name
      FROM finance_transactions ft
      LEFT JOIN finance_accounts fa ON ft.account_id = fa.id
      WHERE ft.project_id = ? AND ft.approval_status != 'voided'
      ORDER BY ft.transaction_on DESC
      LIMIT 50
    `).all(req.params.id);
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
