const express = require('express');
const router = express.Router();

// GET /api/design-models?model_type=light
router.get('/', (req, res) => {
  const db = req.db;
  const { model_type } = req.query;
  let sql = 'SELECT * FROM design_models WHERE 1=1';
  const params = [];
  if (model_type) { sql += ' AND model_type = ?'; params.push(model_type); }
  sql += ' ORDER BY id DESC';
  res.json({ code: 200, data: db.prepare(sql).all(...params) });
});

// POST /api/design-models
router.post('/', (req, res) => {
  const db = req.db;
  const { name, model_type, shape, params, category_id } = req.body;
  if (!name) return res.status(400).json({ code: 400, message: 'name is required' });
  const user_id = req.user?.id || null;
  const result = db.prepare(
    'INSERT INTO design_models (name, model_type, shape, params, category_id, user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, model_type || 'light', shape || 'circle', JSON.stringify(params || {}), category_id || null, user_id);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/design-models/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, shape, params, category_id } = req.body;
  const existing = db.prepare('SELECT * FROM design_models WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '未找到' });
  db.prepare(
    'UPDATE design_models SET name = ?, shape = ?, params = ?, category_id = ?, updated_at = bjnow() WHERE id = ?'
  ).run(name ?? existing.name, shape ?? existing.shape, params ? JSON.stringify(params) : existing.params, category_id !== undefined ? category_id : existing.category_id, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/design-models/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM design_models WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

// PUT /api/design-models/:id/associate — 关联/更换分类
router.put('/:id/associate', (req, res) => {
  const db = req.db;
  const { category_id } = req.body;
  db.prepare('UPDATE design_models SET category_id = ?, updated_at = bjnow() WHERE id = ?').run(category_id, req.params.id);
  res.json({ code: 200, message: '关联成功' });
});

module.exports = router;
