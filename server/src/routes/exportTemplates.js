const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const { group_mode } = req.query;
  let sql = 'SELECT * FROM export_templates';
  const params = [];
  if (group_mode) { sql += ' WHERE group_mode = ?'; params.push(group_mode); }
  sql += ' ORDER BY is_default DESC, sort_order DESC, updated_at DESC';
  try {
    const list = db.prepare(sql).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const row = db.prepare('SELECT * FROM export_templates WHERE id=?').get(req.params.id);
    if (!row) return res.status(404).json({ code: 404, message: '模板不存在' });
    res.json({ code: 200, data: row });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.post('/', (req, res) => {
  const db = req.db;
  const { name, description, group_mode, config } = req.body;
  try {
    const result = db.prepare('INSERT INTO export_templates (name, description, group_mode, config) VALUES (?,?,?,?)')
      .run(name, description || '', group_mode || 'room', JSON.stringify(config || {}));
    res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.put('/set-default/:id', (req, res) => {
  const db = req.db;
  try {
    const tpl = db.prepare('SELECT * FROM export_templates WHERE id=?').get(req.params.id);
    if (!tpl) return res.status(404).json({ code: 404, message: '模板不存在' });
    db.prepare('UPDATE export_templates SET is_default=0 WHERE group_mode=?').run(tpl.group_mode);
    db.prepare('UPDATE export_templates SET is_default=1 WHERE id=?').run(req.params.id);
    res.json({ code: 200, message: '已设为默认' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, description, group_mode, config, is_default } = req.body;
  try {
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name=?'); params.push(name); }
    if (description !== undefined) { updates.push('description=?'); params.push(description); }
    if (group_mode !== undefined) { updates.push('group_mode=?'); params.push(group_mode); }
    if (config !== undefined) { updates.push('config=?'); params.push(JSON.stringify(config)); }
    if (is_default !== undefined) { updates.push('is_default=?'); params.push(is_default); }
    updates.push("updated_at=datetime('now','localtime')");
    params.push(req.params.id);
    db.prepare(`UPDATE export_templates SET ${updates.join(',')} WHERE id=?`).run(...params);
    res.json({ code: 200, message: '更新成功' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM export_templates WHERE id=?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

module.exports = router;
