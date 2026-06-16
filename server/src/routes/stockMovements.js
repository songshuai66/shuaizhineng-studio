const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/stock-movements - 出入库记录
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, movement_type = '', warehouse_id = '', start_date = '', end_date = '', product_id = '', project_id = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE 1=1';
  const params = [];
  if (movement_type) { where += ' AND sm.movement_type = ?'; params.push(movement_type); }
  if (warehouse_id) { where += ' AND sm.warehouse_id = ?'; params.push(warehouse_id); }
  if (start_date) { where += ' AND sm.created_at >= ?'; params.push(start_date); }
  if (end_date) { where += ' AND sm.created_at <= ?'; params.push(end_date + ' 23:59:59'); }
  if (product_id) { where += ' AND sm.product_id = ?'; params.push(product_id); }
  if (project_id) { where += ' AND sm.project_id = ?'; params.push(project_id); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM stock_movements sm ${where}`).get(...params).count;
  const list = db.prepare(`SELECT sm.*, p.name as product_name, p.model, p.unit, w.name as warehouse_name, w2.name as target_warehouse_name, u.display_name as operator_name FROM stock_movements sm JOIN products p ON sm.product_id = p.id JOIN warehouses w ON sm.warehouse_id = w.id LEFT JOIN warehouses w2 ON sm.target_warehouse_id = w2.id LEFT JOIN users u ON sm.operator_id = u.id ${where} ORDER BY sm.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// POST /api/stock-movements - 创建出入库记录(同时更新库存)
router.post('/', (req, res) => {
  const db = req.db;
  const { movement_type, product_id, warehouse_id, target_warehouse_id, quantity, unit_price, total_price, reference_type, reference_id, project_id, remark } = req.body;
  if (!movement_type || !product_id || !warehouse_id || !quantity) return res.status(400).json({ code: 400, message: '缺少必填字段' });

  try {
    const movement_no = generateSerialNo(db, 'stock_movements', 'movement_no', 'MV');
    const calcAmount = total_price || (unit_price || 0) * quantity;

    const doMovement = db.transaction(() => {
      const result = db.prepare(`INSERT INTO stock_movements (movement_no, movement_type, product_id, warehouse_id, target_warehouse_id, quantity, unit_price, total_price, reference_type, reference_id, project_id, operator_id, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(movement_no, movement_type, product_id, warehouse_id, target_warehouse_id, quantity, unit_price || 0, calcAmount, reference_type, reference_id, project_id, req.user?.id, remark);

      if (['采购入库', '退货入库'].includes(movement_type)) {
        const existing = db.prepare('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(product_id, warehouse_id);
        if (existing) {
          db.prepare('UPDATE inventory SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(quantity, product_id, warehouse_id);
        } else {
          db.prepare('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)').run(product_id, warehouse_id, quantity);
        }
      } else if (['项目出库', '销售出库', '领料'].includes(movement_type)) {
        const inv = db.prepare('SELECT quantity FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(product_id, warehouse_id);
        if (!inv || inv.quantity < quantity) {
          throw new Error(`库存不足：当前库存 ${inv?.quantity || 0}，需要出库 ${quantity}`);
        }
        db.prepare('UPDATE inventory SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(quantity, product_id, warehouse_id);
      } else if (movement_type === '调拨' && target_warehouse_id) {
        const inv = db.prepare('SELECT quantity FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(product_id, warehouse_id);
        if (!inv || inv.quantity < quantity) {
          throw new Error(`库存不足：当前库存 ${inv?.quantity || 0}，需要调拨 ${quantity}`);
        }
        db.prepare('UPDATE inventory SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(quantity, product_id, warehouse_id);
        const existing = db.prepare('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(product_id, target_warehouse_id);
        if (existing) {
          db.prepare('UPDATE inventory SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(quantity, product_id, target_warehouse_id);
        } else {
          db.prepare('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)').run(product_id, target_warehouse_id, quantity);
        }
      }
      return result;
    });

    const result = doMovement();
    res.json({ code: 200, message: '操作成功', data: { id: result.lastInsertRowid, movement_no } });
  } catch (err) {
    if (err.message?.includes('库存不足')) {
      return res.status(400).json({ code: 400, message: err.message });
    }
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;