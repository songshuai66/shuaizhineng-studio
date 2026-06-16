const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { project_id, category, status, assigned_to, due_before } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND project_id = ?'; params.push(parseInt(project_id)); }
    if (category) { where += ' AND category = ?'; params.push(category); }
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (assigned_to) { where += ' AND assigned_to = ?'; params.push(parseInt(assigned_to)); }
    if (due_before === 'today') { where += " AND due_date <= date('now','localtime')"; }
    if (due_before === 'week') { where += " AND due_date <= date('now','localtime','+7 days')"; }

    const list = db.prepare(`SELECT t.*, p.name as project_name FROM project_todos t LEFT JOIN projects p ON t.project_id = p.id ${where} ORDER BY CASE WHEN t.priority = 'high' THEN 0 WHEN t.priority = 'normal' THEN 1 ELSE 2 END, t.due_date ASC, t.created_at DESC`).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { project_id, title, category, priority, node_id, assigned_to, due_date, remark } = req.body;
    if (!project_id || !title) return res.status(400).json({ code: 400, message: '项目和标题不能为空' });
    const currentUser = req.user || {};
    const result = db.prepare(`INSERT INTO project_todos (project_id, title, category, priority, source, node_id, assigned_to, due_date, remark, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
      project_id, title, category || '施工', priority || 'normal', 'manual', node_id || null, assigned_to || null, due_date || null, remark || null, currentUser.id || null
    );
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const db = req.db;
    const { status, assigned_to, priority } = req.body;
    const existing = db.prepare('SELECT id FROM project_todos WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '待办不存在' });

    const sets = [], params = [];
    if (status) { sets.push('status = ?'); params.push(status); }
    if (assigned_to !== undefined) { sets.push('assigned_to = ?'); params.push(assigned_to); }
    if (priority) { sets.push('priority = ?'); params.push(priority); }
    if (sets.length === 0) return res.status(400).json({ code: 400, message: '无更新内容' });
    sets.push("updated_at = datetime('now','localtime')");
    params.push(req.params.id);

    db.prepare(`UPDATE project_todos SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    res.json({ code: 200, message: '更新成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    db.prepare('DELETE FROM project_todos WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
