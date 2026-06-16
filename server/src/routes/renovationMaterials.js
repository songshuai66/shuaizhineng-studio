const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 50, keyword = '', category = '', is_main_material = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND (name LIKE ? OR brand LIKE ? OR model LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`); }
    if (category) { where += ' AND category = ?'; params.push(category); }
    if (is_main_material !== '') { where += ' AND is_main_material = ?'; params.push(parseInt(is_main_material)); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM renovation_materials ${where}`).get(...params).count;
    const list = db.prepare(`SELECT * FROM renovation_materials ${where} ORDER BY category, brand, name LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

    const summary = {
      total: db.prepare('SELECT COUNT(*) as count FROM renovation_materials').get().count,
      mainMaterials: db.prepare('SELECT COUNT(*) as count FROM renovation_materials WHERE is_main_material = 1').get().count,
      auxiliaryMaterials: db.prepare('SELECT COUNT(*) as count FROM renovation_materials WHERE is_main_material = 0').get().count,
    };

    const categories = db.prepare(`SELECT DISTINCT category FROM renovation_materials WHERE category IS NOT NULL AND category != ''`).all().map(r => r.category);

    res.json({ code: 200, data: { list, total, summary, categories, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, category, brand, model, spec, unit, unit_price, is_main_material, status } = req.body;
    const result = db.prepare(`INSERT INTO renovation_materials (name, category, brand, model, spec, unit, unit_price, is_main_material, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(name, category || '', brand || '', model || '', spec || '', unit || '㎡', unit_price || 0, is_main_material ?? 1, status ?? 1);
    res.json({ code: 200, data: { id: result.lastInsertRowid }, message: '创建成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const existing = db.prepare('SELECT * FROM renovation_materials WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '材料不存在' });
    const { name, category, brand, model, spec, unit, unit_price, is_main_material, status } = req.body;
    db.prepare(`UPDATE renovation_materials SET name=?, category=?, brand=?, model=?, spec=?, unit=?, unit_price=?, is_main_material=?, status=?, updated_at=datetime('now','localtime') WHERE id=?`)
      .run(name ?? existing.name, category ?? existing.category, brand ?? existing.brand, model ?? existing.model, spec ?? existing.spec, unit ?? existing.unit, unit_price ?? existing.unit_price, is_main_material ?? existing.is_main_material, status ?? existing.status, req.params.id);
    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM renovation_materials WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
