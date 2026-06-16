const express = require('express');
const router = express.Router();

// GET /api/project-nodes?project_id=xxx
router.get('/', (req, res) => {
  const db = req.db;
  const { project_id, page = 1, pageSize = 50 } = req.query;
  const offset = (page - 1) * pageSize;
  const overtimeExpr = "CASE WHEN pn.status IN ('进行中','暂停中') AND pn.start_on IS NOT NULL AND date(pn.start_on, '+' || pn.estimated_days || ' days') < date('now') THEN '已超时' ELSE pn.status END as display_status";
  let list, total;
  if (project_id) {
    total = db.prepare('SELECT COUNT(*) as count FROM project_nodes WHERE project_id = ?').get(project_id).count;
    list = db.prepare(`SELECT pn.*, ${overtimeExpr} FROM project_nodes pn WHERE pn.project_id = ? ORDER BY pn.sort_order ASC LIMIT ? OFFSET ?`).all(project_id, parseInt(pageSize), offset);
  } else {
    total = db.prepare('SELECT COUNT(*) as count FROM project_nodes').get().count;
    list = db.prepare(`SELECT pn.*, ${overtimeExpr} FROM project_nodes pn ORDER BY pn.project_id, pn.sort_order ASC LIMIT ? OFFSET ?`).all(parseInt(pageSize), offset);
  }
  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/project-nodes/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const node = db.prepare('SELECT * FROM project_nodes WHERE id = ?').get(req.params.id);
  if (!node) return res.status(404).json({ code: 404, message: '节点不存在' });
  res.json({ code: 200, data: node });
});

