const express = require('express');
const router = express.Router();

// GET /api/design-layer-elements?design_id=1&layer=device
router.get('/', (req, res) => {
  const db = req.db;
  const { design_id, layer } = req.query;
  if (!design_id) return res.status(400).json({ code: 400, message: 'design_id is required' });
  let sql = 'SELECT * FROM design_layer_elements WHERE design_id = ?';
  const params = [design_id];
  if (layer) { sql += ' AND layer = ?'; params.push(layer); }
  sql += ' ORDER BY id ASC';
  res.json({ code: 200, data: db.prepare(sql).all(...params) });
});

// POST /api/design-layer-elements
router.post('/', (req, res) => {
  const db = req.db;
  const { design_id, layer, element_type, config, device_id, model_id } = req.body;
  if (!design_id || !layer) return res.status(400).json({ code: 400, message: 'design_id and layer are required' });
  const result = db.prepare(
    'INSERT INTO design_layer_elements (design_id, layer, element_type, config, device_id, model_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(design_id, layer, element_type || '', JSON.stringify(config || {}), device_id || null, model_id || null);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/design-layer-elements/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { config, element_type } = req.body;
  const existing = db.prepare('SELECT * FROM design_layer_elements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '未找到' });
  db.prepare(
    'UPDATE design_layer_elements SET config = ?, element_type = ?, updated_at = bjnow() WHERE id = ?'
  ).run(config ? JSON.stringify(config) : existing.config, element_type ?? existing.element_type, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// PUT /api/design-layer-elements/batch — 批量更新（按图层全量替换）
router.put('/batch', (req, res) => {
  const db = req.db;
  const { design_id, layer, elements } = req.body;
  if (!design_id || !layer) return res.status(400).json({ code: 400, message: 'design_id and layer are required' });
  const del = db.prepare('DELETE FROM design_layer_elements WHERE design_id = ? AND layer = ?');
  const ins = db.prepare('INSERT INTO design_layer_elements (design_id, layer, element_type, config, device_id, model_id) VALUES (?, ?, ?, ?, ?, ?)');
  const txn = db.transaction(() => {
    del.run(design_id, layer);
    for (const el of (elements || [])) {
      ins.run(design_id, layer, el.element_type || '', JSON.stringify(el.config || {}), el.device_id || null, el.model_id || null);
    }
  });
  txn();
  res.json({ code: 200, message: '批量更新成功' });
});

// DELETE /api/design-layer-elements/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM design_layer_elements WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
