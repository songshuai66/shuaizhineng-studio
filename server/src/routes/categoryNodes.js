const express = require('express');
const router = express.Router();

// GET /api/category-nodes?category_id=
router.get('/', (req, res) => {
  const db = req.db;
  const { category_id } = req.query;
  if (!category_id) return res.status(400).json({ code: 400, message: '缺少 category_id' });
  const list = db.prepare('SELECT * FROM category_nodes WHERE category_id = ? ORDER BY sort_order ASC').all(category_id);
  res.json({ code: 200, data: { list } });
});

// POST /api/category-nodes
router.post('/', (req, res) => {
  const db = req.db;
  const { category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance } = req.body;
  if (!category_id || !name) return res.status(400).json({ code: 400, message: '缺少必填字段' });
  const result = db.prepare('INSERT INTO category_nodes (category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(category_id, name, sort_order || 0, estimated_days || 0, is_inspection_needed || 0, is_acceptance_needed || 0, is_signature_needed || 0, estimated_labor_cost || 0, estimated_material_cost || 0, triggers_project_start || 0, triggers_project_finish || 0, triggers_project_acceptance || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/category-nodes/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const allowed = ['name', 'sort_order', 'estimated_days', 'is_inspection_needed', 'is_acceptance_needed', 'is_signature_needed', 'estimated_labor_cost', 'estimated_material_cost', 'triggers_project_start', 'triggers_project_finish', 'triggers_project_acceptance'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (key in req.body) { sets.push(`${key} = ?`); params.push(req.body[key]); }
  }
  if (sets.length === 0) return res.status(400).json({ code: 400, message: '没有需要更新的字段' });
  params.push(req.params.id);
  db.prepare(`UPDATE category_nodes SET ${sets.join(', ')} WHERE id = ?`).run(...params);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/category-nodes/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM category_nodes WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

// POST /api/category-nodes/copy — 从一个分类复制节点到另一个分类
router.post('/copy', (req, res) => {
  const db = req.db;
  const { from_category_id, to_category_id } = req.body;
  if (!from_category_id || !to_category_id) return res.status(400).json({ code: 400, message: '缺少必填字段' });
  const nodes = db.prepare('SELECT * FROM category_nodes WHERE category_id = ? ORDER BY sort_order').all(from_category_id);
  if (nodes.length === 0) return res.status(404).json({ code: 404, message: '源分类没有节点' });
  const insertNode = db.prepare('INSERT INTO category_nodes (category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const t = db.transaction(() => {
    for (const n of nodes) insertNode.run(to_category_id, n.name, n.sort_order, n.estimated_days, n.is_inspection_needed, n.is_acceptance_needed, n.is_signature_needed, n.estimated_labor_cost, n.estimated_material_cost, n.triggers_project_start, n.triggers_project_finish, n.triggers_project_acceptance);
  });
  t();
  res.json({ code: 200, message: `已从分类${from_category_id}复制${nodes.length}个节点`, data: { count: nodes.length } });
});

module.exports = router;
