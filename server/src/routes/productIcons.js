const express = require('express');
const router = express.Router();

// GET /api/product-icons
router.get('/', (req, res) => {
  const db = req.db;
  const { category_id, keyword, page = 1, pageSize = 20 } = req.query;
  const offset = (page - 1) * pageSize;

  let where = 'WHERE pi.status = 1';
  const params = [];
  if (category_id) {
    where += ' AND pi.category_id = ?';
    params.push(category_id);
  }
  if (keyword) {
    where += ' AND pi.name LIKE ?';
    params.push(`%${keyword}%`);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM product_icons pi ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT pi.*, pc.name as category_name
    FROM product_icons pi
    LEFT JOIN product_categories pc ON pi.category_id = pc.id
    ${where}
    ORDER BY pi.sort_order ASC, pi.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// GET /api/product-icons/match
router.get('/match', (req, res) => {
  const db = req.db;
  const { category_name, variant_attrs } = req.query;

  if (!category_name) {
    return res.json({ code: 200, data: null });
  }

  const cat = db.prepare('SELECT id FROM product_categories WHERE name = ? LIMIT 1').get(category_name);
  if (!cat) return res.json({ code: 200, data: null });

  let icon = null;

  if (category_name === '智能开关') {
    let attrs = {};
    if (variant_attrs) {
      try { attrs = typeof variant_attrs === 'string' ? JSON.parse(variant_attrs) : variant_attrs; } catch {}
    }
    const keyEntry = Object.entries(attrs).find(([k]) =>
      k.includes('按键') || k.includes('键') || k.includes('开关数') || k.includes('路数')
    );
    let keyCount = 1;
    if (keyEntry) {
      const numMatch = String(keyEntry[1]).match(/(\d+)/);
      if (numMatch) keyCount = parseInt(numMatch[1]);
    }
    const keyMap = { 1: '一开', 2: '二开', 3: '三开', 4: '四开' };
    const suffix = keyMap[keyCount] || '一开';
    icon = db.prepare(
      'SELECT pi.*, pc.name as category_name FROM product_icons pi LEFT JOIN product_categories pc ON pi.category_id = pc.id WHERE pi.category_id = ? AND pi.name LIKE ? AND pi.status = 1 LIMIT 1'
    ).get(cat.id, `%${suffix}`);
  } else {
    icon = db.prepare(
      'SELECT pi.*, pc.name as category_name FROM product_icons pi LEFT JOIN product_categories pc ON pi.category_id = pc.id WHERE pi.category_id = ? AND pi.status = 1 ORDER BY pi.sort_order ASC LIMIT 1'
    ).get(cat.id);
  }

  res.json({ code: 200, data: icon || null });
});

// GET /api/product-icons/:id
router.get('/:id', (req, res) => {
  const db = req.db;
  const item = db.prepare(`
    SELECT pi.*, pc.name as category_name
    FROM product_icons pi
    LEFT JOIN product_categories pc ON pi.category_id = pc.id
    WHERE pi.id = ?
  `).get(req.params.id);
  if (!item) return res.status(404).json({ code: 404, message: '图标不存在' });
  res.json({ code: 200, data: item });
});

// POST /api/product-icons
router.post('/', (req, res) => {
  const db = req.db;
  const { name, icon_url, category_id, size, description, sort_order } = req.body;
  if (!name || !icon_url) return res.status(400).json({ code: 400, message: '名称和图标地址不能为空' });
  if (!category_id) return res.status(400).json({ code: 400, message: '请选择所属分类' });

  const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 as next FROM product_icons WHERE status = 1').get();
  const result = db.prepare(`
    INSERT INTO product_icons (name, icon_url, category_id, size, description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, icon_url, category_id, size || '56x56', description || null, sort_order ?? (maxSort?.next ?? 0));

  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// POST /api/product-icons/reorder
router.post('/reorder', (req, res) => {
  const db = req.db;
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ code: 400, message: '请提供排序数据' });
  const stmt = db.prepare('UPDATE product_icons SET sort_order = ? WHERE id = ?');
  const reorder = db.transaction(() => {
    ids.forEach((id, i) => stmt.run(i, id));
  });
  reorder();
  res.json({ code: 200, message: '排序更新成功' });
});

// PUT /api/product-icons/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const { name, icon_url, category_id, size, description, sort_order, status } = req.body;
  if (category_id === undefined && !name && !icon_url) {
    // Allow update even without category_id for backward compat
  }
  db.prepare(`
    UPDATE product_icons SET name=?, icon_url=?, category_id=?, size=?, description=?, sort_order=?, status=?
    WHERE id=?
  `).run(name, icon_url, category_id ?? null, size, description, sort_order || 0, status ?? 1, req.params.id);

  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/product-icons/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  db.prepare('UPDATE product_icons SET status = 0 WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
