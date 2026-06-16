const express = require('express');
const router = express.Router();

// GET /api/product-warranties
router.get('/', (req, res) => {
  const db = req.db;
  const { product_id } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (product_id) { where += ' AND pw.product_id = ?'; params.push(product_id); }
  const list = db.prepare(`
    SELECT pw.*, p.name as product_name, p.model, s.name as supplier_name
    FROM product_warranties pw
    LEFT JOIN products p ON pw.product_id = p.id
    LEFT JOIN suppliers s ON pw.supplier_id = s.id
    ${where} ORDER BY pw.created_at DESC
  `).all(...params);
  res.json({ code: 200, data: list });
});

// POST /api/product-warranties
router.post('/', (req, res) => {
  const db = req.db;
  const { product_id, warranty_type, warranty_period_months, warranty_category, supplier_id } = req.body;
  if (!product_id || !warranty_type) {
    return res.status(400).json({ code: 400, message: '产品ID和质保类型必填' });
  }
  const result = db.prepare(`INSERT INTO product_warranties (product_id, warranty_type, warranty_period_months, warranty_category, supplier_id) VALUES (?,?,?,?,?)`)
    .run(product_id, warranty_type, warranty_period_months || null, warranty_category || null, supplier_id || null);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/product-warranties/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { warranty_type, warranty_period_months, warranty_category, supplier_id } = req.body;
  db.prepare(`UPDATE product_warranties SET warranty_type=?, warranty_period_months=?, warranty_category=?, supplier_id=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(warranty_type, warranty_period_months, warranty_category, supplier_id, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/product-warranties/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM product_warranties WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

// GET /api/product-warranties/project/:projectId
router.get('/project/:projectId', (req, res) => {
  const db = req.db;
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
  if (!project) return res.status(404).json({ code: 404, message: '项目不存在' });

  const items = db.prepare(`
    SELECT DISTINCT di.product_id, p.name as product_name, p.model, p.warranty_months, p.warranty_category
    FROM design_items di
    JOIN products p ON di.product_id = p.id
    WHERE di.design_id IN (SELECT id FROM designs WHERE project_id = ?)
  `).all(req.params.projectId);

  const result = items.map(item => {
    const pw = db.prepare('SELECT pw.*, s.name as supplier_name FROM product_warranties pw LEFT JOIN suppliers s ON pw.supplier_id = s.id WHERE pw.product_id = ?').all(item.product_id);

    // 从项目采购单中查找供货供应商（默认关联）
    const poSupplier = db.prepare(`
      SELECT s.id, s.name
      FROM purchase_order_items poi
      JOIN purchase_orders po ON poi.order_id = po.id
      LEFT JOIN suppliers s ON po.supplier_id = s.id
      WHERE po.project_id = ? AND poi.product_id = ?
      ORDER BY po.created_at DESC LIMIT 1
    `).get(req.params.projectId, item.product_id);

    return {
      ...item,
      warranties: pw,
      // 供货供应商：优先取采购单中的供应商
      default_supplier_id: poSupplier?.id || null,
      default_supplier_name: poSupplier?.name || null,
      our_warranty_expiry: project.completed_at
        ? new Date(new Date(project.completed_at).setMonth(new Date(project.completed_at).getMonth() + (item.warranty_months || 12)))
        : null,
    };
  });

  res.json({ code: 200, data: result });
});

module.exports = router;