// POST /api/project-nodes
router.post('/', (req, res) => {
  const db = req.db;
  const { project_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, remark } = req.body;
  if (!project_id || !name) return res.status(400).json({ code: 400, message: '项目ID和节点名称不能为空' });
  const result = db.prepare(`INSERT INTO project_nodes (project_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(project_id, name, sort_order || 0, estimated_days || 0, is_inspection_needed || 0, is_acceptance_needed || 0, is_signature_needed || 0, estimated_labor_cost || 0, estimated_material_cost || 0, remark);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/project-nodes/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, sort_order, status, estimated_days, start_on, end_on, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, actual_labor_cost, actual_material_cost, remark } = req.body;
  const oldNode = db.prepare('SELECT project_id, status, name FROM project_nodes WHERE id = ?').get(req.params.id);
  db.prepare(`UPDATE project_nodes SET name=?, sort_order=?, status=?, estimated_days=?, start_on=?, end_on=?, is_inspection_needed=?, is_acceptance_needed=?, is_signature_needed=?, estimated_labor_cost=?, estimated_material_cost=?, actual_labor_cost=?, actual_material_cost=?, remark=?, updated_at=bjnow() WHERE id=?`)
    .run(name, sort_order, status, estimated_days, start_on, end_on, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, actual_labor_cost, actual_material_cost, remark, req.params.id);
  // 节点状态变为「进行中」时，同步更新客户 service_status
  if (status === '进行中' && oldNode && oldNode.status !== '进行中') {
    const project = db.prepare('SELECT customer_id FROM projects WHERE id = ?').get(oldNode.project_id);
    if (project && project.customer_id) {
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?")
        .run(name || oldNode.name, project.customer_id);
    }
    // 若该节点为项目启动节点，自动同步项目状态：待启动 → 进行中
    const thisNode = db.prepare('SELECT triggers_project_start, triggers_project_finish, triggers_project_acceptance FROM project_nodes WHERE id = ?').get(req.params.id);
    if (thisNode) {
      const proj = db.prepare("SELECT status FROM projects WHERE id = ?").get(oldNode.project_id);
      if (proj) {
        if (thisNode.triggers_project_start === 1 && proj.status === '待启动') {
          db.prepare("UPDATE projects SET status = '进行中', start_on = date('now'), updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
        if (thisNode.triggers_project_finish === 1 && proj.status === '进行中') {
          db.prepare("UPDATE projects SET status = '已完工', end_on = date('now'), updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
        if (thisNode.triggers_project_acceptance === 1 && proj.status === '已完工') {
          db.prepare("UPDATE projects SET status = '已验收', updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
      }
    }
  }
  // 节点暂停中 → 项目同步为暂停中（仅当该节点为当前进行阶段）
  if (status === '暂停中' && oldNode && oldNode.status !== '暂停中') {
    const currentStageNode = db.prepare("SELECT id FROM project_nodes WHERE project_id = ? AND status IN ('进行中','暂停中') ORDER BY sort_order LIMIT 1").get(oldNode.project_id);
    if (currentStageNode && currentStageNode.id === parseInt(req.params.id)) {
      db.prepare("UPDATE projects SET status = '暂停中', updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
    }
  }
  // 自动生成待办
  const newNode = db.prepare('SELECT * FROM project_nodes WHERE id = ?').get(req.params.id);
  if (newNode && oldNode) {
    // 节点变为"进行中" → 生成巡检待办
    if (status === '进行中' && oldNode.status !== '进行中' && newNode.is_inspection_needed === 1) {
      db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
        VALUES (?,?,?,?,?,?,date('now','+3 days'))`).run(
        newNode.project_id, `巡检: ${newNode.name}`, '巡检', 'normal', 'auto', newNode.id
      );
    }
    // 节点变为"已完成" → 生成验收待办
    if (status === '已完成' && oldNode.status !== '已完成' && newNode.is_acceptance_needed === 1) {
      db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
        VALUES (?,?,?,?,?,?,date('now'))`).run(
        newNode.project_id, `验收: ${newNode.name}`, '验收', 'high', 'auto', newNode.id
      );
    }
    // 节点变为"进行中"且预计完工日在3天内 → 生成提醒待办
    if (status === '进行中' && oldNode.status !== '进行中' && newNode.end_on) {
      const daysLeft = Math.ceil((new Date(newNode.end_on) - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft >= 0 && daysLeft <= 3) {
        db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
          VALUES (?,?,?,?,?,?,?)`).run(
          newNode.project_id, `即将到期: ${newNode.name} (剩${daysLeft}天)`, '提醒', 'high', 'auto', newNode.id, newNode.end_on
        );
      }
    }
  }
  // 完工/验收 → 同步客户 service_status
  const syncProj = db.prepare("SELECT customer_id, status FROM projects WHERE id = ?").get(oldNode.project_id);
  if (syncProj?.customer_id) {
    if (syncProj.status === "已完工") {
      let svcStatus = "售后";
      const ticket = db.prepare("SELECT status FROM service_tickets WHERE customer_id = ? AND status NOT IN ('已完成','已关闭') ORDER BY created_at DESC LIMIT 1").get(syncProj.customer_id);
      if (ticket) svcStatus = "售后-" + ticket.status;
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?").run(svcStatus, syncProj.customer_id);
    } else if (syncProj.status === "已验收") {
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?").run("售后-已验收", syncProj.customer_id);
    }
  }
  res.json({ code: 200, message: '更新成功' });
});

