const express = require('express');
const router = express.Router();

// GET /api/renovation-templates — 列表（含规格子表）
router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 100, category = '', keyword = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (category) { where += ' AND category = ?'; params.push(category); }
    if (keyword) { where += ' AND name LIKE ?'; params.push(`%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM renovation_quote_templates ${where}`).get(...params).count;
    const list = db.prepare(`SELECT * FROM renovation_quote_templates ${where} ORDER BY sort_order, id LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

    const specsStmt = db.prepare('SELECT * FROM renovation_template_specs WHERE template_id = ? ORDER BY is_default DESC, id');
    const result = list.map(t => ({ ...t, specs: specsStmt.all(t.id) }));

    const categories = db.prepare(`SELECT DISTINCT category FROM renovation_quote_templates WHERE category IS NOT NULL AND category != '' ORDER BY category`).all().map(r => r.category);

    res.json({ code: 200, data: { list: result, total, categories, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { console.error('[renovationTemplates] GET / error:', err.message, err.stack); res.status(500).json({ code: 500, message: err.message }); }
});

// GET /api/renovation-templates/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const tpl = db.prepare('SELECT * FROM renovation_quote_templates WHERE id = ?').get(req.params.id);
    if (!tpl) return res.status(404).json({ code: 404, message: '模板不存在' });
    const specs = db.prepare('SELECT * FROM renovation_template_specs WHERE template_id = ? ORDER BY is_default DESC, id').all(req.params.id);
    res.json({ code: 200, data: { ...tpl, specs } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// POST /api/renovation-templates
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { category, name, unit, calc_method, sort_order, specs } = req.body;
    const result = db.prepare(`INSERT INTO renovation_quote_templates (category, name, unit, calc_method, sort_order) VALUES (?, ?, ?, ?, ?)`)
      .run(category || '', name, unit || '㎡', calc_method || 'manual', sort_order || 0);
    const tplId = result.lastInsertRowid;

    if (specs && Array.isArray(specs)) {
      const insertSpec = db.prepare('INSERT INTO renovation_template_specs (template_id, spec_name, sale_price, cost_price, is_default) VALUES (?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => {
        for (const s of rows) insertSpec.run(tplId, s.spec_name || '', s.sale_price || 0, s.cost_price || 0, s.is_default || 0);
      });
      insertMany(specs);
    }

    res.json({ code: 200, data: { id: tplId }, message: '创建成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// PUT /api/renovation-templates/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const existing = db.prepare('SELECT * FROM renovation_quote_templates WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '模板不存在' });

    const { category, name, unit, calc_method, sort_order, specs } = req.body;
    db.prepare(`UPDATE renovation_quote_templates SET category=?, name=?, unit=?, calc_method=?, sort_order=?, updated_at=datetime('now','localtime') WHERE id=?`)
      .run(category ?? existing.category, name ?? existing.name, unit ?? existing.unit, calc_method ?? existing.calc_method, sort_order ?? existing.sort_order, req.params.id);

    if (specs && Array.isArray(specs)) {
      db.prepare('DELETE FROM renovation_template_specs WHERE template_id = ?').run(req.params.id);
      const insertSpec = db.prepare('INSERT INTO renovation_template_specs (template_id, spec_name, sale_price, cost_price, is_default) VALUES (?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => {
        for (const s of rows) insertSpec.run(req.params.id, s.spec_name || '', s.sale_price || 0, s.cost_price || 0, s.is_default || 0);
      });
      insertMany(specs);
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

// DELETE /api/renovation-templates/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM renovation_template_specs WHERE template_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_quote_templates WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
