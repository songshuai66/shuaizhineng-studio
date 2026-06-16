const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/service-tickets
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, keyword = '', status = '', priority = '', service_type = '', business_line = '' } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(pageSize);
  let where = 'WHERE 1=1';
  const params = [];
  if (keyword) { where += ' AND (st.ticket_no LIKE ? OR st.title LIKE ? OR c.name LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }
  if (status) { where += ' AND st.status = ?'; params.push(status); }
  if (priority) { where += ' AND st.priority = ?'; params.push(priority); }
  if (service_type) { where += ' AND st.service_type = ?'; params.push(service_type); }
  if (business_line) { where += ' AND st.business_line = ?'; params.push(business_line); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM service_tickets st LEFT JOIN customers c ON st.customer_id = c.id ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT st.*, c.name as customer_name, p.name as project_name, u.display_name as assigned_name
    FROM service_tickets st
    LEFT JOIN customers c ON st.customer_id = c.id
    LEFT JOIN projects p ON st.project_id = p.id
    LEFT JOIN users u ON st.assigned_to = u.id
    ${where} ORDER BY st.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  const summary = {
    total: db.prepare('SELECT COUNT(*) as count FROM service_tickets').get().count,
    pending: db.prepare("SELECT COUNT(*) as count FROM service_tickets WHERE status IN ('待分配','处理中')").get().count,
    completedThisMonth: db.prepare("SELECT COUNT(*) as count FROM service_tickets WHERE status = '已完成' AND updated_at >= date('now','start of month')").get().count,
    avgDays: db.prepare('SELECT ROUND(AVG(julianday(completed_at) - julianday(created_at)), 1) as v FROM service_tickets WHERE completed_at IS NOT NULL').get().v || 0,
  };

  res.json({ code: 200, data: { list, total, summary, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/service-tickets/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const ticket = db.prepare('SELECT st.*, c.name as customer_name, p.name as project_name FROM service_tickets st LEFT JOIN customers c ON st.customer_id = c.id LEFT JOIN projects p ON st.project_id = p.id WHERE st.id = ?').get(req.params.id);
  if (!ticket) return res.status(404).json({ code: 404, message: '工单不存在' });
  res.json({ code: 200, data: ticket });
});

// POST /api/service-tickets
router.post('/', (req, res) => {
  const db = req.db;
  const { customer_id, project_id, title, category, priority, description, assigned_to, business_line,
    service_type, fee_decision, visit_fee, service_fee, parts_fee, logistics_fee, total_fee,
    is_under_warranty, warranty_source, warranty_expiry, free_visit_used,
    supplier_id, replacement_product_id, has_installation, tracking_number } = req.body;
  if (!title) return res.status(400).json({ code: 400, message: '工单标题不能为空' });
  const ticket_no = generateSerialNo(db, 'service_tickets', 'ticket_no', 'ST');
  const result = db.prepare(`INSERT INTO service_tickets
    (ticket_no, customer_id, project_id, title, category, priority, status, description, assigned_to, creator_id,
     business_line, service_type, fee_decision, visit_fee, service_fee, parts_fee, logistics_fee, total_fee,
     is_under_warranty, warranty_source, warranty_expiry, free_visit_used,
     supplier_id, replacement_product_id, has_installation, tracking_number)
    VALUES (?,?,?,?,?,?,'待分配',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(ticket_no, customer_id || null, project_id || null, title, category || null, priority || '普通', description || null,
      assigned_to || null, req.user?.id || null,
      business_line || '智能整装', service_type || 'debugging', fee_decision || null,
      visit_fee || 0, service_fee || 0, parts_fee || 0, logistics_fee || 0, total_fee || 0,
      is_under_warranty ? 1 : 0, warranty_source || null, warranty_expiry || null, free_visit_used ? 1 : 0,
      supplier_id || null, replacement_product_id || null, has_installation ? 1 : 0, tracking_number || null);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid, ticket_no } });
});

// PUT /api/service-tickets/:id
router.put('/:id', async (req, res) => {
  const db = req.db;
  const existing = db.prepare('SELECT * FROM service_tickets WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '工单不存在' });

  const fields = ['title','category','priority','status','description','assigned_to','business_line',
    'service_type','fee_decision','visit_fee','service_fee','parts_fee','logistics_fee','total_fee',
    'is_under_warranty','warranty_source','warranty_expiry','free_visit_used',
    'supplier_id','replacement_product_id','has_installation','tracking_number'];

  const sets = [];
  const params = [];
  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      sets.push(`${f} = ?`);
      params.push(req.body[f]);
    }
  });

  sets.push('updated_at = CURRENT_TIMESTAMP');

  if (req.body.status === '已完成' && !req.body.completed_at) {
    sets.push('completed_at = CURRENT_TIMESTAMP');
  }

  if (sets.length === 1) return res.json({ code: 200, message: '无变更' });

  params.push(req.params.id);
  db.prepare(`UPDATE service_tickets SET ${sets.join(', ')} WHERE id = ?`).run(...params);

  // 服务完成(收费) → 自动记账
  if (req.body.status === '已完成') {
    try {
      const ticket = db.prepare('SELECT st.*, c.name as customer_name FROM service_tickets st LEFT JOIN customers c ON st.customer_id = c.id WHERE st.id = ?').get(req.params.id);
      if (ticket && (ticket.fee_decision === 'charge' || (ticket.total_fee || 0) > 0)) {
        const project = ticket.project_id ? db.prepare('SELECT name FROM projects WHERE id = ?').get(ticket.project_id) : null;
        await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
          body: JSON.stringify({
            type: 'income',
            amount: ticket.total_fee || 0,
            category: '服务收入',
            reference_type: 'service',
            reference_id: ticket.id,
            reference_no: ticket.ticket_no || `ST-${ticket.id}`,
            project_id: ticket.project_id,
            counterparty: ticket.customer_name || '',
            summary: `${project?.name || ''} 服务费收入`,
            transaction_on: new Date().toISOString().slice(0, 10)
          })
        });
      }
    } catch (e) {
      console.error('Auto finance entry failed (service):', e.message);
    }
  }

  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/service-tickets/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM service_tickets WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
