const express = require('express');
const router = express.Router();

// 获取签字列表
router.get('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, status } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (project_id) { where += ' AND cs.project_id = ?'; params.push(project_id); }
    if (status) { where += ' AND cs.status = ?'; params.push(status); }
    const list = db.prepare(
      `SELECT cs.*, p.name as project_name, pn.name as node_name
       FROM customer_signatures cs
       LEFT JOIN projects p ON cs.project_id = p.id
       LEFT JOIN project_nodes pn ON cs.node_id = pn.id
       ${where} ORDER BY cs.created_at DESC`
    ).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 新增签字记录
router.post('/', (req, res) => {
  try {
 const db = req.db;
  const { project_id, node_id, sign_image, sign_type } = req.body;
    const r = db.prepare(
      `INSERT INTO customer_signatures (project_id, node_id, sign_image, sign_type, status, signed_at)
       VALUES (?, ?, ?, ?, '已签字', bjnow())`
    ).run(project_id, node_id, sign_image || '', sign_type || '客户签字');
    res.json({ code: 200, data: { id: r.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// 更新签字
router.put('/:id', (req, res) => {
  try {
 const db = req.db;
  const { sign_image, sign_type, status } = req.body;
    db.prepare(
      `UPDATE customer_signatures SET sign_image=COALESCE(?,sign_image), sign_type=COALESCE(?,sign_type), status=COALESCE(?,status), signed_at=bjnow() WHERE id=?`
    ).run(sign_image || null, sign_type || null, status || null, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
