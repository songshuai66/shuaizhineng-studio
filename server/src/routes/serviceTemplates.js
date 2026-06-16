const express = require('express');
const router = express.Router();

// GET /api/service-templates
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, category = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE status = 1';
  const params = [];
  if (category) { where += ' AND category = ?'; params.push(category); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM service_templates ${where}`).get(...params).count;
  const list = db.prepare(`SELECT * FROM service_templates ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// POST /api/service-templates
router.post('/', (req, res) => {
  const db = req.db;
  const { name, category, description, items, estimated_hours } = req.body;
  if (!name) return res.status(400).json({ code: 400, message: '模板名称不能为空' });
  const result = db.prepare('INSERT INTO service_templates (name, category, description, items, estimated_hours) VALUES (?, ?, ?, ?, ?)').run(name, category, description, items, estimated_hours || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/service-templates/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, category, description, items, estimated_hours, status } = req.body;
  db.prepare('UPDATE service_templates SET name=?, category=?, description=?, items=?, estimated_hours=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name, category, description, items, estimated_hours, status, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/service-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE service_templates SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
