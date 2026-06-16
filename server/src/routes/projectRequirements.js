const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  try {
    const db = req.db;
    const { project_id } = req.query;
    if (!project_id) return res.status(400).json({ code: 400, message: '缺少 project_id' });
    const list = db.prepare('SELECT * FROM project_requirements WHERE project_id = ? ORDER BY created_at DESC').all(parseInt(project_id));
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { project_id, content, raised_by } = req.body;
    if (!project_id || !content) return res.status(400).json({ code: 400, message: '项目ID和内容不能为空' });
    const currentUser = req.user || {};
    const result = db.prepare('INSERT INTO project_requirements (project_id, content, raised_by, created_by) VALUES (?,?,?,?)').run(project_id, content, raised_by || '业主', currentUser.id || null);
    res.json({ code: 200, message: '添加成功', data: { id: result.lastInsertRowid } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.put('/:id', (req, res) => {
  try {
    const db = req.db;
    const { status } = req.body;
    if (!status) return res.status(400).json({ code: 400, message: '状态不能为空' });
    db.prepare("UPDATE project_requirements SET status = ?, updated_at = datetime('now','localtime') WHERE id = ?").run(status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    db.prepare('DELETE FROM project_requirements WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

module.exports = router;
