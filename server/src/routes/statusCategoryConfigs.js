const express = require('express');
const router = express.Router();

// GET /api/status-category-configs
router.get('/', (req, res) => {
  const db = req.db;
  const { parent_type } = req.query;

  let rows;
  if (parent_type) {
    rows = db.prepare('SELECT * FROM status_category_configs WHERE parent_type = ?').all(parent_type);
  } else {
    rows = db.prepare('SELECT * FROM status_category_configs').all();
  }

  const configs = {};
  rows.forEach(r => { configs[r.parent_type] = { visible: r.visible, required: r.required }; });
  res.json({ code: 200, data: configs });
});

// PUT /api/status-category-configs/:parent_type
router.put('/:parent_type', (req, res) => {
  const db = req.db;
  const { visible, required } = req.body;

  const updates = [];
  const params = [];
  if (visible !== undefined) { updates.push('visible = ?'); params.push(visible ? 1 : 0); }
  if (required !== undefined) { updates.push('required = ?'); params.push(required ? 1 : 0); }

  if (updates.length === 0) {
    return res.status(400).json({ code: 400, message: '没有需要更新的字段' });
  }

  db.prepare(`UPDATE status_category_configs SET ${updates.join(', ')} WHERE parent_type = ?`)
    .run(...params, req.params.parent_type);

  res.json({ code: 200, message: '更新成功' });
});

module.exports = router;
