const express = require('express');
const router = express.Router();
const { generateSerialNo } = require('../utils/serialNo');

// GET /api/contracts
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '', status = '', contract_type = '', business_line = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND (c.contract_no LIKE ? OR c.title LIKE ? OR cu.name LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }
    if (status) { where += ' AND c.status = ?'; params.push(status); }
    if (contract_type) { where += ' AND c.contract_type = ?'; params.push(contract_type); }
    if (business_line) { where += ' AND c.business_line = ?'; params.push(business_line); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM contracts c LEFT JOIN customers cu ON c.customer_id = cu.id ${where}`).get(...params).count;
    const list = db.prepare(`
      SELECT c.*, ct.name as template_name, cs.name as seal_name, p.name as project_name, cu.name as customer_name
      FROM contracts c LEFT JOIN contract_templates ct ON c.template_id = ct.id
      LEFT JOIN contract_seals cs ON c.seal_id = cs.id
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN customers cu ON c.customer_id = cu.id
      ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?
    `).all(...params, parseInt(pageSize), offset);

    const summary = {
      total: db.prepare('SELECT COUNT(*) as count FROM contracts').get().count,
      pending: db.prepare("SELECT COUNT(*) as count FROM contracts WHERE status IN ('待签署','客户已签')").get().count,
      signed: db.prepare("SELECT COUNT(*) as count FROM contracts WHERE status = '已签署'").get().count,
      totalAmount: db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM contracts').get().total,
    };

    res.json({ code: 200, data: { list, total, summary, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/contracts/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const item = db.prepare(`
      SELECT c.*, ct.name as template_name, cs.name as seal_name, p.name as project_name, cu.name as customer_name
      FROM contracts c LEFT JOIN contract_templates ct ON c.template_id = ct.id
      LEFT JOIN contract_seals cs ON c.seal_id = cs.id
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN customers cu ON c.customer_id = cu.id
      WHERE c.id = ?
    `).get(req.params.id);
    if (!item) return res.status(404).json({ code: 404, message: '合同不存在' });
    res.json({ code: 200, data: item });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/contracts
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, title: bodyTitle, template_id, project_id, customer_id, content, amount, seal_id,
      contract_type, business_line, sign_date, expire_date, remark } = req.body;
    const title = bodyTitle || name;
    if (!title) return res.status(400).json({ code: 400, message: '合同标题不能为空' });
    const contract_no = generateSerialNo(db, 'contracts', 'contract_no', 'CT');
    const result = db.prepare(`INSERT INTO contracts (contract_no, template_id, project_id, customer_id, title, content, amount, status, seal_id, created_by, contract_type, business_line, sign_date, expire_date, remark)
      VALUES (?,?,?,?,?,?,?,'待签署',?,?,?,?,?,?,?)`)
      .run(contract_no, template_id || null, project_id || null, customer_id || null,
        title, content || null, amount || 0, seal_id || null, req.user?.id || null,
        contract_type || null, business_line || '智能整装', sign_date || null, expire_date || null, remark || null);
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid, contract_no } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/contracts/:id
router.put('/:id', async (req, res) => {
  const db = req.db;
  try {
    const { name, title: bodyTitle, content, amount, status, seal_id,
      contract_type, business_line, sign_date, expire_date, remark, template_id, project_id, customer_id } = req.body;
    const title = bodyTitle || name;
    db.prepare(`UPDATE contracts SET title=?, content=?, amount=?, status=?, seal_id=?, contract_type=?, business_line=?, sign_date=?, expire_date=?, remark=?, template_id=?, project_id=?, customer_id=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(title, content, amount, status, seal_id, contract_type, business_line, sign_date, expire_date, remark, template_id, project_id, customer_id, req.params.id);

    // 合同状态更新为已签署 → 自动记账
    if (status === '已签署' || status === 'signed') {
      try {
        const item = db.prepare('SELECT * FROM contracts WHERE id = ?').get(req.params.id);
        if (item && item.project_id) {
          const project = db.prepare('SELECT name FROM projects WHERE id = ?').get(item.project_id);
          const customer = item.customer_id ? db.prepare('SELECT name FROM customers WHERE id = ?').get(item.customer_id) : null;
          await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
            body: JSON.stringify({
              type: 'income',
              amount: item.amount || 0,
              category: '合同收款',
              reference_type: 'contract',
              reference_id: req.params.id,
              reference_no: item.contract_no || '',
              project_id: item.project_id,
              customer_id: item.customer_id,
              counterparty: customer?.name || '',
              summary: `${project?.name || ''} 合同签署`,
              transaction_on: new Date().toISOString().slice(0, 10)
            })
          });
        }
      } catch (e) {
        console.error('[ALERT][Contract] 合同更新自动记账失败，合同已保存但账务未记录:', { contractId: req.params.id, error: e.message, timestamp: new Date().toISOString() });
      }
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/contracts/:id/sign
router.put('/:id/sign', async (req, res) => {
  const db = req.db;
  try {
    const { sign_type, sign_mode } = req.body;
    const now = new Date().toISOString();
    if (sign_type === 'customer') {
      db.prepare('UPDATE contracts SET signed_by_customer = ?, status = ?, sign_date = COALESCE(sign_date, ?) WHERE id = ?')
        .run(now, '客户已签', now.split('T')[0], req.params.id);
    } else {
      db.prepare('UPDATE contracts SET signed_by_company = ?, status = ?, sign_date = COALESCE(sign_date, ?) WHERE id = ?')
        .run(now, '已签署', now.split('T')[0], req.params.id);
    }

    // 合同签署 → 自动记账
    if (sign_type !== 'customer') {
      try {
        const item = db.prepare('SELECT * FROM contracts WHERE id = ?').get(req.params.id);
        if (item && item.project_id) {
          const project = db.prepare('SELECT name FROM projects WHERE id = ?').get(item.project_id);
          const customer = item.customer_id ? db.prepare('SELECT name FROM customers WHERE id = ?').get(item.customer_id) : null;
          await fetch(`http://localhost:${process.env.PORT || 3001}/api/finance/entry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': req.headers.authorization },
            body: JSON.stringify({
              type: 'income',
              amount: item.amount || 0,
              category: '合同收款',
              reference_type: 'contract',
              reference_id: req.params.id,
              reference_no: item.contract_no || '',
              project_id: item.project_id,
              customer_id: item.customer_id,
              counterparty: customer?.name || '',
              summary: `${project?.name || ''} 合同签署`,
              transaction_on: new Date().toISOString().slice(0, 10)
            })
          });
        }
      } catch (e) {
        console.error('[ALERT][Contract] 合同签署自动记账失败，合同已签署但账务未记录:', { contractId: req.params.id, error: e.message, timestamp: new Date().toISOString() });
      }
    }

    res.json({ code: 200, message: '签署成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/contracts/preview
router.get('/preview', (req, res) => {
  const db = req.db;
  try {
    const { template_id, project_id, customer_id } = req.query;
    const template = template_id ? db.prepare('SELECT * FROM contract_templates WHERE id = ?').get(template_id) : null;
    if (!template) return res.status(404).json({ code: 404, message: '模板不存在' });

    const customer = customer_id ? db.prepare('SELECT * FROM customers WHERE id = ?').get(customer_id) : null;
    const project = project_id ? db.prepare('SELECT * FROM projects WHERE id = ?').get(project_id) : null;

    let content = template.content || '';
    content = content.replace(/\{客户名称\}/g, customer?.name || '');
    content = content.replace(/\{项目名称\}/g, project?.name || '');
    content = content.replace(/\{合同金额\}/g, project?.total_price ? `¥${Number(project.total_price).toLocaleString()}` : '');
    content = content.replace(/\{签署日期\}/g, new Date().toISOString().split('T')[0]);
    content = content.replace(/\{公司名称\}/g, '智能整装');

    res.json({ code: 200, data: { content, template: template.name } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/contracts/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try { db.prepare('DELETE FROM contracts WHERE id = ?').run(req.params.id); res.json({ code: 200, message: '删除成功' }); }
  catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
