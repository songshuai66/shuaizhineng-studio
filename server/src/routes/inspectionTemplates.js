const express = require('express');
const router = express.Router();

// GET /api/inspection-templates
router.get('/', (req, res) => {
 const db = req.db;
 const { page = 1, pageSize = 20, business_line = '' } = req.query;
 const offset = (page - 1) * pageSize;
 let where = 'WHERE status = 1';
 const params = [];
 if (business_line) { where += ' AND business_line = ?'; params.push(business_line); }

 const total = db.prepare(`SELECT COUNT(*) as count FROM inspection_templates ${where}`).get(...params).count;
 const list = db.prepare(`SELECT * FROM inspection_templates ${where} ORDER BY sort_order ASC, created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
 res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/inspection-templates/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT * FROM inspection_templates WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '验收模板不存在' });
  res.json({ code: 200, data: item });
});

// POST /api/inspection-templates
router.post('/', (req, res) => {
  const db = req.db;
 const { name, items, sort_order, business_line, node_ids } = req.body;
 if (!name) return res.status(400).json({ code: 400, message: '模板名称不能为空' });
 const nodeIdsJson = Array.isArray(node_ids) ? JSON.stringify(node_ids) : (node_ids || '[]');
 const result = db.prepare('INSERT INTO inspection_templates (name, items, sort_order, business_line, node_ids, status, created_by) VALUES (?, ?, ?, ?, ?, 1, ?)').run(name, items, sort_order || 0, business_line || '智能整装', nodeIdsJson, req.user?.id);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/inspection-templates/:id
router.put('/:id', (req, res) => {
  const db = req.db;
 const { name, items, sort_order, status, business_line, node_ids } = req.body;
 const nodeIdsJson = Array.isArray(node_ids) ? JSON.stringify(node_ids) : (node_ids || '[]');
 db.prepare('UPDATE inspection_templates SET name=?, items=?, sort_order=?, status=?, business_line=?, node_ids=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name, items, sort_order, status, business_line, nodeIdsJson, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/inspection-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE inspection_templates SET status = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;