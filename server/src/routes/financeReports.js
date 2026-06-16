const express = require('express');
const router = express.Router();

// GET /api/finance-reports/monthly — 月度收支报表
router.get('/monthly', (req, res) => {
  try {
    const db = req.db;
    const { year } = req.query;
    const targetYear = year || new Date().getFullYear().toString();
    const rows = db.prepare(`
      SELECT substr(transaction_on, 1, 7) as month,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense
      FROM finance_transactions
      WHERE transaction_on LIKE ? AND approval_status != 'voided'
      GROUP BY month
      ORDER BY month ASC
    `).all(`${targetYear}%`);

    const list = rows.map(r => ({
      ...r,
      profit: r.income - r.expense,
    }));

    const summary = {
      year: targetYear,
      total_income: list.reduce((s, r) => s + r.income, 0),
      total_expense: list.reduce((s, r) => s + r.expense, 0),
      total_profit: list.reduce((s, r) => s + r.profit, 0),
    };

    res.json({ code: 200, data: { list, summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/finance-reports/by-category — 按类别支出分析
router.get('/by-category', (req, res) => {
  try {
    const db = req.db;
    const { start_date, end_date } = req.query;
    let where = "WHERE type = 'expense' AND approval_status != 'voided'";
    const params = [];
    if (start_date) { where += ' AND transaction_on >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND transaction_on <= ?'; params.push(end_date); }

    const list = db.prepare(`
      SELECT category,
        COUNT(*) as count,
        COALESCE(SUM(amount), 0) as total_amount,
        ROUND(COALESCE(SUM(amount), 0) * 100.0 / (SELECT COALESCE(SUM(amount), 0) FROM finance_transactions ${where}), 2) as percentage
      FROM finance_transactions ${where}
      GROUP BY category
      ORDER BY total_amount DESC
    `).all(...params);

    const totalExpense = list.reduce((s, r) => s + r.total_amount, 0);
    res.json({ code: 200, data: { list, total_expense: totalExpense } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/finance-reports/by-project — 项目利润排行
router.get('/by-project', (req, res) => {
  try {
    const db = req.db;
    const { start_date, end_date } = req.query;
    let where = "AND ft.approval_status != 'voided'";
    const params = [];
    if (start_date) { where += ' AND ft.transaction_on >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND ft.transaction_on <= ?'; params.push(end_date); }

    const list = db.prepare(`
      SELECT p.id as project_id, p.name as project_name, p.status, p.contract_price, p.business_line,
        COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE project_id = p.id AND type = 'income' ${where}), 0) as income,
        COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE project_id = p.id AND type = 'expense' ${where}), 0) as expense
      FROM projects p
      WHERE EXISTS (SELECT 1 FROM finance_transactions ft WHERE ft.project_id = p.id ${where})
      ORDER BY (COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE project_id = p.id AND type = 'income' ${where}), 0) - COALESCE((SELECT SUM(amount) FROM finance_transactions WHERE project_id = p.id AND type = 'expense' ${where}), 0)) DESC
      LIMIT 20
    `).all(...params);

    const listWithProfit = list.map(r => ({ ...r, profit: r.income - r.expense }));
    res.json({ code: 200, data: { list: listWithProfit } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/finance-reports/cashflow — 账户现金流
router.get('/cashflow', (req, res) => {
  try {
    const db = req.db;
    const { year } = req.query;
    const targetYear = year || new Date().getFullYear().toString();

    const accounts = db.prepare('SELECT id, name FROM finance_accounts WHERE status = 1').all();
    const list = [];
    for (const acc of accounts) {
      const monthly = db.prepare(`
        SELECT substr(ft.transaction_on, 1, 7) as month,
          COALESCE(SUM(CASE WHEN ft.type = 'income' THEN ft.amount ELSE 0 END), 0) as inflow,
          COALESCE(SUM(CASE WHEN ft.type = 'expense' THEN ft.amount ELSE 0 END), 0) as outflow
        FROM finance_transactions ft
        WHERE ft.account_id = ? AND ft.transaction_on LIKE ? AND ft.approval_status != 'voided'
        GROUP BY month
        ORDER BY month ASC
      `).all(acc.id, `${targetYear}%`);
      const total_inflow = monthly.reduce((s, r) => s + r.inflow, 0);
      const total_outflow = monthly.reduce((s, r) => s + r.outflow, 0);
      list.push({
        account_id: acc.id,
        account_name: acc.name,
        monthly,
        total_inflow,
        total_outflow,
        net_flow: total_inflow - total_outflow,
      });
    }

    res.json({ code: 200, data: { list, year: targetYear } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
