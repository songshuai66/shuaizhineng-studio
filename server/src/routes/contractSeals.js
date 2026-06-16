const express = require('express');
const router = express.Router();

// GET /api/contract-seals
router.get('/', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT * FROM contract_seals WHERE status = 1 ORDER BY created_at DESC').all();
  res.json({ code: 200, data: { list } });
});

// POST /api/contract-seals
router.post('/', (req, res) => {
  const db = req.db;
  const { name, image_path, authorized_users } = req.body;
  if (!name || !image_path) return res.status(400).json({ code: 400, message: '名称和图片不能为空' });
  const result = db.prepare('INSERT INTO contract_seals (name, image_path, authorized_users) VALUES (?, ?, ?)').run(name, image_path, authorized_users);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/contract-seals/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, image_path, authorized_users, status } = req.body;
  db.prepare('UPDATE contract_seals SET name=?, image_path=?, authorized_users=?, status=? WHERE id=?').run(name, image_path, authorized_users, status, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/contract-seals/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE contract_seals SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
