const express = require('express');
const router = express.Router();

// POST /api/products/match-images — 模糊匹配上传文件名到产品
router.post('/match-images', (req, res) => {
  const db = req.db;
  const { filenames } = req.body;

  if (!filenames || !Array.isArray(filenames) || filenames.length === 0) {
    return res.status(400).json({ code: 400, message: 'filenames 不能为空' });
  }

  const products = db.prepare('SELECT id, name, model, variant_attrs, image_path FROM products WHERE status = 1').all();

  const results = filenames.map(fn => {
    const base = fn.replace(/\.[^.]+$/, '').replace(/[ _\-—/\\、，。！：；（）【】]+/g, ' ').trim().toLowerCase();
    let best = null;
    let bestScore = 0;

    for (const p of products) {
      let score = 0;
      const pname = (p.name || '').toLowerCase();
      const pmodel = (p.model || '').toLowerCase();

      if (base === pname) score = 100;
      else if (pname.includes(base) || base.includes(pname)) score = 85;
      else if (pmodel && pmodel === base) score = 80;
      else if (pmodel && (pmodel.includes(base) || base.includes(pmodel))) score = 70;
      else {
        const baseWords = base.split(/\s+/).filter(w => w.length > 1);
        const nameWords = pname.split(/\s+/).filter(w => w.length > 1);
        if (baseWords.length >= 1 && nameWords.length >= 1) {
          const overlap = baseWords.filter(w => nameWords.some(nw => nw.includes(w) || w.includes(nw)));
          if (overlap.length > 0) score = 40 + overlap.length * 12;
        }
        if (score === 0 && base.length >= 2 && pname.length >= 2) {
          const baseSet = new Set([...base].filter(c => c !== ' '));
          const nameSet = new Set([...pname].filter(c => c !== ' '));
          const intersection = [...baseSet].filter(c => nameSet.has(c)).length;
          const union = new Set([...baseSet, ...nameSet]).size;
          const jaccard = union > 0 ? intersection / union : 0;
          if (jaccard >= 0.35) score = Math.round(jaccard * 65);
        }
      }

      if (p.variant_attrs) {
        try {
          const attrs = typeof p.variant_attrs === 'string' ? JSON.parse(p.variant_attrs) : p.variant_attrs;
          const attrValues = Object.values(attrs).map(v => String(v).toLowerCase());
          const attrMatch = attrValues.filter(v => base.includes(v));
          score += attrMatch.length * 15;
        } catch {}
      }

      if (score > bestScore) {
        bestScore = score;
        best = { id: p.id, name: p.name, model: p.model, image_path: p.image_path, variant_attrs: p.variant_attrs };
      }
    }

    return {
      filename: fn,
      match: bestScore >= 30 ? best : null,
      score: bestScore,
      confidence: bestScore >= 80 ? 'high' : bestScore >= 30 ? 'medium' : 'low',
    };
  });

  res.json({ code: 200, data: results });
});

// POST /api/products/ai-match-images — AI 智能匹配图片
router.post('/ai-match-images', async (req, res) => {
  const db = req.db;
  const { items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ code: 400, message: 'items 不能为空' });
  }

  const config = db.prepare('SELECT * FROM ai_config WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get();
  if (!config) {
    return res.status(400).json({ code: 400, message: 'AI 匹配未配置或未启用，请在 产品管理 → AI 匹配 中配置' });
  }

  const candidates = db.prepare(`
    SELECT p.id, p.name, p.model, b.name as brand_name, c.name as category_name
    FROM products p
    LEFT JOIN product_brands b ON p.brand_id = b.id
    LEFT JOIN product_categories c ON p.category_id = c.id
    WHERE p.status = 1
  `).all();

  const samples = db.prepare('SELECT image_url, product_name FROM ai_match_samples ORDER BY created_at DESC LIMIT 10').all();

  try {
    const { matchImagesWithAI } = require('../services/aiMatcher');
    const baseUrl = req.protocol + '://' + req.get('host');
    const results = await matchImagesWithAI(config, items, candidates, baseUrl, samples);
    res.json({ code: 200, data: results });
  } catch (err) {
    console.error('AI matching error:', err);
    res.status(500).json({ code: 500, message: 'AI 匹配失败：' + (err.message || '未知错误') });
  }
});

// POST /api/products/batch-image-bind — 批量保存图片绑定
router.post('/batch-image-bind', (req, res) => {
  const db = req.db;
  const { bindings } = req.body;

  if (!bindings || !Array.isArray(bindings) || bindings.length === 0) {
    return res.status(400).json({ code: 400, message: 'bindings 不能为空' });
  }

  const updateStmt = db.prepare('UPDATE products SET image_path = ?, image_source = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
  let count = 0;

  const insertSample = db.prepare('INSERT INTO ai_match_samples (image_url, product_id, product_name) VALUES (?, ?, ?)');
  const deleteOldSamples = db.prepare('DELETE FROM ai_match_samples WHERE id NOT IN (SELECT id FROM ai_match_samples ORDER BY created_at DESC LIMIT 50)');

  const doUpdate = db.transaction(() => {
    for (const b of bindings) {
      if (b.product_id && b.image_url) {
        const source = b.image_source || 'uploaded';
        updateStmt.run(b.image_url, source, b.product_id);
        const product = db.prepare('SELECT name FROM products WHERE id = ?').get(b.product_id);
        if (product) {
          insertSample.run(b.image_url, b.product_id, product.name);
        }
        count++;
      }
    }
    deleteOldSamples.run();
  });
  doUpdate();

  res.json({ code: 200, message: `成功绑定 ${count} 个产品图片`, data: { count } });
});

// PUT /api/products/:id/confirm-image — 将系统生成图片确认为客户上传
router.put('/:id/confirm-image', (req, res) => {
  const db = req.db;
  const product = db.prepare('SELECT id, image_source FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ code: 404, message: '产品不存在' });
  db.prepare("UPDATE products SET image_source = 'uploaded', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(req.params.id);
  res.json({ code: 200, message: '图片已确认' });
});

module.exports = router;