// PUT /api/project-nodes/:id/status - 更新节点状态
router.put('/:id/status', (req, res) => {
  const db = req.db;
  const { status, start_on, end_on } = req.body;
  const oldNode = db.prepare('SELECT project_id, status, name FROM project_nodes WHERE id = ?').get(req.params.id);
  db.prepare('UPDATE project_nodes SET status=?, start_on=?, end_on=?, updated_at=bjnow() WHERE id=?')
    .run(status, start_on, end_on, req.params.id);
  // 节点状态变为「进行中」时，同步更新客户 service_status
  if (status === '进行中' && oldNode && oldNode.status !== '进行中') {
    const nodeName = oldNode.name;
    const project = db.prepare('SELECT customer_id FROM projects WHERE id = ?').get(oldNode.project_id);
    if (project && project.customer_id) {
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?")
        .run(nodeName, project.customer_id);
    }
    // 若该节点为项目启动节点，自动同步项目状态：待启动 → 进行中
    const thisNode = db.prepare('SELECT triggers_project_start, triggers_project_finish, triggers_project_acceptance FROM project_nodes WHERE id = ?').get(req.params.id);
    if (thisNode) {
      const proj = db.prepare("SELECT status FROM projects WHERE id = ?").get(oldNode.project_id);
      if (proj) {
        if (thisNode.triggers_project_start === 1 && proj.status === '待启动') {
          db.prepare("UPDATE projects SET status = '进行中', start_on = date('now'), updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
        if (thisNode.triggers_project_finish === 1 && proj.status === '进行中') {
          db.prepare("UPDATE projects SET status = '已完工', end_on = date('now'), updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
        if (thisNode.triggers_project_acceptance === 1 && proj.status === '已完工') {
          db.prepare("UPDATE projects SET status = '已验收', updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
        }
      }
    }
  }
  // 节点暂停中 → 项目同步为暂停中（仅当该节点为当前进行阶段）
  if (status === '暂停中' && oldNode && oldNode.status !== '暂停中') {
    const currentStageNode = db.prepare("SELECT id FROM project_nodes WHERE project_id = ? AND status IN ('进行中','暂停中') ORDER BY sort_order LIMIT 1").get(oldNode.project_id);
    if (currentStageNode && currentStageNode.id === parseInt(req.params.id)) {
      db.prepare("UPDATE projects SET status = '暂停中', updated_at = bjnow() WHERE id = ?").run(oldNode.project_id);
    }
  }
  // 自动生成待办
  (() => {
    const freshNode = db.prepare('SELECT * FROM project_nodes WHERE id = ?').get(req.params.id);
    if (!freshNode || !oldNode) return;
    // 节点变为"进行中" → 生成巡检待办
    if (status === '进行中' && oldNode.status !== '进行中' && freshNode.is_inspection_needed === 1) {
      db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
        VALUES (?,?,?,?,?,?,date('now','+3 days'))`).run(
        freshNode.project_id, `巡检: ${freshNode.name}`, '巡检', 'normal', 'auto', freshNode.id
      );
    }
    // 节点变为"已完成" → 生成验收待办
    if (status === '已完成' && oldNode.status !== '已完成' && freshNode.is_acceptance_needed === 1) {
      db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
        VALUES (?,?,?,?,?,?,date('now'))`).run(
        freshNode.project_id, `验收: ${freshNode.name}`, '验收', 'high', 'auto', freshNode.id
      );
    }
    // 节点变为"进行中"且预计完工日在3天内 → 生成提醒待办
    if (status === '进行中' && oldNode.status !== '进行中' && freshNode.end_on) {
      const daysLeft = Math.ceil((new Date(freshNode.end_on) - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft >= 0 && daysLeft <= 3) {
        db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, due_date)
          VALUES (?,?,?,?,?,?,?)`).run(
          freshNode.project_id, `即将到期: ${freshNode.name} (剩${daysLeft}天)`, '提醒', 'high', 'auto', freshNode.id, freshNode.end_on
        );
      }
    }
  })();
  // 完工/验收 → 同步客户 service_status
  const syncProj = db.prepare("SELECT customer_id, status FROM projects WHERE id = ?").get(oldNode.project_id);
  if (syncProj?.customer_id) {
    if (syncProj.status === "已完工") {
      let svcStatus = "售后";
      const ticket = db.prepare("SELECT status FROM service_tickets WHERE customer_id = ? AND status NOT IN ('已完成','已关闭') ORDER BY created_at DESC LIMIT 1").get(syncProj.customer_id);
      if (ticket) svcStatus = "售后-" + ticket.status;
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?").run(svcStatus, syncProj.customer_id);
    } else if (syncProj.status === "已验收") {
      db.prepare("UPDATE customers SET service_status = ?, updated_at = bjnow() WHERE id = ?").run("售后-已验收", syncProj.customer_id);
    }
  }
  res.json({ code: 200, message: '状态更新成功' });
});

// DELETE /api/project-nodes/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM project_nodes WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;