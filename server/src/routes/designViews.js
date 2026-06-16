const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT * FROM design_views WHERE status = 1 ORDER BY sort_order ASC').all();
  res.json({ code: 200, data: { list } });
});

router.post('/', (req, res) => {
  const db = req.db;
  const { name, filter_categories, description, icon, sort_order, status } = req.body;
  if (!name) return res.status(400).json({ code: 400, message: '视图名称不能为空' });
  const result = db.prepare(
    'INSERT INTO design_views (name, filter_categories, description, icon, sort_order, status) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, JSON.stringify(filter_categories || []), description || '', icon || '', sort_order || 0, status ?? 1);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, filter_categories, description, icon, sort_order, status } = req.body;
  db.prepare(
    'UPDATE design_views SET name=?, filter_categories=?, description=?, icon=?, sort_order=?, status=? WHERE id=?'
  ).run(name, JSON.stringify(filter_categories || []), description || '', icon || '', sort_order || 0, status ?? 1, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

router.delete('/:id', (req, res) => {
  req.db.prepare('DELETE FROM design_views WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
