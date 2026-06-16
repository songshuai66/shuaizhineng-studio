const express = require('express');
const router = express.Router();

// GET /api/design-templates
router.get('/', (req, res) => {
 const db = req.db;
 const { page = 1, pageSize = 20, type = '', business_line = '' } = req.query;
 const offset = (page - 1) * pageSize;
 let where = 'WHERE status = 1';
 const params = [];
 if (type) { where += ' AND type = ?'; params.push(type); }
 if (business_line) { where += ' AND business_line = ?'; params.push(business_line); }

 const total = db.prepare(`SELECT COUNT(*) as count FROM design_templates ${where}`).get(...params).count;
 const list = db.prepare(`SELECT * FROM design_templates ${where} ORDER BY sort_order ASC, created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
 res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/design-templates/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT * FROM design_templates WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '方案模板不存在' });
  res.json({ code: 200, data: item });
});

// POST /api/design-templates
router.post('/', (req, res) => {
  const db = req.db;
 const { name, type, description, items, product_count, total_price, sort_order, business_line } = req.body;
 if (!name) return res.status(400).json({ code: 400, message: '模板名称不能为空' });
 const result = db.prepare('INSERT INTO design_templates (name, type, description, items, product_count, total_price, sort_order, business_line, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)')
 .run(name, type || 'design', description, items, product_count || 0, total_price || 0, sort_order || 0, business_line || '智能整装', req.user?.id);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/design-templates/:id
router.put('/:id', (req, res) => {
  const db = req.db;
 const { name, type, description, items, product_count, total_price, sort_order, status, business_line } = req.body;
 db.prepare('UPDATE design_templates SET name=?, type=?, description=?, items=?, product_count=?, total_price=?, sort_order=?, status=?, business_line=?, updated_at=bjnow() WHERE id=?')
 .run(name, type, description, items, product_count, total_price, sort_order, status, business_line, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/design-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE design_templates SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
