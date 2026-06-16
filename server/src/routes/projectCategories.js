const express = require('express');
const router = express.Router();

// GET /api/project-categories
router.get('/', (req, res) => {
  const db = req.db;
  // ?all=1 时返回全部（管理页），否则只返回启用的（业务下拉框）
  const showAll = req.query.all === '1';
  const where = showAll ? '' : 'WHERE status = 1';
  const list = db.prepare(`SELECT * FROM project_categories ${where} ORDER BY sort_order ASC, created_at DESC`).all();
  res.json({ code: 200, data: { list } });
});

// GET /api/project-categories/:id (含节点)
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT * FROM project_categories WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '项目分类不存在' });
  item.nodes = db.prepare('SELECT * FROM category_nodes WHERE category_id = ? ORDER BY sort_order ASC').all(req.params.id);
  res.json({ code: 200, data: item });
});

// POST /api/project-categories
router.post('/', (req, res) => {
  const db = req.db;
  const { name, code, description, sort_order, nodes = [] } = req.body;
  if (!name) return res.status(400).json({ code: 400, message: '分类名称不能为空' });
  try {
    const result = db.prepare('INSERT INTO project_categories (name, code, description, sort_order) VALUES (?, ?, ?, ?)')
      .run(name, code || null, description || null, sort_order || 0);
    const catId = result.lastInsertRowid;

    if (nodes.length > 0) {
      const insertNode = db.prepare('INSERT INTO category_nodes (category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      for (const n of nodes) {
        insertNode.run(catId, n.name, n.sort_order || 0, n.estimated_days || 0, n.is_inspection_needed || 0, n.is_acceptance_needed || 0, n.is_signature_needed || 0, n.estimated_labor_cost || 0, n.estimated_material_cost || 0, n.triggers_project_start || 0, n.triggers_project_finish || 0, n.triggers_project_acceptance || 0);
      }
    }
    res.json({ code: 200, message: '创建成功', data: { id: catId } });
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(400).json({ code: 400, message: '分类编码已存在' });
    throw e;
  }
});

// PUT /api/project-categories/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, code, description, sort_order, status, nodes } = req.body;
  db.prepare('UPDATE project_categories SET name=?, code=?, description=?, sort_order=?, status=? WHERE id=?')
    .run(name, code, description, sort_order, status, req.params.id);

  // 仅在明确传入 nodes 时才重建节点
  if (nodes != null) {
    db.prepare('DELETE FROM category_nodes WHERE category_id = ?').run(req.params.id);
    const insertNode = db.prepare('INSERT INTO category_nodes (category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    for (const n of nodes) {
      insertNode.run(parseInt(req.params.id), n.name, n.sort_order || 0, n.estimated_days || 0, n.is_inspection_needed || 0, n.is_acceptance_needed || 0, n.is_signature_needed || 0, n.estimated_labor_cost || 0, n.estimated_material_cost || 0, n.triggers_project_start || 0, n.triggers_project_finish || 0, n.triggers_project_acceptance || 0);
    }
  }
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/project-categories/:id (级联删除节点)
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM category_nodes WHERE category_id = ?').run(req.params.id);
  db.prepare('UPDATE project_categories SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '已删除（节点已级联清除）' });
});

module.exports = router;
