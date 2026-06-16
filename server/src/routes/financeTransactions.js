const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/finance-transactions
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page = 1, pageSize = 20, account_id = '', type = '', category = '', start_date = '', end_date = '', reference_type = '', approval_status = '', keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (account_id) { where += ' AND ft.account_id = ?'; params.push(account_id); }
    if (type) { where += ' AND ft.type = ?'; params.push(type); }
    if (category) { where += ' AND ft.category = ?'; params.push(category); }
    if (start_date) { where += ' AND ft.transaction_on >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND ft.transaction_on <= ?'; params.push(end_date); }
    if (reference_type) { where += ' AND ft.reference_type = ?'; params.push(reference_type); }
    if (approval_status) { where += ' AND ft.approval_status = ?'; params.push(approval_status); }
    if (keyword) { where += ' AND (ft.counterparty LIKE ? OR ft.remark LIKE ? OR ft.transaction_no LIKE ? OR ft.summary LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM finance_transactions ft ${where}`).get(...params).count;
    const list = db.prepare(`
      SELECT ft.*, fa.name as account_name, p.name as project_name, c.name as customer_name
      FROM finance_transactions ft
      LEFT JOIN finance_accounts fa ON ft.account_id = fa.id
      LEFT JOIN projects p ON ft.project_id = p.id
      LEFT JOIN customers c ON p.customer_id = c.id
      ${where}
      ORDER BY ft.transaction_on DESC, ft.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), offset);

    const summary = db.prepare(`SELECT type, COALESCE(SUM(amount), 0) as total FROM finance_transactions ft ${where} GROUP BY type`).all(...params);

    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-transactions
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { account_id, project_id, type, category, amount, reference_type, reference_no, counterparty, vouchers, remark, summary, transaction_on } = req.body;
    if (!type || !amount) return res.status(400).json({ code: 400, message: '缺少必填字段(type/amount)' });

    const transaction_no = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
    let balance_after = null;
    if (account_id) {
      const account = db.prepare('SELECT balance FROM finance_accounts WHERE id = ? AND status = 1').get(account_id);
      if (!account) return res.status(404).json({ code: 404, message: '账户不存在或已禁用' });
      balance_after = type === 'income' ? account.balance + amount : account.balance - amount;
      db.prepare('UPDATE finance_accounts SET balance = ? WHERE id = ?').run(balance_after, account_id);
    }

    const result = db.prepare(`
      INSERT INTO finance_transactions
        (transaction_no, account_id, project_id, type, category, amount, balance_after,
         reference_type, reference_no, counterparty, vouchers, remark, summary, operator_id, transaction_on)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(transaction_no, account_id || null, project_id || null, type, category || '其他',
      amount, balance_after, reference_type || 'manual', reference_no || null,
      counterparty || null, vouchers ? JSON.stringify(vouchers) : null, remark || null,
      summary || null, req.user?.id, transaction_on || new Date().toISOString().slice(0, 10));

    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid, transaction_no, balance_after } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/finance-transactions/:id — 软删除（作废）
router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    const trans = db.prepare('SELECT * FROM finance_transactions WHERE id = ?').get(req.params.id);
    if (!trans) return res.status(404).json({ code: 404, message: '记录不存在' });
    if (trans.account_id) {
      const account = db.prepare('SELECT balance FROM finance_accounts WHERE id = ?').get(trans.account_id);
      if (account) {
        const newBalance = trans.type === 'income' ? account.balance - trans.amount : account.balance + trans.amount;
        db.prepare('UPDATE finance_accounts SET balance = ? WHERE id = ?').run(newBalance, trans.account_id);
      }
    }
    db.prepare("UPDATE finance_transactions SET approval_status = 'voided', updated_at = datetime('now','localtime') WHERE id = ?").run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
