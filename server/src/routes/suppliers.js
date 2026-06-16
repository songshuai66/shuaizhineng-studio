const express = require('express');
const router = express.Router();

// GET /api/suppliers
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE status = 1';
    const params = [];
    if (keyword) { where += ' AND (name LIKE ? OR contact LIKE ? OR phone LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM suppliers ${where}`).get(...params).count;
    const list = db.prepare(`SELECT * FROM suppliers ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/suppliers/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const item = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
    if (!item) return res.status(404).json({ code: 404, message: '供应商不存在' });
    res.json({ code: 200, data: item });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/suppliers
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, contact, phone, address, products, settlement_type, remark, status } = req.body;
    if (!name) return res.status(400).json({ code: 400, message: '供应商名称不能为空' });
    const result = db.prepare('INSERT INTO suppliers (name, contact, phone, address, products, settlement_type, remark, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(name, contact, phone, address, products, settlement_type || '月结', remark, status ?? 1);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/suppliers/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { name, contact, phone, address, products, settlement_type, remark, status } = req.body;
    db.prepare('UPDATE suppliers SET name=?, contact=?, phone=?, address=?, products=?, settlement_type=?, remark=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
      .run(name, contact, phone, address, products, settlement_type, remark, status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/suppliers/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('UPDATE suppliers SET status = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
