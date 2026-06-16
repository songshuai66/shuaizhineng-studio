const express = require('express');
const router = express.Router();

// GET /api/finance-ar-ap — 应收应付列表
router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { page = 1, pageSize = 20, type = '', status = '', project_id = '', keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;
    let where = 'WHERE 1=1';
    const params = [];
    if (type) { where += ' AND ar.type = ?'; params.push(type); }
    if (status) { where += ' AND ar.status = ?'; params.push(status); }
    if (project_id) { where += ' AND ar.project_id = ?'; params.push(project_id); }
    if (keyword) { where += ' AND (p.name LIKE ? OR c.name LIKE ? OR s.name LIKE ? OR ar.remark LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM ar_ap_records ar ${where}`).get(...params).count;
    const list = db.prepare(`
      SELECT ar.*,
        p.name as project_name, c.name as customer_name, s.name as supplier_name,
        (ar.total_amount - ar.paid_amount) as unpaid_amount,
        CASE WHEN ar.due_date < date('now') AND ar.status != 'paid' THEN (julianday('now') - julianday(ar.due_date)) ELSE 0 END as overdue_days
      FROM ar_ap_records ar
      LEFT JOIN projects p ON ar.project_id = p.id
      LEFT JOIN customers c ON ar.customer_id = c.id
      LEFT JOIN suppliers s ON ar.supplier_id = s.id
      ${where}
      ORDER BY ar.due_date ASC, ar.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), offset);

    const summary = db.prepare(`SELECT ar.type, COUNT(*) as count, COALESCE(SUM(ar.total_amount), 0) as total_amount, COALESCE(SUM(ar.paid_amount), 0) as paid_amount FROM ar_ap_records ar ${where} GROUP BY ar.type`).all(...params);

    res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize), summary } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-ar-ap — 创建应收应付记录
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { type, project_id, customer_id, supplier_id, total_amount, paid_amount, due_date, remark } = req.body;
    if (!type || !total_amount) return res.status(400).json({ code: 400, message: '缺少必填字段(type/total_amount)' });
    const status = (paid_amount >= total_amount) ? 'paid' : ((due_date && due_date < new Date().toISOString().slice(0, 10)) ? 'overdue' : 'pending');
    const result = db.prepare(`
      INSERT INTO ar_ap_records (type, project_id, customer_id, supplier_id, total_amount, paid_amount, due_date, status, remark)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(type, project_id || null, customer_id || null, supplier_id || null, total_amount, paid_amount || 0, due_date || null, status, remark || null);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/finance-ar-ap/:id — 更新应收应付记录
router.put('/:id', (req, res) => {
  try {
    const db = req.db;
    const record = db.prepare('SELECT * FROM ar_ap_records WHERE id = ?').get(req.params.id);
    if (!record) return res.status(404).json({ code: 404, message: '记录不存在' });
    const { total_amount, paid_amount, due_date, remark, status } = req.body;
    const newStatus = status || ((paid_amount ?? record.paid_amount) >= (total_amount ?? record.total_amount) ? 'paid' : 'pending');
    db.prepare('UPDATE ar_ap_records SET total_amount=COALESCE(?, total_amount), paid_amount=COALESCE(?, paid_amount), due_date=COALESCE(?, due_date), remark=COALESCE(?, remark), status=? WHERE id=?')
      .run(total_amount ?? null, paid_amount ?? null, due_date ?? null, remark ?? null, newStatus, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/finance-ar-ap/:id/write-off — 核销
router.post('/:id/write-off', (req, res) => {
  try {
    const db = req.db;
    const record = db.prepare('SELECT * FROM ar_ap_records WHERE id = ?').get(req.params.id);
    if (!record) return res.status(404).json({ code: 404, message: '记录不存在' });
    const { amount, account_id, transaction_on, remark } = req.body;
    if (!amount || amount <= 0) return res.status(400).json({ code: 400, message: '核销金额无效' });
    if (record.paid_amount + amount > record.total_amount) {
      return res.status(400).json({ code: 400, message: '核销金额超过未付金额' });
    }

    const newPaidAmount = record.paid_amount + amount;
    const newStatus = newPaidAmount >= record.total_amount ? 'paid' : 'pending';

    const writeOff = db.transaction(() => {
      db.prepare('UPDATE ar_ap_records SET paid_amount = ?, status = ? WHERE id = ?').run(newPaidAmount, newStatus, req.params.id);

      if (account_id) {
        const account = db.prepare('SELECT balance FROM finance_accounts WHERE id = ? AND status = 1').get(account_id);
        if (account) {
          const transType = record.type === 'ar' ? 'income' : 'expense';
          const balance_after = transType === 'income' ? account.balance + amount : account.balance - amount;
          db.prepare('UPDATE finance_accounts SET balance = ? WHERE id = ?').run(balance_after, account_id);
          const { generateSerialNo } = require('../utils/serialNo');
          const transaction_no = generateSerialNo(db, 'finance_transactions', 'transaction_no', 'FT');
          db.prepare(`INSERT INTO finance_transactions (transaction_no, account_id, project_id, type, category, amount, balance_after, reference_type, reference_no, counterparty, remark, summary, operator_id, transaction_on)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'ar_ap_writeoff', ?, ?, ?, ?, ?, ?)`)
            .run(transaction_no, account_id, record.project_id, transType,
              transType === 'income' ? '应收核销' : '应付核销', amount, balance_after,
              record.id.toString(), record.remark || '', remark || '',
              `核销${record.type === 'ar' ? '应收' : '应付'}款`, req.user?.id,
              transaction_on || new Date().toISOString().slice(0, 10));
        }
      }
    });
    writeOff();
    res.json({ code: 200, message: '核销成功', data: { paid_amount: newPaidAmount, status: newStatus } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
