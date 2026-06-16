const express = require('express');
const router = express.Router();

// GET /api/contract-templates
router.get('/', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT * FROM contract_templates WHERE status = 1 ORDER BY created_at DESC').all();
  res.json({ code: 200, data: { list } });
});

// GET /api/contract-templates/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare('SELECT * FROM contract_templates WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '合同模板不存在' });
  res.json({ code: 200, data: item });
});

// POST /api/contract-templates
router.post('/', (req, res) => {
  const db = req.db;
  const { name, content, variables } = req.body;
  if (!name || !content) return res.status(400).json({ code: 400, message: '名称和内容不能为空' });
  const result = db.prepare('INSERT INTO contract_templates (name, content, variables) VALUES (?, ?, ?)').run(name, content, variables);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/contract-templates/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, content, variables, status } = req.body;
  db.prepare('UPDATE contract_templates SET name=?, content=?, variables=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(name, content, variables, status, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/contract-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE contract_templates SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
