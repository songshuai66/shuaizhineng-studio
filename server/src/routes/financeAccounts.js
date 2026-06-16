const express = require('express');
const router = express.Router();

// GET /api/finance-accounts
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const list = db.prepare('SELECT * FROM finance_accounts WHERE status = 1 ORDER BY created_at DESC').all();
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/finance-accounts/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const item = db.prepare('SELECT * FROM finance_accounts WHERE id = ?').get(req.params.id);
    if (!item) return res.status(404).json({ code: 404, message: '账户不存在' });
    res.json({ code: 200, data: item });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-accounts
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, account_type, account_no, balance } = req.body;
    if (!name) return res.status(400).json({ code: 400, message: '账户名称不能为空' });
    const result = db.prepare('INSERT INTO finance_accounts (name, account_type, account_no, balance) VALUES (?, ?, ?, ?)').run(name, account_type || 'bank', account_no, balance || 0);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/finance-accounts/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { name, account_type, account_no, balance, status, remark } = req.body;
    db.prepare('UPDATE finance_accounts SET name=?, account_type=?, account_no=?, balance=COALESCE(?, balance), status=COALESCE(?, status), remark=COALESCE(?, remark) WHERE id=?')
      .run(name, account_type, account_no, balance ?? null, status ?? null, remark ?? null, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/finance-accounts/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('UPDATE finance_accounts SET status = 0 WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-accounts/transfer — 账户间转账
router.post('/transfer', (req, res) => {
  const db = req.db;
  try {
    const { from_account_id, to_account_id, amount, remark } = req.body;
    if (!from_account_id || !to_account_id || !amount) {
      return res.status(400).json({ code: 400, message: '缺少必填字段' });
    }
    if (from_account_id === to_account_id) {
      return res.status(400).json({ code: 400, message: '不能转给同一个账户' });
    }
    const fromAccount = db.prepare('SELECT * FROM finance_accounts WHERE id = ? AND status = 1').get(from_account_id);
    const toAccount = db.prepare('SELECT * FROM finance_accounts WHERE id = ? AND status = 1').get(to_account_id);
    if (!fromAccount) return res.status(404).json({ code: 404, message: '转出账户不存在或已禁用' });
    if (!toAccount) return res.status(404).json({ code: 404, message: '转入账户不存在或已禁用' });
    if (fromAccount.balance < amount) {
      return res.status(400).json({ code: 400, message: '转出账户余额不足' });
    }

    const transfer = db.transaction(() => {
      db.prepare('UPDATE finance_accounts SET balance = balance - ? WHERE id = ?').run(amount, from_account_id);
      db.prepare('UPDATE finance_accounts SET balance = balance + ? WHERE id = ?').run(amount, to_account_id);
      const { generateSerialNo } = require('../utils/serialNo');
      const date = new Date().toISOString().slice(0, 10);
      const no1 = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
      db.prepare(`INSERT INTO finance_transactions (transaction_no, account_id, type, category, amount, balance_after, counterparty, summary, remark, operator_id, transaction_on)
        VALUES (?, ?, 'expense', '转账转出', ?, ?, ?, ?, ?, ?, ?)`).run(no1, from_account_id, amount, fromAccount.balance - amount, toAccount.name, remark || '账户转账', remark || '', req.user?.id, date);
      const no2 = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
      db.prepare(`INSERT INTO finance_transactions (transaction_no, account_id, type, category, amount, balance_after, counterparty, summary, remark, operator_id, transaction_on)
        VALUES (?, ?, 'income', '转账转入', ?, ?, ?, ?, ?, ?, ?)`).run(no2, to_account_id, amount, toAccount.balance + amount, fromAccount.name, remark || '账户转账', remark || '', req.user?.id, date);
    });
    transfer();
    res.json({ code: 200, message: '转账成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
