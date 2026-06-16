const express = require('express');
const router = express.Router();

// GET /api/dictionaries - List dictionaries
router.get('/', (req, res) => {
  const db = req.db;
  const { type = '', page = 1, pageSize = 100 } = req.query;
  const offset = (page - 1) * pageSize;

  let where = 'WHERE 1=1';
  const params = [];

  if (type) {
    where += ' AND type = ?';
    params.push(type);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM dictionaries ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT * FROM dictionaries ${where}
    ORDER BY type, sort_order, id
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/dictionaries/type/:type - Get by type
router.get('/type/:type', (req, res) => {
  const db = req.db;
  const list = db.prepare(`
    SELECT * FROM dictionaries WHERE type = ? AND status = 1
    ORDER BY sort_order, id
  `).all(req.params.type);
  res.json({ code: 200, data: list });
});

// POST /api/dictionaries - Create
router.post('/', (req, res) => {
  const db = req.db;
  const { type, label, value, sort_order, status } = req.body;
  if (!type || !label) {
    return res.status(400).json({ code: 400, message: '类型和标签不能为空' });
  }
  const result = db.prepare(`
    INSERT INTO dictionaries (type, label, value, sort_order, status) VALUES (?, ?, ?, ?, ?)
  `).run(type, label, value || '', sort_order || 0, status !== undefined ? status : 1);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/dictionaries/:id - Update
router.put('/:id', (req, res) => {
  const db = req.db;
  const { type, label, value, sort_order, status } = req.body;
  db.prepare(`
    UPDATE dictionaries SET type=?, label=?, value=?, sort_order=?, status=? WHERE id=?
  `).run(type, label, value || '', sort_order || 0, status !== undefined ? status : 1, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// POST /api/dictionaries/sync - 批量同步某类型下所有选项值
router.post('/sync', (req, res) => {
  try {
    const db = req.db;
    const { type, values } = req.body;
    if (!type || !Array.isArray(values)) {
      return res.status(400).json({ code: 400, message: 'type 和 values 数组不能为空' });
    }
    const current = db.prepare('SELECT id, label FROM dictionaries WHERE type = ? AND status = 1').all(type);
    const currentLabels = new Set(current.map(r => r.label));
    const newLabels = new Set(values);
    const added = values.filter(v => !currentLabels.has(v));
    const removed = current.filter(r => !newLabels.has(r.label));
    const insertStmt = db.prepare('INSERT INTO dictionaries (type, label, value, sort_order, status) VALUES (?, ?, ?, ?, 1)');
    const deleteStmt = db.prepare('UPDATE dictionaries SET status = 0 WHERE id = ?');
    for (const label of added) {
      insertStmt.run(type, label, label, 0);
    }
    for (const row of removed) {
      deleteStmt.run(row.id);
    }
    res.json({ code: 200, message: '同步成功', data: { added: added.length, removed: removed.length } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/dictionaries/:id - Delete
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM dictionaries WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
