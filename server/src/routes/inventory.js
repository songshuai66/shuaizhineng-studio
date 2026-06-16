const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/inventory - 库存列表
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '', warehouse_id = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND (p.name LIKE ? OR p.model LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }
    if (warehouse_id) { where += ' AND i.warehouse_id = ?'; params.push(warehouse_id); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM inventory i JOIN products p ON i.product_id = p.id ${where}`).get(...params).count;
    const list = db.prepare(`SELECT i.*, p.name as product_name, p.model, p.unit, p.sale_price as price, w.name as warehouse_name FROM inventory i JOIN products p ON i.product_id = p.id JOIN warehouses w ON i.warehouse_id = w.id ${where} ORDER BY i.updated_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/inventory/summary - 库存汇总(按产品)
router.get('/summary/all', (req, res) => {
  const db = req.db;
  try {
    const list = db.prepare(`SELECT p.id as product_id, p.name, p.model, p.unit, p.sale_price as price, SUM(i.quantity) as total_quantity, SUM(i.locked_quantity) as total_locked, GROUP_CONCAT(w.name || ':' || i.quantity) as warehouse_detail FROM inventory i JOIN products p ON i.product_id = p.id JOIN warehouses w ON i.warehouse_id = w.id GROUP BY i.product_id ORDER BY p.name ASC`).all();
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/inventory - 调整库存(盘点)
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { product_id, warehouse_id, quantity } = req.body;
    if (!product_id || !warehouse_id) return res.status(400).json({ code: 400, message: '缺少必填字段' });

    const doAdjust = db.transaction(() => {
      const existing = db.prepare('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(product_id, warehouse_id);
      const oldQty = existing ? existing.quantity : 0;
      const diff = (quantity || 0) - oldQty;

      if (existing) {
        db.prepare('UPDATE inventory SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(quantity, product_id, warehouse_id);
      } else {
        db.prepare('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)').run(product_id, warehouse_id, quantity);
      }

      // 创建审计记录
      const movement_no = generateSerialNo(db, 'stock_movements', 'movement_no', 'MV');
      db.prepare(`INSERT INTO stock_movements (movement_no, movement_type, product_id, warehouse_id, quantity, total_price, reference_type, operator_id, remark)
        VALUES (?, '盘点调整', ?, ?, ?, 0, 'stocktake', ?, ?)`)
        .run(movement_no, product_id, warehouse_id, Math.abs(diff), req.user?.id, diff >= 0 ? `盘点盈余 +${diff}` : `盘点亏损 ${diff}`);
    });

    doAdjust();
    res.json({ code: 200, message: '库存调整成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PATCH /api/inventory/:id/lock — 设置锁定数量
router.patch('/:id/lock', (req, res) => {
  const db = req.db;
  try {
    const { locked_quantity } = req.body;
    const existing = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '库存记录不存在' });
    if (locked_quantity < 0) return res.status(400).json({ code: 400, message: '锁定数量不能为负数' });
    if (locked_quantity > existing.quantity) return res.status(400).json({ code: 400, message: '锁定数量不能超过库存数量' });
    db.prepare('UPDATE inventory SET locked_quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(locked_quantity, req.params.id);
    res.json({ code: 200, message: '锁定成功', data: { id: parseInt(req.params.id), locked_quantity } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;