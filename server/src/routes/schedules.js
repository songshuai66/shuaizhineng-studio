const express = require('express');
const router = express.Router();

// GET /api/schedules
router.get('/', (req, res) => {
  const db = req.db;
  const { date = '', type = '' } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (date) { where += ' AND s.date = ?'; params.push(date); }
  if (type) { where += ' AND s.type = ?'; params.push(type); }

  const list = db.prepare(`
    SELECT s.*, u.display_name as creator_name
    FROM schedules s
    LEFT JOIN users u ON s.created_by = u.id
    ${where}
    ORDER BY s.date ASC, s.start_time ASC
  `).all(...params);
  res.json({ code: 200, data: list });
});

// POST /api/schedules
router.post('/', (req, res) => {
  const db = req.db;
  const { title, type, date, start_time, end_time, description, reference_type, reference_id } = req.body;
  if (!title || !date) return res.status(400).json({ code: 400, message: '标题和日期不能为空' });
  const result = db.prepare(
    'INSERT INTO schedules (title, type, date, start_time, end_time, description, reference_type, reference_id, created_by) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(title, type || 'other', date, start_time, end_time, description, reference_type, reference_id, req.user.id);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/schedules/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { title, type, date, start_time, end_time, description } = req.body;
  db.prepare(
    'UPDATE schedules SET title=?, type=?, date=?, start_time=?, end_time=?, description=? WHERE id=?'
  ).run(title, type, date, start_time, end_time, description, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/schedules/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM schedules WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
