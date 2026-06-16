const express = require('express');
const router = express.Router();

const stageSubquery = "COALESCE((SELECT name FROM project_nodes WHERE project_id = p.id AND status IN ('进行中','暂停中') ORDER BY sort_order LIMIT 1), (SELECT name FROM project_nodes WHERE project_id = p.id AND status = '未开始' ORDER BY sort_order LIMIT 1))";
const activeNodeStatus = "(SELECT status FROM project_nodes WHERE project_id = p.id AND status IN ('进行中','暂停中') ORDER BY sort_order LIMIT 1)";
const activeNodeOvertime = "(SELECT CASE WHEN start_on IS NOT NULL AND date(start_on, '+' || estimated_days || ' days') < date('now') THEN 1 ELSE 0 END FROM project_nodes WHERE project_id = p.id AND status IN ('进行中','暂停中') ORDER BY sort_order LIMIT 1)";
const displayStatusExpr = `CASE WHEN p.status = '进行中' AND ${activeNodeStatus} = '暂停中' THEN '暂停中' WHEN p.status IN ('进行中','暂停中') AND ${activeNodeOvertime} = 1 THEN '已超时' ELSE p.status END as display_status`;

// GET /api/projects/all - Simple list for dropdowns
router.get('/all', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT id, name, business_line, status FROM projects ORDER BY name').all();
  res.json({ code: 200, data: list });
});

// GET /api/projects - List projects with filters
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, keyword = '', status = '', business_line = '', manager_id = '', current_stage = '' } = req.query;
  const offset = (page - 1) * pageSize;
  let where = 'WHERE 1=1';
  const params = [];
  if (keyword) { where += ' AND p.name LIKE ?'; params.push(`%${keyword}%`); }
  if (status) { where += ' AND p.status = ?'; params.push(status); }
  if (business_line) { where += ' AND p.business_line = ?'; params.push(business_line); }
  if (manager_id) { where += ' AND p.manager_id = ?'; params.push(parseInt(manager_id)); }
  if (current_stage) { where += ` AND ${stageSubquery} = ?`; params.push(current_stage); }

  const total = db.prepare(`SELECT COUNT(*) as count FROM projects p ${where}`).get(...params).count;
  const list = db.prepare(`SELECT p.*, c.name as customer_name, ${stageSubquery} as current_stage, ${displayStatusExpr} FROM projects p LEFT JOIN customers c ON p.customer_id = c.id ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/projects/stats - Aggregate statistics for sidebar
router.get('/stats', (req, res) => {
  const db = req.db;
  const { keyword = '', status = '', business_line = '', current_stage = '' } = req.query;
  let where = 'WHERE 1=1';
  const params = [];
  if (keyword) { where += ' AND p.name LIKE ?'; params.push(`%${keyword}%`); }
  if (status) { where += ' AND p.status = ?'; params.push(status); }
  if (business_line) { where += ' AND p.business_line = ?'; params.push(business_line); }
  if (current_stage) { where += ` AND ${stageSubquery} = ?`; params.push(current_stage); }

  const stats = db.prepare(`SELECT COUNT(*) as total, SUM(CASE WHEN p.status = '进行中' THEN 1 ELSE 0 END) as active, COALESCE(SUM(p.contract_price), 0) as total_contract, COALESCE(SUM(p.total_cost), 0) as total_cost FROM projects p ${where}`).get(...params);

  const projectIds = db.prepare(`SELECT p.id FROM projects p ${where}`).all(...params).map(p => p.id);
  let totalRevenue = 0;
  if (projectIds.length > 0) {
    const ph = projectIds.map(() => '?').join(',');
    totalRevenue = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM finance_transactions WHERE type = '收入' AND project_id IN (${ph})`).get(...projectIds).total;
  }

  res.json({ code: 200, data: { ...stats, total_revenue: totalRevenue, total_profit: totalRevenue - stats.total_cost } });
});

// GET /api/projects/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const project = db.prepare(`SELECT p.*, c.name as customer_name, ${displayStatusExpr} FROM projects p LEFT JOIN customers c ON p.customer_id = c.id WHERE p.id = ?`).get(req.params.id);
  if (!project) return res.status(404).json({ code: 404, message: '项目不存在' });
  res.json({ code: 200, data: project });
});

