const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/purchase-orders
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, keyword = '', status = '', supplier_id = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE 1=1';
  const params = [];
  if (keyword) { where += ' AND (po.order_no LIKE ? OR po.remark LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }
  if (status) { where += ' AND po.status = ?'; params.push(status); }
  if (supplier_id) { where += ' AND po.supplier_id = ?'; params.push(supplier_id); }


  const total = db.prepare(`SELECT COUNT(*) as count FROM purchase_orders po ${where}`).get(...params).count;
  const list = db.prepare(`SELECT po.*, s.name as supplier_name, p.name as project_name FROM purchase_orders po LEFT JOIN suppliers s ON po.supplier_id = s.id LEFT JOIN projects p ON po.project_id = p.id ${where} ORDER BY po.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/purchase-orders/:id (含明细)
router.get('/:id', (req, res) => {
  const db = req.db;
  const order = db.prepare('SELECT po.*, s.name as supplier_name FROM purchase_orders po LEFT JOIN suppliers s ON po.supplier_id = s.id WHERE po.id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ code: 404, message: '采购单不存在' });
  order.items = db.prepare('SELECT poi.*, p.name as product_name FROM purchase_order_items poi LEFT JOIN products p ON poi.product_id = p.id WHERE poi.order_id = ?').all(req.params.id);
  res.json({ code: 200, data: order });
});

// POST /api/purchase-orders
router.post('/', (req, res) => {
  const db = req.db;
  const { supplier_id, project_id, type, receipt_type, warehouse_id, remark, items = [] } = req.body;
  const order_no = generateSerialNo(db, 'purchase_orders', 'order_no', 'PO');
  const total_price = items.reduce((sum, i) => sum + (i.total_price || i.unit_price * i.quantity || 0), 0);

  const result = db.prepare('INSERT INTO purchase_orders (order_no, supplier_id, project_id, type, receipt_type, warehouse_id, status, total_price, remark, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(order_no, supplier_id, project_id, type || '普通采购', receipt_type || 'warehouse', warehouse_id || null, '待提交', total_price, remark, req.user?.id);

  const orderId = result.lastInsertRowid;
  const insertItem = db.prepare('INSERT INTO purchase_order_items (order_id, product_id, name, brand, model, unit, quantity, unit_price, total_price, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  for (const item of items) {
    const tp = item.total_price ?? ((item.unit_price ?? 0) * (item.quantity ?? 1));
    insertItem.run(orderId, item.product_id, item.name, item.brand, item.model, item.unit || '个', item.quantity ?? 1, item.unit_price ?? 0, tp, item.remark);
  }
  res.json({ code: 200, message: '创建成功', data: { id: orderId, order_no } });
});

// PUT /api/purchase-orders/:id/status - 更新采购单状态
router.put('/:id/status', async (req, res) => {
  const db = req.db;
  const { status } = req.body;

  try {
    const doStatusChange = db.transaction(() => {
      db.prepare('UPDATE purchase_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);

      if (status === '已收货') {
        const po = db.prepare('SELECT * FROM purchase_orders WHERE id = ?').get(req.params.id);
        if (!po) throw new Error('采购单不存在');

        const items = db.prepare('SELECT * FROM purchase_order_items WHERE order_id = ?').all(po.id);

        if (po.receipt_type === 'warehouse' && po.warehouse_id) {
          for (const item of items) {
            const qty = item.quantity - (item.received_quantity || 0);
            if (qty <= 0) continue;

            const movement_no = generateSerialNo(db, 'stock_movements', 'movement_no', 'MV');
            db.prepare(`INSERT INTO stock_movements (movement_no, movement_type, product_id, warehouse_id, quantity, unit_price, total_price, reference_type, reference_id, project_id, operator_id, remark)
              VALUES (?, '采购入库', ?, ?, ?, ?, ?, 'purchase_order', ?, ?, ?, ?)`)
              .run(movement_no, item.product_id, po.warehouse_id, qty, item.unit_price || 0, (item.unit_price || 0) * qty, po.id, po.project_id, req.user?.id, `采购单 ${po.order_no} 入库`);

            const inv = db.prepare('SELECT * FROM inventory WHERE product_id = ? AND warehouse_id = ?').get(item.product_id, po.warehouse_id);
            if (inv) {
              db.prepare('UPDATE inventory SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ? AND warehouse_id = ?').run(qty, item.product_id, po.warehouse_id);
            } else {
              db.prepare('INSERT INTO inventory (product_id, warehouse_id, quantity) VALUES (?, ?, ?)').run(item.product_id, po.warehouse_id, qty);
            }

            db.prepare('UPDATE purchase_order_items SET received_quantity = quantity WHERE order_id = ? AND product_id = ?').run(po.id, item.product_id);
          }
        } else if (po.receipt_type === 'direct') {
          for (const item of items) {
            const qty = item.quantity - (item.received_quantity || 0);
            if (qty <= 0) continue;
            const movement_no = generateSerialNo(db, 'stock_movements', 'movement_no', 'MV');
            db.prepare(`INSERT INTO stock_movements (movement_no, movement_type, product_id, warehouse_id, quantity, unit_price, total_price, reference_type, reference_id, project_id, operator_id, remark)
              VALUES (?, '采购入库', ?, NULL, ?, ?, ?, 'purchase_order', ?, ?, ?, ?)`)
              .run(movement_no, item.product_id, qty, item.unit_price || 0, (item.unit_price || 0) * qty, po.id, po.project_id, req.user?.id, `采购单 ${po.order_no} 直发项目`);
            db.prepare('UPDATE purchase_order_items SET received_quantity = quantity WHERE order_id = ? AND product_id = ?').run(po.id, item.product_id);
          }
        }
      }
    });

    doStatusChange();

    if (status === '已收货') {
      const po = db.prepare('SELECT po.*, s.name as supplier_name FROM purchase_orders po LEFT JOIN suppliers s ON po.supplier_id = s.id WHERE po.id = ?').get(req.params.id);
      if (po) {
        try {
          await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
            body: JSON.stringify({
              type: 'expense',
              amount: po.total_price || 0,
              category: '采购付款',
              reference_type: 'purchase',
              reference_id: po.id,
              reference_no: po.order_no || `PO-${po.id}`,
              project_id: po.project_id,
              counterparty: po.supplier_name || '',
              summary: `采购入库 - ${po.supplier_name || ''}`,
              transaction_on: new Date().toISOString().slice(0, 10)
            })
          });
        } catch (e) {
          console.error('Auto finance entry failed (purchase):', e.message);
        }
      }
    }

    res.json({ code: 200, message: '状态更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/purchase-orders/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE purchase_orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('已取消', req.params.id);
  res.json({ code: 200, message: '已取消' });
});

module.exports = router;