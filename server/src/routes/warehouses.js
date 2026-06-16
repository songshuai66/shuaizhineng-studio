const express = require('express');
const router = express.Router();

// GET /api/warehouses
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const list = db.prepare('SELECT w.*, u.display_name as manager_name FROM warehouses w LEFT JOIN users u ON w.manager_id = u.id WHERE w.status = 1 ORDER BY w.created_at DESC').all();
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/warehouses/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const item = db.prepare('SELECT * FROM warehouses WHERE id = ?').get(req.params.id);
    if (!item) return res.status(404).json({ code: 404, message: '仓库不存在' });
    res.json({ code: 200, data: item });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/warehouses
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, address, manager_id, remark, status } = req.body;
    if (!name) return res.status(400).json({ code: 400, message: '仓库名称不能为空' });
    const result = db.prepare('INSERT INTO warehouses (name, address, manager_id, remark, status) VALUES (?, ?, ?, ?, ?)').run(name, address, manager_id, remark, status ?? 1);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/warehouses/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { name, address, manager_id, remark, status } = req.body;
    db.prepare('UPDATE warehouses SET name=?, address=?, manager_id=?, remark=?, status=? WHERE id=?').run(name, address, manager_id, remark, status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/warehouses/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('UPDATE warehouses SET status = 0 WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
