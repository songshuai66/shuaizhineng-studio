const express = require('express');
const router = express.Router();

// GET /api/pairing-configs
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, type = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE pc.status = 1';
  const params = [];
  if (type) { where += ' AND pc.type = ?'; params.push(type); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM pairing_configs pc ${where}`).get(...params).count;
  const list = db.prepare(`SELECT pc.*, p.name as product_name, p2.name as paired_product_name FROM pairing_configs pc JOIN products p ON pc.product_id = p.id JOIN products p2 ON pc.paired_product_id = p2.id ${where} ORDER BY pc.sort_order ASC, pc.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// POST /api/pairing-configs
router.post('/', (req, res) => {
  const db = req.db;
  const { name, product_id, paired_product_id, type, sort_order } = req.body;
  if (!name || !product_id || !paired_product_id) return res.status(400).json({ code: 400, message: '缺少必填字段' });
  const result = db.prepare('INSERT INTO pairing_configs (name, product_id, paired_product_id, type, sort_order) VALUES (?, ?, ?, ?, ?)').run(name, product_id, paired_product_id, type || 'replace', sort_order || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/pairing-configs/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, product_id, paired_product_id, type, sort_order, status } = req.body;
  db.prepare('UPDATE pairing_configs SET name=?, product_id=?, paired_product_id=?, type=?, sort_order=?, status=? WHERE id=?')
    .run(name, product_id, paired_product_id, type, sort_order, status, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/pairing-configs/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE pairing_configs SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
