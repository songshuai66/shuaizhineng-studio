const express = require('express');
const router = express.Router();

// GET /api/product-specs
router.get('/', (req, res) => {
  const db = req.db;
  const { category_id } = req.query;
  let where = 'WHERE sg.status = 1';
  const params = [];
  if (category_id) {
    where += ' AND category_id = ?';
    params.push(category_id);
  }
  const list = db.prepare(`
    SELECT sg.*, pc.name as category_name
    FROM product_spec_groups sg
    LEFT JOIN product_categories pc ON sg.category_id = pc.id
    ${where}
    ORDER BY sg.sort_order ASC, sg.created_at DESC
  `).all(...params);
  res.json({ code: 200, data: { list } });
});

// GET /api/product-specs/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const spec = db.prepare('SELECT * FROM product_spec_groups WHERE id = ?').get(req.params.id);
  if (!spec) return res.status(404).json({ code: 404, message: '规格组不存在' });
  res.json({ code: 200, data: spec });
});

// POST /api/product-specs
router.post('/', (req, res) => {
  const db = req.db;
  const { category_id, name, options, sort_order } = req.body;
  if (!category_id || !name || !options) {
    return res.status(400).json({ code: 400, message: 'category_id/name/options 不能为空' });
  }
  const optsJson = typeof options === 'string' ? options : JSON.stringify(options);
  const result = db.prepare(`
    INSERT INTO product_spec_groups (category_id, name, options, sort_order)
    VALUES (?, ?, ?, ?)
  `).run(category_id, name, optsJson, sort_order || 0);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/product-specs/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { category_id, name, options, sort_order, status } = req.body;
  const optsJson = options ? (typeof options === 'string' ? options : JSON.stringify(options)) : undefined;
  db.prepare(`
    UPDATE product_spec_groups SET
      category_id = COALESCE(?, category_id),
      name = COALESCE(?, name),
      options = COALESCE(?, options),
      sort_order = COALESCE(?, sort_order),
      status = COALESCE(?, status)
    WHERE id = ?
  `).run(category_id || null, name || null, optsJson || null, sort_order ?? null, status ?? null, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/product-specs/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE product_spec_groups SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
