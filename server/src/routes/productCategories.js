const express = require('express');
const router = express.Router();

// GET /api/product-categories
router.get('/', (req, res) => {
  const db = req.db;
  const list = db.prepare('SELECT * FROM product_categories WHERE status = 1 ORDER BY sort_order ASC, created_at DESC').all();
  res.json({ code: 200, data: { list } });
});

// POST /api/product-categories
router.post('/', (req, res) => {
  const db = req.db;
  const { name, parent_id, sort_order, icon } = req.body;
  if (!name) return res.status(400).json({ code: 400, message: '分类名称不能为空' });
  const result = db.prepare('INSERT INTO product_categories (name, parent_id, sort_order, icon) VALUES (?, ?, ?, ?)').run(name, parent_id || 0, sort_order || 0, icon);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/product-categories/sort（必须在 /:id 前注册）
router.put('/sort', (req, res) => {
  const db = req.db;
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ code: 400, message: '排序数据无效' });
  }
  const stmt = db.prepare('UPDATE product_categories SET sort_order = ? WHERE id = ?');
  const batch = db.transaction((list) => {
    for (const item of list) stmt.run(item.sort_order, item.id);
  });
  batch(items);
  res.json({ code: 200, message: '排序更新成功' });
});

// PUT /api/product-categories/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const existing = db.prepare('SELECT * FROM product_categories WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '分类不存在' });
  const name = req.body.name !== undefined ? req.body.name : existing.name;
  const parent_id = req.body.parent_id !== undefined ? req.body.parent_id : existing.parent_id;
  const sort_order = req.body.sort_order !== undefined ? req.body.sort_order : existing.sort_order;
  const icon = req.body.icon !== undefined ? req.body.icon : existing.icon;
  const status = req.body.status !== undefined ? req.body.status : existing.status;
  db.prepare('UPDATE product_categories SET name=?, parent_id=?, sort_order=?, icon=?, status=? WHERE id=?').run(name, parent_id, sort_order, icon, status, req.params.id);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/product-categories/:id
router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    const catId = parseInt(req.params.id);
    const category = db.prepare('SELECT * FROM product_categories WHERE id = ?').get(catId);
    if (!category) return res.status(404).json({ code: 404, message: '分类不存在' });

    const parentId = category.parent_id || 0;

    // 探测 products 表的分类列名（兼容旧 schema 的 category 和新 schema 的 category_id）
    const cols = db.prepare("PRAGMA table_info(products)").all().map(c => c.name);
    const catCol = cols.includes('category_id') ? 'category_id' : 'category';

    const reassign = db.transaction(() => {
      // 产品移至上级分类
      db.prepare(`UPDATE products SET ${catCol} = ?, updated_at = CURRENT_TIMESTAMP WHERE ${catCol} = ?`).run(parentId || null, catId);
      // 子分类上移
      db.prepare('UPDATE product_categories SET parent_id = ? WHERE parent_id = ?').run(parentId || 0, catId);
      // 清理多分类关联
      db.prepare('DELETE FROM product_category_links WHERE category_id = ?').run(catId);
      // 软删除本分类
      db.prepare('UPDATE product_categories SET status = 0 WHERE id = ?').run(catId);
    });
    reassign();

    res.json({ code: 200, message: '删除成功，关联产品和子分类已自动迁移' });
  } catch (err) {
    console.error('删除分类失败:', err.message);
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/product-categories/match — 模糊匹配类别名称（必须在 /:id 前注册）
router.post('/match', (req, res) => {
  const db = req.db;
  const { names } = req.body;
  if (!names || !Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ code: 400, message: 'names 不能为空' });
  }
  const all = db.prepare('SELECT id, name FROM product_categories WHERE status = 1').all();
  const matches = {};
  for (const input of names) {
    const scored = all.map(c => {
      let score = 0;
      const cn = c.name;
      const ci = input;
      if (cn === ci) score = 100;
      else if (cn.includes(ci) || ci.includes(cn)) score = 80;
      else {
        // Word-level overlap
        const wordsA = cn.split(/[\s\/\-—]+/).filter(w => w.length > 0);
        const wordsB = ci.split(/[\s\/\-—]+/).filter(w => w.length > 0);
        const overlap = wordsA.filter(a => wordsB.some(b => a.includes(b) || b.includes(a)));
        if (overlap.length > 0) score = 40 + overlap.length * 15;
        else {
          // Character-level overlap (Jaccard on bigrams)
          const bigramsA = new Set(); for (let i = 0; i < cn.length - 1; i++) bigramsA.add(cn.slice(i, i + 2));
          const bigramsB = new Set(); for (let i = 0; i < ci.length - 1; i++) bigramsB.add(ci.slice(i, i + 2));
          const intersection = [...bigramsA].filter(b => bigramsB.has(b)).length;
          const union = new Set([...bigramsA, ...bigramsB]).size;
          if (union > 0) score = Math.round((intersection / union) * 50);
        }
      }
      return { id: c.id, name: cn, score };
    }).filter(s => s.score >= 20).sort((a, b) => b.score - a.score).slice(0, 5);
    matches[input] = scored;
  }
  res.json({ code: 200, data: { matches } });
});

module.exports = router;
