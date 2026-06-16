const express = require('express');
const router = express.Router();

// GET /api/quotes - List quotes
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, customer_id = '', status = '', business_line = '' } = req.query;
  const offset = (page - 1) * pageSize;

  let where = 'WHERE 1=1';
  const params = [];

  if (customer_id) {
    where += ' AND q.customer_id = ?';
    params.push(customer_id);
  }
  if (status) {
    where += ' AND q.status = ?';
    params.push(status);
  }
  if (business_line) {
    where += ' AND q.business_line = ?';
    params.push(business_line);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM quotes q ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT q.*, c.name as customer_name, d.title as design_name, u.display_name as creator_name
    FROM quotes q
    LEFT JOIN customers c ON q.customer_id = c.id
    LEFT JOIN designs d ON q.design_id = d.id
    LEFT JOIN users u ON q.created_by = u.id
    ${where}
    ORDER BY q.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/quotes/:id - Get quote detail with items
router.get('/:id', (req, res) => {
  const db = req.db;
  const quote = db.prepare(`
    SELECT q.*, c.name as customer_name, d.title as design_name, u.display_name as creator_name
    FROM quotes q
    LEFT JOIN customers c ON q.customer_id = c.id
    LEFT JOIN designs d ON q.design_id = d.id
    LEFT JOIN users u ON q.created_by = u.id
    WHERE q.id = ?
  `).get(req.params.id);

  if (!quote) {
    return res.status(404).json({ code: 404, message: '报价不存在' });
  }

  const items = db.prepare(`
    SELECT qi.*, p.name as product_name
    FROM quote_items qi
    LEFT JOIN products p ON qi.product_id = p.id
    WHERE qi.quote_id = ?
    ORDER BY qi.sort_order ASC
  `).all(req.params.id);
  quote.items = items;

  res.json({ code: 200, data: quote });
});

// POST /api/quotes - Create quote with items
router.post('/', (req, res) => {
  const db = req.db;
  const { customer_id, design_id, total_price, discount_amount, final_amount, remark, items = [] } = req.body;

  if (!customer_id) {
    return res.status(400).json({ code: 400, message: '客户不能为空' });
  }

  // Generate quote number
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = db.prepare(`SELECT COUNT(*) as count FROM quotes WHERE quote_number LIKE ?`).get(`QT${today}%`).count;
  const quote_number = `QT${today}${String(count + 1).padStart(3, '0')}`;

  const insertQuote = db.prepare(`
    INSERT INTO quotes (customer_id, design_id, quote_number, total_price, discount_amount, final_amount, remark, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO quote_items (quote_id, product_id, category, name, brand, model, unit, quantity, unit_price, total_price, cost_price, remark, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction(() => {
    const result = insertQuote.run(customer_id, design_id || null, quote_number, total_price || 0, discount_amount || 0, final_amount || 0, remark, req.user.id);
    const quoteId = result.lastInsertRowid;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      insertItem.run(quoteId, item.product_id || null, item.category, item.name, item.brand, item.model, item.unit || '个', item.quantity || 1, item.unit_price || 0, item.total_price || 0, item.cost_price || 0, item.remark, i);
    }

    return quoteId;
  });

  const quoteId = transaction();
  res.json({ code: 200, message: '创建成功', data: { id: quoteId, quote_number } });
});

// PUT /api/quotes/:id - Update quote
router.put('/:id', (req, res) => {
  const db = req.db;
  const { customer_id, design_id, total_price, discount_amount, final_amount, status, remark, items = [] } = req.body;

  const existing = db.prepare('SELECT id FROM quotes WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '报价不存在' });

  const updateAll = db.transaction(() => {
    db.prepare(`
      UPDATE quotes SET customer_id=?, design_id=?, total_price=?, discount_amount=?, final_amount=?, status=?, remark=?, updated_at=bjnow()
      WHERE id=?
    `).run(customer_id, design_id, total_price, discount_amount, final_amount, status, remark, req.params.id);

    if (items.length > 0) {
      db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(req.params.id);
      const insertItem = db.prepare(`
        INSERT INTO quote_items (quote_id, product_id, category, name, brand, model, unit, quantity, unit_price, total_price, cost_price, remark, sort_order)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        insertItem.run(req.params.id, item.product_id || null, item.category, item.name, item.brand, item.model, item.unit || '个', item.quantity || 1, item.unit_price || 0, item.total_price || 0, item.cost_price || 0, item.remark, i);
      }
    }
  });
  updateAll();

  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/quotes/:id - Delete quote
router.delete('/:id', (req, res) => {
  const db = req.db;
  const existing = db.prepare('SELECT id FROM quotes WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '报价不存在' });
  const deleteAll = db.transaction(() => {
    db.prepare('DELETE FROM quote_items WHERE quote_id = ?').run(req.params.id);
    db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
  });
  deleteAll();
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;