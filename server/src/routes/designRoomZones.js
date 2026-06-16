const express = require('express');
const router = express.Router();

// GET /api/design-room-zones?design_id=1
router.get('/', (req, res) => {
  const db = req.db;
  const { design_id } = req.query;
  if (!design_id) return res.status(400).json({ code: 400, message: 'design_id is required' });
  const list = db.prepare('SELECT * FROM design_room_zones WHERE design_id = ? ORDER BY sort_order ASC').all(design_id);
  res.json({ code: 200, data: list });
});

// POST /api/design-room-zones
router.post('/', (req, res) => {
  const db = req.db;
  const { design_id, floor_id, room_name, points, color, opacity, sort_order } = req.body;
  if (!design_id) return res.status(400).json({ code: 400, message: 'design_id is required' });
  const result = db.prepare(
    'INSERT INTO design_room_zones (design_id, floor_id, room_name, points, color, opacity, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(design_id, floor_id || null, room_name || '', JSON.stringify(points || []), color || '#007AFF', opacity ?? 0.15, sort_order || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/design-room-zones/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { room_name, points, color, opacity, floor_id, sort_order } = req.body;
  const existing = db.prepare('SELECT * FROM design_room_zones WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '未找到' });
  db.prepare(
    'UPDATE design_room_zones SET room_name = ?, points = ?, color = ?, opacity = ?, floor_id = ?, sort_order = ?, updated_at = bjnow() WHERE id = ?'
  ).run(room_name ?? existing.room_name, points ? JSON.stringify(points) : existing.points, color ?? existing.color, opacity ?? existing.opacity, floor_id ?? existing.floor_id, sort_order ?? existing.sort_order, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/design-room-zones/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM design_room_zones WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
