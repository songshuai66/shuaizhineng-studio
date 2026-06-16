const express = require('express');
const router = express.Router();

// GET /api/finance-invoices — 发票列表
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page = 1, pageSize = 20, invoice_type = '', status = '', project_id = '', keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (invoice_type) { where += ' AND inv.invoice_type = ?'; params.push(invoice_type); }
    if (status) { where += ' AND inv.status = ?'; params.push(status); }
    if (project_id) { where += ' AND inv.project_id = ?'; params.push(project_id); }
    if (keyword) { where += ' AND (inv.invoice_no LIKE ? OR p.name LIKE ? OR c.name LIKE ? OR s.name LIKE ? OR inv.remark LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM invoices inv ${where}`).get(...params).count;
    const list = db.prepare(`
      SELECT inv.*,
        p.name as project_name, c.name as customer_name, s.name as supplier_name
      FROM invoices inv
      LEFT JOIN projects p ON inv.project_id = p.id
      LEFT JOIN customers c ON inv.customer_id = c.id
      LEFT JOIN suppliers s ON inv.supplier_id = s.id
      ${where}
      ORDER BY inv.invoice_date DESC, inv.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), offset);

    const summary = db.prepare(`SELECT inv.invoice_type, COUNT(*) as count, COALESCE(SUM(inv.amount), 0) as total_amount FROM invoices inv ${where} GROUP BY inv.invoice_type`).all(...params);

    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-invoices — 创建发票
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { invoice_type, invoice_no, project_id, customer_id, supplier_id, amount, tax_rate, tax_amount, total_amount, invoice_date, due_date, status, remark } = req.body;
    if (!invoice_type || !amount) return res.status(400).json({ code: 400, message: '缺少必填字段(invoice_type/amount)' });
    const result = db.prepare(`
      INSERT INTO invoices (invoice_type, invoice_no, project_id, customer_id, supplier_id, amount, tax_rate, tax_amount, total_amount, invoice_date, due_date, status, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(invoice_type, invoice_no || null, project_id || null, customer_id || null, supplier_id || null,
      amount, tax_rate || 0, tax_amount || (amount * (tax_rate || 0) / 100), total_amount || (amount + (tax_amount || (amount * (tax_rate || 0) / 100))),
      invoice_date || null, due_date || null, status || 'issued', remark || null);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/finance-invoices/:id — 更新发票
router.put('/:id', (req, res) => {
  try {
    const db = req.db;
    const record = db.prepare('SELECT * FROM invoices WHERE id = ?').get(req.params.id);
    if (!record) return res.status(404).json({ code: 404, message: '发票不存在' });
    const { invoice_type, invoice_no, amount, tax_rate, tax_amount, total_amount, invoice_date, due_date, status, remark } = req.body;
    const newTaxRate = tax_rate ?? record.tax_rate;
    const newAmount = amount ?? record.amount;
    const newTaxAmount = tax_amount ?? (newAmount * (newTaxRate || 0) / 100);
    const newTotalAmount = total_amount ?? (newAmount + newTaxAmount);
    db.prepare(`
      UPDATE invoices SET invoice_type=COALESCE(?, invoice_type), invoice_no=COALESCE(?, invoice_no),
        amount=COALESCE(?, amount), tax_rate=COALESCE(?, tax_rate), tax_amount=?,
        total_amount=?, invoice_date=COALESCE(?, invoice_date), due_date=COALESCE(?, due_date),
        status=COALESCE(?, status), remark=COALESCE(?, remark)
      WHERE id=?
    `).run(invoice_type ?? null, invoice_no ?? null, amount ?? null, newTaxRate ?? null,
      newTaxAmount, newTotalAmount, invoice_date ?? null, due_date ?? null,
      status ?? null, remark ?? null, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
