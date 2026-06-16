const express = require('express');
const router = express.Router();

// GET /api/service-status-templates
router.get('/', (req, res) => {
  const db = req.db;
  const { parent = '', parent_type = 'business_line' } = req.query;

  // business_line 类型从 project_categories + category_nodes 读取
  if (parent_type === 'business_line') {
    let catWhere = 'WHERE pc.status = 1';
    const catParams = [];
    if (parent) {
      catWhere += ' AND pc.name = ?';
      catParams.push(parent);
    }
    const categories = db.prepare(`SELECT pc.id, pc.name FROM project_categories pc ${catWhere}`).all(...catParams);
    const grouped = {};
    for (const cat of categories) {
      const nodes = db.prepare('SELECT * FROM category_nodes WHERE category_id = ? ORDER BY sort_order ASC').all(cat.id);
      if (!grouped[cat.name]) grouped[cat.name] = [];
      for (const n of nodes) {
        grouped[cat.name].push({
          id: n.id,
          node_name: n.name,
          sort_order: n.sort_order,
          visible: 1,
          required: 0,
          color: '',
          estimated_days: n.estimated_days,
          is_inspection_needed: n.is_inspection_needed,
          is_acceptance_needed: n.is_acceptance_needed,
          category_id: n.category_id,
        });
      }
    }
    return res.json({ code: 200, data: grouped });
  }

  let where = 'WHERE status = 1 AND parent_type = ?';
  const params = [parent_type];
  if (parent) {
    where += ' AND business_line = ?';
    params.push(parent);
  }

  const list = db.prepare(`
    SELECT id, business_line, parent_type, node_name, sort_order, status, visible, required, color, created_at, updated_at FROM service_status_templates ${where}
    ORDER BY business_line, sort_order ASC
  `).all(...params);

  // 按父级值分组返回
  const grouped = {};
  list.forEach(item => {
    if (!grouped[item.business_line]) {
      grouped[item.business_line] = [];
    }
    grouped[item.business_line].push({
      id: item.id,
      node_name: item.node_name,
      sort_order: item.sort_order,
      visible: item.visible,
      required: item.required,
      color: item.color || '',
    });
  });

  res.json({ code: 200, data: grouped });
});

// GET /api/service-status-templates/list
router.get('/list', (req, res) => {
  const db = req.db;
  const { parent, parent_type = 'business_line' } = req.query;

  if (!parent) {
    return res.status(400).json({ code: 400, message: '父级参数必填' });
  }

  const list = db.prepare(`
    SELECT id, node_name, sort_order, visible, required, color FROM service_status_templates
    WHERE business_line = ? AND parent_type = ? AND status = 1
    ORDER BY sort_order ASC
  `).all(parent, parent_type);

  res.json({ code: 200, data: list });
});

// PUT /api/service-status-templates/:parent
router.put('/:parent', (req, res) => {
  const db = req.db;
  const { parent } = req.params;
  const { nodes, parent_type = 'business_line' } = req.body; // [{node_name, sort_order}]

  if (!Array.isArray(nodes)) {
    return res.status(400).json({ code: 400, message: 'nodes必须为数组' });
  }

  const updateAll = db.transaction(() => {
    // 删除旧的
    db.prepare('DELETE FROM service_status_templates WHERE business_line = ? AND parent_type = ?').run(parent, parent_type);
    // 插入新的
    const insert = db.prepare('INSERT INTO service_status_templates (business_line, parent_type, node_name, sort_order, status, visible, required, color) VALUES (?, ?, ?, ?, 1, ?, ?, ?)');
    nodes.forEach((node, index) => {
      insert.run(parent, parent_type, node.node_name, node.sort_order || (index + 1), node.visible !== undefined ? (node.visible ? 1 : 0) : 1, node.required ? 1 : 0, node.color || '');
    });
  });

  updateAll();
  res.json({ code: 200, message: '服务状态模板更新成功' });
});

// POST /api/service-status-templates
router.post('/', (req, res) => {
  const db = req.db;
  const { business_line, parent_type = 'business_line', node_name, sort_order, visible, required, color } = req.body;

  if (!business_line || !node_name) {
    return res.status(400).json({ code: 400, message: '父级值和节点名称必填' });
  }

  const maxOrder = db.prepare(
    'SELECT COALESCE(MAX(sort_order), 0) as max_order FROM service_status_templates WHERE business_line = ? AND parent_type = ?'
  ).get(business_line, parent_type).max_order;

  const result = db.prepare(
    'INSERT INTO service_status_templates (business_line, parent_type, node_name, sort_order, status, visible, required, color) VALUES (?, ?, ?, ?, 1, ?, ?, ?)'
  ).run(business_line, parent_type, node_name, sort_order || (maxOrder + 1), visible !== undefined ? (visible ? 1 : 0) : 1, required ? 1 : 0, color || '');

  res.json({ code: 200, message: '节点添加成功', data: { id: result.lastInsertRowid } });
});

// DELETE /api/service-status-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM service_status_templates WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '节点删除成功' });
});

// PUT /api/service-status-templates/node/:id
router.put('/node/:id', (req, res) => {
  const db = req.db;
  const { node_name, sort_order, visible, required, color } = req.body;

  const updates = ['node_name = ?', 'sort_order = ?'];
  const params = [node_name, sort_order];
  if (visible !== undefined) { updates.push('visible = ?'); params.push(visible ? 1 : 0); }
  if (required !== undefined) { updates.push('required = ?'); params.push(required ? 1 : 0); }
  if (color !== undefined) { updates.push('color = ?'); params.push(color); }

  db.prepare(`UPDATE service_status_templates SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(...params, req.params.id);

  res.json({ code: 200, message: '节点更新成功' });
});

module.exports = router;
