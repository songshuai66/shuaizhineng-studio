const express = require('express');
const router = express.Router();

// GET /api/daily-finance
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page = 1, pageSize = 20, type = '', category = '', start_date = '', end_date = '', business_line = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (type) { where += ' AND type = ?'; params.push(type); }
    if (category) { where += ' AND category = ?'; params.push(category); }
    if (start_date) { where += ' AND transaction_on >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND transaction_on <= ?'; params.push(end_date); }
    if (business_line) { where += ' AND business_line = ?'; params.push(business_line); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM daily_transactions ${where}`).get(...params).count;
    const list = db.prepare(`SELECT * FROM daily_transactions ${where} ORDER BY transaction_on DESC, created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

    // 日收支汇总
    const summary = db.prepare(`SELECT type, COALESCE(SUM(amount), 0) as total FROM daily_transactions ${where} GROUP BY type`).all(...params);

    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/daily-finance
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { type, category, amount, description, vouchers, transaction_on } = req.body;
    if (!type || !amount) return res.status(400).json({ code: 400, message: '缺少必填字段' });
    const result = db.prepare('INSERT INTO daily_transactions (type, category, amount, description, vouchers, operator_id, transaction_on) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(type, category, amount, description, vouchers, req.user?.id, transaction_on || new Date().toISOString().slice(0, 10));
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/daily-finance/:id
router.put('/:id', (req, res) => {
  try {
    const db = req.db;
    const { type, category, amount, description, vouchers, transaction_on } = req.body;
    db.prepare('UPDATE daily_transactions SET type=?, category=?, amount=?, description=?, vouchers=?, transaction_on=? WHERE id=?')
      .run(type, category, amount, description, vouchers, transaction_on, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/daily-finance/:id
router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    db.prepare('DELETE FROM daily_transactions WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/daily-finance/import — 批量导入
router.post('/import', (req, res) => {
  try {
    const db = req.db;
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ code: 400, message: '导入数据不能为空' });
    }
    const insert = db.prepare(
      'INSERT INTO daily_transactions (type, category, amount, description, vouchers, operator_id, transaction_on) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const importAll = db.transaction((items) => {
      for (const r of items) {
        insert.run(r.type, r.category, r.amount, r.description || '', r.vouchers || null, req.user?.id, r.transaction_on || new Date().toISOString().slice(0, 10));
      }
    });
    importAll(records);
    res.json({ code: 200, message: `成功导入 ${records.length} 条记录` });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
