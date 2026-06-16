const express = require('express');
const router = express.Router();

// 获取验收列表
router.get('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, status, page = 1, pageSize = 20 } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND pa.project_id = ?'; params.push(project_id); }
    if (status) { where += ' AND pa.status = ?'; params.push(status); }
    const list = db.prepare(
      `SELECT pa.*, p.name as project_name, pn.name as node_name
       FROM project_acceptances pa
       LEFT JOIN projects p ON pa.project_id = p.id
       LEFT JOIN project_nodes pn ON pa.node_id = pn.id
       ${where} ORDER BY pa.created_at DESC`
    ).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 新增验收记录
router.post('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, node_id, status, result, opinion, photos, acceptor_id } = req.body;
    const r = db.prepare(
      `INSERT INTO project_acceptances (project_id, node_id, status, result, opinion, photos, acceptor_id, accepted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
    ).run(project_id, node_id, status || '待验收', result || '', opinion || '', photos || '', acceptor_id || req.user?.id);
    res.json({ code: 200, data: { id: r.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 更新验收
router.put('/:id', (req, res) => {
  try {
 const db = req.db;
  const { status, result, opinion, photos } = req.body;
    db.prepare(
      `UPDATE project_acceptances SET status=COALESCE(?,status), result=COALESCE(?,result), opinion=COALESCE(?,opinion), photos=COALESCE(?,photos), accepted_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(status || null, result || null, opinion || null, photos || null, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;