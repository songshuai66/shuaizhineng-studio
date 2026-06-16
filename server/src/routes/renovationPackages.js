const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  const db = req.db;
  try {
    const { page = 1, pageSize = 20, keyword = '', status = '' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    let where = 'WHERE 1=1';
    const params = [];
    if (keyword) { where += ' AND name LIKE ?'; params.push(`%${keyword}%`); }
    if (status !== '') { where += ' AND status = ?'; params.push(parseInt(status)); }

    const total = db.prepare(`SELECT COUNT(*) as count FROM renovation_packages ${where}`).get(...params).count;
    const list = db.prepare(`SELECT * FROM renovation_packages ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(pageSize), offset);

    const summary = {
      total: db.prepare('SELECT COUNT(*) as count FROM renovation_packages').get().count,
      active: db.prepare('SELECT COUNT(*) as count FROM renovation_packages WHERE status = 1').get().count,
      inactive: db.prepare('SELECT COUNT(*) as count FROM renovation_packages WHERE status = 0').get().count,
    };

    res.json({ code: 200, data: { list, total, summary, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.get('/:id', (req, res) => {
  const db = req.db;
  try {
    const pkg = db.prepare('SELECT * FROM renovation_packages WHERE id = ?').get(req.params.id);
    if (!pkg) return res.status(404).json({ code: 404, message: '套餐不存在' });
    const upgrades = db.prepare('SELECT * FROM renovation_package_upgrades WHERE package_id = ?').all(req.params.id);
    const templateItems = JSON.parse(pkg.template_items || '[]');
    const costSummary = templateItems.reduce((sum, item) => sum + (item.cost_price || 0), 0);
    res.json({ code: 200, data: { ...pkg, template_items: templateItems, upgrades, cost_summary: costSummary } });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { name, price_per_sqm, min_area, style, duration_days, material_specs, auxiliary_materials, craft_description, excludes, status, template_items, upgrades } = req.body;
    const result = db.prepare(`INSERT INTO renovation_packages (name, price_per_sqm, min_area, style, duration_days, material_specs, auxiliary_materials, craft_description, excludes, template_items, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(name, price_per_sqm || 0, min_area || 0, style || '', duration_days || null, JSON.stringify(material_specs || []), JSON.stringify(auxiliary_materials || []), craft_description || '', excludes || '', JSON.stringify(template_items || []), status ?? 1);
    const pkgId = result.lastInsertRowid;

    if (upgrades && Array.isArray(upgrades)) {
      const insertUp = db.prepare('INSERT INTO renovation_package_upgrades (package_id, item_name, target_category, description, material_surcharge, labor_surcharge) VALUES (?, ?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => { for (const row of rows) insertUp.run(pkgId, row.item_name, row.target_category || '', row.description || '', row.material_surcharge || 0, row.labor_surcharge || 0); });
      insertMany(upgrades);
    }

    res.json({ code: 200, data: { id: pkgId }, message: '创建成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const existing = db.prepare('SELECT * FROM renovation_packages WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '套餐不存在' });

    const { name, price_per_sqm, min_area, style, duration_days, material_specs, auxiliary_materials, craft_description, excludes, status, template_items, upgrades } = req.body;
    db.prepare(`UPDATE renovation_packages SET name=?, price_per_sqm=?, min_area=?, style=?, duration_days=?, material_specs=?, auxiliary_materials=?, craft_description=?, excludes=?, template_items=?, status=?, updated_at=datetime('now','localtime') WHERE id=?`)
      .run(name ?? existing.name, price_per_sqm ?? existing.price_per_sqm, min_area ?? existing.min_area, style ?? existing.style, duration_days ?? existing.duration_days, JSON.stringify(material_specs ?? JSON.parse(existing.material_specs || '[]')), JSON.stringify(auxiliary_materials ?? JSON.parse(existing.auxiliary_materials || '[]')), craft_description ?? existing.craft_description, excludes ?? existing.excludes, JSON.stringify(template_items ?? JSON.parse(existing.template_items || '[]')), status ?? existing.status, req.params.id);

    if (upgrades && Array.isArray(upgrades)) {
      db.prepare('DELETE FROM renovation_package_upgrades WHERE package_id = ?').run(req.params.id);
      const insertUp = db.prepare('INSERT INTO renovation_package_upgrades (package_id, item_name, target_category, description, material_surcharge, labor_surcharge) VALUES (?, ?, ?, ?, ?, ?)');
      const insertMany = db.transaction(rows => { for (const row of rows) insertUp.run(req.params.id, row.item_name, row.target_category || '', row.description || '', row.material_surcharge || 0, row.labor_surcharge || 0); });
      insertMany(upgrades);
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    db.prepare('DELETE FROM renovation_package_upgrades WHERE package_id = ?').run(req.params.id);
    db.prepare('DELETE FROM renovation_packages WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (err) { res.status(500).json({ code: 500, message: err.message }); }
});

module.exports = router;
