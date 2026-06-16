const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  const { category } = req.query;
  let sql = 'SELECT * FROM export_images';
  const params = [];
  if (category) { sql += ' WHERE category = ?'; params.push(category); }
  sql += ' ORDER BY sort_order DESC, id DESC';
  try {
    const list = db.prepare(sql).all(...params);
    res.json({ code: 200, data: { list, total: list.length } });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.post('/', (req, res) => {
  const db = req.db;
  const { name, url, category, width, height } = req.body;
  try {
    const result = db.prepare('INSERT INTO export_images (name, url, category, width, height) VALUES (?,?,?,?,?)')
      .run(name, url, category || '其他', width || 0, height || 0);
    res.json({ code: 200, message: '已入库', data: { id: result.lastInsertRowid } });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

// Bulk reorder: body { ids: [id1, id2, ...] }
router.put('/reorder', (req, res) => {
  const db = req.db;
  const { ids } = req.body;
  try {
    const stmt = db.prepare('UPDATE export_images SET sort_order=? WHERE id=?');
    ids.forEach((id, idx) => stmt.run(ids.length - idx, id));
    res.json({ code: 200, message: '排序已更新' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, category, sort_order } = req.body;
  try {
    db.prepare('UPDATE export_images SET name=COALESCE(?,name), category=COALESCE(?,category), sort_order=COALESCE(?,sort_order) WHERE id=?')
      .run(name, category, sort_order, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM export_images WHERE id=?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) { res.status(500).json({ code: 500, message: e.message }); }
});

module.exports = router;
