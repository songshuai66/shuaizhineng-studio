const express = require('express');
const router = express.Router();

// GET /api/supplier-quotations
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { supplier_id, keyword, page = 1, pageSize = 20 } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (supplier_id) { where += ' AND sq.supplier_id = ?'; params.push(supplier_id); }
    if (keyword) { where += ' AND (p.name LIKE ? OR p.model LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }
    const total = db.prepare(`SELECT COUNT(*) as count FROM supplier_quotations sq JOIN products p ON sq.product_id = p.id ${where}`).get(...params).count;
    const list = db.prepare(`SELECT sq.*, s.name as supplier_name, p.name as product_name, p.model, p.unit FROM supplier_quotations sq JOIN suppliers s ON sq.supplier_id = s.id JOIN products p ON sq.product_id = p.id ${where} ORDER BY s.name, p.name LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/supplier-quotations
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { supplier_id, product_id, unit_price, quoted_date, remark } = req.body;
    if (!supplier_id || !product_id) return res.status(400).json({ code: 400, message: '供应商和产品不能为空' });
    const existing = db.prepare('SELECT id FROM supplier_quotations WHERE supplier_id=? AND product_id=?').get(supplier_id, product_id);
    if (existing) return res.status(400).json({ code: 400, message: '该供应商已存在此产品的报价' });
    const result = db.prepare('INSERT INTO supplier_quotations (supplier_id, product_id, unit_price, quoted_date, remark) VALUES (?,?,?,?,?)').run(supplier_id, product_id, unit_price || 0, quoted_date, remark);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/supplier-quotations/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { unit_price, quoted_date, remark } = req.body;
    db.prepare('UPDATE supplier_quotations SET unit_price=?, quoted_date=?, remark=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(unit_price, quoted_date, remark, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/supplier-quotations/batch - 批量导入报价
router.post('/batch', (req, res) => {
  const db = req.db;
  try {
    const { supplier_id, items, quoted_date } = req.body;
    if (!supplier_id || !items?.length) return res.status(400).json({ code: 400, message: '缺少供应商或报价数据' });
    const upsert = db.prepare(`INSERT INTO supplier_quotations (supplier_id, product_id, unit_price, quoted_date, remark) VALUES (?,?,?,?,?)
      ON CONFLICT(supplier_id, product_id) DO UPDATE SET unit_price=excluded.unit_price, quoted_date=excluded.quoted_date, updated_at=CURRENT_TIMESTAMP`);
    let count = 0;
    for (const item of items) {
      if (!item.product_id) continue;
      upsert.run(supplier_id, item.product_id, item.unit_price || 0, quoted_date || item.quoted_date, item.remark || '');
      count++;
    }
    res.json({ code: 200, message: `成功导入 ${count} 条报价`, data: { count } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/supplier-quotations/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM supplier_quotations WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
