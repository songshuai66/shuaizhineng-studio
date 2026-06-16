const express = require('express');
const router = express.Router();

// GET /api/renovation-quotes — 列表（含summary）
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '', mode = '', status = '', project_id = '', customer_id = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND (rq.name LIKE ? OR p.name LIKE ? OR cu.name LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }
    if (mode) { where += ' AND rq.mode = ?'; params.push(mode); }
    if (status) { where += ' AND rq.status = ?'; params.push(status); }
    if (project_id) { where += ' AND rq.project_id = ?'; params.push(parseInt(project_id)); }
    if (customer_id) { where += ' AND rq.customer_id = ?'; params.push(parseInt(customer_id)); }

    const countSql = `SELECT COUNT(*) as count FROM renovation_quotes rq LEFT JOIN projects p ON rq.project_id = p.id LEFT JOIN customers cu ON rq.customer_id = cu.id ${where}`;
    const total = db.prepare(countSql).get(...params).count;

    const listSql = `SELECT rq.*, p.name as project_name, cu.name as customer_name, rp.name as package_name
      FROM renovation_quotes rq LEFT JOIN projects p ON rq.project_id = p.id
      LEFT JOIN customers cu ON rq.customer_id = cu.id
      LEFT JOIN renovation_packages rp ON rq.package_id = rp.id
      ${where} ORDER BY rq.created_at DESC LIMIT ? OFFSET ?`;
    const list = db.prepare(listSql).all(...params, parseInt(pageSize), offset);

    const summary = {
      total: db.prepare('SELECT COUNT(*) as count FROM renovation_quotes').get().count,
      draft: db.prepare("SELECT COUNT(*) as count FROM renovation_quotes WHERE status = '草稿'").get().count,
      quoted: db.prepare("SELECT COUNT(*) as count FROM renovation_quotes WHERE status = '已报价'").get().count,
      signed: db.prepare("SELECT COUNT(*) as count FROM renovation_quotes WHERE status = '已签约'").get().count,
      totalAmount: db.prepare('SELECT COALESCE(SUM(total_amount), 0) as total FROM renovation_quotes').get().total,
    };

    res.json({ code: 200, data: { list, total, summary, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/renovation-quotes/:id — 详情（含items + fees）
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const quote = db.prepare(`SELECT rq.*, p.name as project_name, cu.name as customer_name, rp.name as package_name
      FROM renovation_quotes rq LEFT JOIN projects p ON rq.project_id = p.id
      LEFT JOIN customers cu ON rq.customer_id = cu.id
      LEFT JOIN renovation_packages rp ON rq.package_id = rp.id WHERE rq.id = ?`).get(req.params.id);
    if (!quote) return res.status(404).json({ code: 404, message: '报价单不存在' });

    const items = db.prepare('SELECT * FROM renovation_quote_items WHERE quote_id = ? ORDER BY sort_order').all(req.params.id);
    const fees = db.prepare('SELECT * FROM renovation_fee_items WHERE quote_id = ?').all(req.params.id);
    const rooms = db.prepare('SELECT * FROM renovation_rooms WHERE quote_id = ? ORDER BY sort_order').all(req.params.id);

    res.json({ code: 200, data: { ...quote, items, fees, rooms } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/renovation-quotes — 创建报价单
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { project_id, customer_id, mode, package_id, name, area, total_amount, status, remark, items, fees, rooms } = req.body;
    const result = db.prepare(`INSERT INTO renovation_quotes (project_id, customer_id, mode, package_id, name, area, total_amount, status, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(project_id || null, customer_id || null, mode || '半包', package_id || null, name || '', area || 0, total_amount || 0, status || '草稿', remark || '');
    const quoteId = result.lastInsertRowid;

    if (items && Array.isArray(items)) {
      const insertItem = db.prepare(`INSERT INTO renovation_quote_items (quote_id, category, sort_order, name, unit, quantity, material_unit_price, labor_unit_price, material_brand_model, craft_requirement, is_material, is_unlimited, limit_quantity, upgrade_id, room_id, spec_name, sale_unit_price, cost_unit_price, calc_method)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      const insertMany = db.transaction(rows => { for (const row of rows) insertItem.run(quoteId, row.category || '', row.sort_order || 0, row.name, row.unit || '项', row.quantity || 1, row.material_unit_price || 0, row.labor_unit_price || 0, row.material_brand_model || '', row.craft_requirement || '', row.is_material || 0, row.is_unlimited || 0, row.limit_quantity || null, row.upgrade_id || null, row.room_id || null, row.spec_name || '', row.sale_unit_price || 0, row.cost_unit_price || 0, row.calc_method || 'manual'); });
      insertMany(items);
    }

    if (fees && Array.isArray(fees)) {
      const insertFee = db.prepare('INSERT INTO renovation_fee_items (quote_id, fee_name, fee_type, fee_value, applies_to) VALUES (?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => { for (const row of rows) insertFee.run(quoteId, row.fee_name, row.fee_type || 'fixed', row.fee_value || 0, row.applies_to || '总计'); });
      insertMany(fees);
    }

    if (rooms && Array.isArray(rooms)) {
      const insertRoom = db.prepare('INSERT INTO renovation_rooms (quote_id, name, ground_area, wall_area, ceiling_area, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => {
        for (const r of rows) insertRoom.run(quoteId, r.name, r.ground_area || 0, r.wall_area || 0, r.ceiling_area || 0, r.sort_order || 0);
      });
      insertMany(rooms);
    }

    res.json({ code: 200, data: { id: quoteId }, message: '创建成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/renovation-quotes/:id — 更新报价单
router.put('/:id', async (req, res) => {
  const db = req.db;
  try {
    const { project_id, customer_id, mode, package_id, name, area, total_amount, status, remark, items, fees, rooms } = req.body;
    const existing = db.prepare('SELECT * FROM renovation_quotes WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '报价单不存在' });

    db.prepare(`UPDATE renovation_quotes SET project_id=?, customer_id=?, mode=?, package_id=?, name=?, area=?, total_amount=?, status=?, remark=?, updated_at=datetime('now','localtime') WHERE id=?`)
      .run(project_id ?? existing.project_id, customer_id ?? existing.customer_id, mode ?? existing.mode, package_id ?? existing.package_id, name ?? existing.name, area ?? existing.area, total_amount ?? existing.total_amount, status ?? existing.status, remark ?? existing.remark, req.params.id);

    if (items && Array.isArray(items)) {
      db.prepare('DELETE FROM renovation_quote_items WHERE quote_id = ?').run(req.params.id);
      const insertItem = db.prepare(`INSERT INTO renovation_quote_items (quote_id, category, sort_order, name, unit, quantity, material_unit_price, labor_unit_price, material_brand_model, craft_requirement, is_material, is_unlimited, limit_quantity, upgrade_id, room_id, spec_name, sale_unit_price, cost_unit_price, calc_method)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      const insertMany = db.transaction(rows => { for (const row of rows) insertItem.run(req.params.id, row.category || '', row.sort_order || 0, row.name, row.unit || '项', row.quantity || 1, row.material_unit_price || 0, row.labor_unit_price || 0, row.material_brand_model || '', row.craft_requirement || '', row.is_material || 0, row.is_unlimited || 0, row.limit_quantity || null, row.upgrade_id || null, row.room_id || null, row.spec_name || '', row.sale_unit_price || 0, row.cost_unit_price || 0, row.calc_method || 'manual'); });
      insertMany(items);
    }

    if (fees && Array.isArray(fees)) {
      db.prepare('DELETE FROM renovation_fee_items WHERE quote_id = ?').run(req.params.id);
      const insertFee = db.prepare('INSERT INTO renovation_fee_items (quote_id, fee_name, fee_type, fee_value, applies_to) VALUES (?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => { for (const row of rows) insertFee.run(req.params.id, row.fee_name, row.fee_type || 'fixed', row.fee_value || 0, row.applies_to || '总计'); });
      insertMany(fees);
    }

    if (rooms && Array.isArray(rooms)) {
      db.prepare('DELETE FROM renovation_rooms WHERE quote_id = ?').run(req.params.id);
      const insertRoom = db.prepare('INSERT INTO renovation_rooms (quote_id, name, ground_area, wall_area, ceiling_area, sort_order) VALUES (?, ?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => {
        for (const r of rows) insertRoom.run(req.params.id, r.name, r.ground_area || 0, r.wall_area || 0, r.ceiling_area || 0, r.sort_order || 0);
      });
      insertMany(rooms);
    }

    // 装修签约 → 自动记账
    const newStatus = status ?? existing.status;
    if (newStatus === '已签约') {
      try {
        const quote = db.prepare('SELECT * FROM renovation_quotes WHERE id = ?').get(req.params.id);
        if (quote) {
          const project = quote.project_id ? db.prepare('SELECT name FROM projects WHERE id = ?').get(quote.project_id) : null;
          const customer = quote.customer_id ? db.prepare('SELECT name FROM customers WHERE id = ?').get(quote.customer_id) : null;
          await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
            body: JSON.stringify({
              type: 'income',
              amount: quote.total_amount || 0,
              category: '装修收款',
              reference_type: 'renovation',
              reference_id: quote.id,
              reference_no: `RQ-${quote.id}`,
              project_id: quote.project_id,
              customer_id: quote.customer_id,
              counterparty: customer?.name || '',
              summary: `${project?.name || ''} 装修报价签约`,
              transaction_on: new Date().toISOString().slice(0, 10)
            })
          });
        }
      } catch (e) {
        console.error('Auto finance entry failed (renovation):', e.message);
      }
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/renovation-quotes/:id/export
router.get('/:id/export', (req, res) => {
  const db = req.db;
  try {
    const quote = db.prepare(`SELECT rq.*, p.name as project_name, cu.name as customer_name
      FROM renovation_quotes rq LEFT JOIN projects p ON rq.project_id = p.id
      LEFT JOIN customers cu ON rq.customer_id = cu.id WHERE rq.id = ?`).get(req.params.id);
    if (!quote) return res.status(404).json({ code: 404, message: '报价单不存在' });

    const items = db.prepare('SELECT * FROM renovation_quote_items WHERE quote_id = ? ORDER BY sort_order').all(req.params.id);
    const fees = db.prepare('SELECT * FROM renovation_fee_items WHERE quote_id = ?').all(req.params.id);
    const rooms = db.prepare('SELECT * FROM renovation_rooms WHERE quote_id = ? ORDER BY sort_order').all(req.params.id);

    const groupBy = req.query.groupBy || 'category';
    res.json({ code: 200, data: { quote, items, fees, rooms, groupBy } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/renovation-quotes/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM renovation_rooms WHERE quote_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_fee_items WHERE quote_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_quote_items WHERE quote_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_quotes WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
