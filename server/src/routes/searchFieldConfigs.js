const express = require('express');
const router = express.Router();

// GET /api/search-field-configs
router.get('/', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT * FROM search_field_configs ORDER BY sort_order ASC, id ASC').all();
  res.json({ code: 200, data: list });
});

// POST /api/search-field-configs
router.post('/', (req, res) => {
  const db = req.db;
  const { field_name, field_label, field_type, options, visible, sort_order } = req.body;
  if (!field_name || !field_label) return res.status(400).json({ code: 400, message: '字段名和标签不能为空' });
  const result = db.prepare(
    'INSERT INTO search_field_configs (field_name, field_label, field_type, options, visible, sort_order) VALUES (?,?,?,?,?,?)'
  ).run(field_name, field_label, field_type || 'text', options, visible ? 1 : 0, sort_order || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/search-field-configs/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { field_name, field_label, field_type, options, visible, sort_order } = req.body;
  db.prepare(
    'UPDATE search_field_configs SET field_name=?, field_label=?, field_type=?, options=?, visible=?, sort_order=? WHERE id=?'
  ).run(field_name, field_label, field_type, options, visible ? 1 : 0, sort_order, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/search-field-configs/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM search_field_configs WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