// GET /api/projects/:id/relations — 项目全关联数据
router.get('/:id/relations', (req, res) => {
  const db = req.db;
  const { id } = req.params;

  const project = db.prepare('SELECT id, customer_id FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ code: 404, message: '项目不存在' });

  const customer = db.prepare('SELECT id, name, phone FROM customers WHERE id = ?').get(project.customer_id);

  const designs = db.prepare(`
    SELECT id, name, status, created_at
    FROM designs WHERE customer_id = ? ORDER BY created_at DESC
  `).all(project.customer_id);

  const quotes = db.prepare(`
    SELECT id, name, total_price, status, created_at
    FROM quotes WHERE customer_id = ? OR project_id = ? ORDER BY created_at DESC
  `).all(project.customer_id, id);

  const contracts = db.prepare(`
    SELECT id, title as name, status, created_at
    FROM contracts WHERE customer_id = ? OR project_id = ? ORDER BY created_at DESC
  `).all(project.customer_id, id);

  const service_tickets = db.prepare(`
    SELECT id, title as name, status, priority, created_at
    FROM service_tickets WHERE customer_id = ? OR project_id = ? ORDER BY created_at DESC
  `).all(project.customer_id, id);

  const purchase_orders = db.prepare(`
    SELECT po.*, s.name as supplier_name
    FROM purchase_orders po
    LEFT JOIN suppliers s ON po.supplier_id = s.id
    WHERE po.project_id = ? AND po.status != '已取消'
    ORDER BY po.created_at DESC
  `).all(id);

  const stock_movements = db.prepare(`
    SELECT sm.*, p.name as product_name, p.model, w.name as warehouse_name
    FROM stock_movements sm
    JOIN products p ON sm.product_id = p.id
    LEFT JOIN warehouses w ON sm.warehouse_id = w.id
    WHERE sm.project_id = ? AND sm.movement_type = '项目出库'
    ORDER BY sm.created_at DESC
  `).all(id);

  res.json({ code: 200, data: { project, customer, designs, quotes, contracts, service_tickets, purchase_orders, stock_movements } });
});

// POST /api/projects - Create project
router.post('/', (req, res) => {
  const db = req.db;
  const { customer_id, name, description, design_price, construction_price, total_price, start_on, end_on, business_line, category_id, address, contract_price, manager_id, designer_id, expected_end_on, status } = req.body;

  if (!customer_id || !name) {
    return res.status(400).json({ code: 400, message: '客户和项目名称不能为空' });
  }

  // Generate project number
  const count = db.prepare('SELECT COUNT(*) as c FROM projects').get().c;
  const project_no = `PRJ${String(count + 1).padStart(4, '0')}`;

  // 未提供时从客户同步 business_category
  let bl = business_line;
  if (!bl) {
    const customer = db.prepare('SELECT business_category FROM customers WHERE id = ?').get(customer_id);
    bl = customer?.business_category || '智能整装';
  }

  const result = db.prepare(`
    INSERT INTO projects (customer_id, name, project_no, description, address, status, contract_price, design_price, construction_price, total_price, start_on, expected_end_on, end_on, manager_id, designer_id, category_id, business_line, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(customer_id, name, project_no, description, address, status || '待启动', contract_price || 0, design_price || 0, construction_price || 0, total_price || 0, start_on, expected_end_on, end_on, manager_id || null, designer_id || null, category_id || null, bl, req.user.id);

  const projectId = result.lastInsertRowid;
  // 同步客户: business_category + project_manager_id
  db.prepare("UPDATE customers SET business_category = ?, project_manager_id = ?, updated_at = bjnow() WHERE id = ?")
    .run(bl, manager_id || null, customer_id);

  // Auto-generate project nodes from category_nodes (preferred) or service_status_templates (fallback)
  if (category_id) {
    const catNodes = db.prepare('SELECT * FROM category_nodes WHERE category_id = ? ORDER BY sort_order').all(category_id);
    if (catNodes.length > 0) {
      const insertPNode = db.prepare(`INSERT INTO project_nodes (project_id, name, sort_order, status, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, '未开始', ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const cn of catNodes) {
        insertPNode.run(projectId, cn.name, cn.sort_order, cn.estimated_days, cn.is_inspection_needed, cn.is_acceptance_needed, cn.is_signature_needed, cn.estimated_labor_cost, cn.estimated_material_cost, cn.triggers_project_start || 0, cn.triggers_project_finish || 0, cn.triggers_project_acceptance || 0);
      }
    }
  } else {
    const stages = db.prepare("SELECT * FROM service_status_templates WHERE business_line = ? AND parent_type = 'business_line' AND status = 1 ORDER BY sort_order").all(bl);
    if (stages.length > 0) {
      const insertPNode = db.prepare(`INSERT INTO project_nodes (project_id, name, sort_order, status, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost) VALUES (?, ?, ?, '未开始', 7, 0, 0, 0, 0, 0)`);
      for (const s of stages) {
        insertPNode.run(projectId, s.node_name, s.sort_order);
      }
    }
  }

  res.json({ code: 200, message: '创建成功', data: { id: projectId, project_no } });
});

// PUT /api/projects/:id - Update project
router.put('/:id', (req, res) => {
  const db = req.db;
  const { customer_id, name, description, status, design_price, construction_price, total_price, start_on, end_on, business_line, address, contract_price, manager_id, designer_id, expected_end_on, category_id } = req.body;

  // 记录旧客户，用于改派时清理
  const oldProject = db.prepare('SELECT customer_id FROM projects WHERE id = ?').get(req.params.id);
  const oldCustomerId = oldProject?.customer_id;

  // Sync business_category from customer if customer changed and no explicit business_line
  let bl = business_line;
  if (!bl && customer_id) {
    const customer = db.prepare('SELECT business_category FROM customers WHERE id = ?').get(customer_id);
    bl = customer?.business_category;
  }

  db.prepare(`
  UPDATE projects SET customer_id=?, name=?, description=?, status=?, design_price=?, construction_price=?, total_price=?, start_on=?, end_on=?, business_line=?, address=?, contract_price=?, manager_id=?, designer_id=?, expected_end_on=?, category_id=?, updated_at=bjnow()
  WHERE id=?
  `).run(customer_id, name, description, status, design_price, construction_price, total_price, start_on, end_on, bl, address, contract_price, manager_id, designer_id, expected_end_on, category_id, req.params.id);

  // 同步新客户: business_category + project_manager_id
  if (customer_id) {
    db.prepare("UPDATE customers SET business_category = ?, project_manager_id = ?, updated_at = bjnow() WHERE id = ?")
      .run(bl || null, manager_id || null, customer_id);
  }
  // 改派时清理旧客户的 project_manager_id
  if (oldCustomerId && oldCustomerId !== customer_id) {
    db.prepare("UPDATE customers SET project_manager_id = NULL, updated_at = bjnow() WHERE id = ?")
      .run(oldCustomerId);
  }

  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/projects/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM project_nodes WHERE project_id = ?').run(req.params.id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
