const express = require('express');
const router = express.Router();

// ── 规格解析（批量导入用）──────────────────────────────────────────

// "颜色:白色、灰色;按键:1键、2键" → { '颜色': ['白色','灰色'], '按键': ['1键','2键'] }
function parseSpecCell(cell) {
  if (!cell || typeof cell !== 'string' || !cell.trim()) return {};
  const result = {};
  const pairs = cell.split(/[;；]/);
  for (const pair of pairs) {
    const idx = pair.search(/[:：]/);
    if (idx === -1) continue;
    const type = pair.slice(0, idx).trim();
    const valuesStr = pair.slice(idx + 1);
    if (!type || !valuesStr) continue;
    const values = valuesStr.split(/[、,，/]/).map(v => v.trim()).filter(Boolean);
    if (values.length === 0) continue;
    result[type] = values;
  }
  return result;
}

function cartesianProduct(specMap) {
  const keys = Object.keys(specMap);
  if (keys.length === 0) return [];
  const valuesArrays = keys.map(k => specMap[k]);
  const result = [];
  (function recurse(idx, current) {
    if (idx === keys.length) {
      result.push({ ...current });
      return;
    }
    for (const val of valuesArrays[idx]) {
      current[keys[idx]] = val;
      recurse(idx + 1, current);
    }
  })(0, {});
  return result;
}

// ── 批量变体创建 ────────────────────────────────────────────────────

// POST /api/products/batch-variants — 按规格组合批量创建变体
router.post('/batch-variants', (req, res) => {
  const db = req.db;
  const { parent_id, combinations } = req.body;

  if (!parent_id || !combinations || !Array.isArray(combinations) || combinations.length === 0) {
    return res.status(400).json({ code: 400, message: 'parent_id 和 combinations 数组不能为空' });
  }

  const parent = db.prepare('SELECT * FROM products WHERE id = ?').get(parent_id);
  if (!parent) {
    return res.status(404).json({ code: 404, message: '父产品不存在' });
  }

  const results = [];
  const insertStmt = db.prepare(`
    INSERT INTO products (
      name, category_id, brand_id, model, unit, retail_price, cost_price, sale_price,
      description, image_path, params, status, barcode, external_code, cad_icon, icon_path,
      show_on_blueprint, install_price, extra_fee_stats, allow_discount, is_common,
      sn_enabled, batch_enabled, base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
      market_price, min_sale_price, debug_price, measure_unit,
      parent_id, variant_attrs
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertAll = db.transaction(() => {
    for (const combo of combinations) {
      const attrs = typeof combo.variant_attrs === 'string' ? combo.variant_attrs : JSON.stringify(combo.variant_attrs || {});
      const variantName = combo.name || parent.name;
      const info = insertStmt.run(
        variantName,
        combo.category_id || parent.category_id,
        combo.brand_id || parent.brand_id,
        combo.model || parent.model,
        combo.unit || parent.unit || '个',
        combo.retail_price ?? parent.retail_price ?? 0,
        combo.cost_price ?? parent.cost_price ?? 0,
        combo.sale_price ?? parent.sale_price ?? 0,
        combo.description || parent.description,
        combo.image_path || parent.image_path,
        combo.params || parent.params,
        combo.status ?? parent.status ?? 1,
        combo.barcode || parent.barcode,
        combo.external_code || parent.external_code,
        combo.cad_icon || parent.cad_icon,
        combo.icon_path || parent.icon_path,
        combo.show_on_blueprint ?? parent.show_on_blueprint ?? 1,
        combo.install_price ?? parent.install_price ?? 0,
        combo.extra_fee_stats ?? parent.extra_fee_stats ?? 1,
        combo.allow_discount ?? parent.allow_discount ?? 1,
        combo.is_common ?? parent.is_common ?? 0,
        combo.sn_enabled ?? parent.sn_enabled ?? 0,
        combo.batch_enabled ?? parent.batch_enabled ?? 0,
        combo.base_params || parent.base_params,
        combo.blueprint_plan || parent.blueprint_plan,
        combo.wiring_plan || parent.wiring_plan,
        combo.specs || parent.specs,
        combo.packaging || parent.packaging,
        combo.warranty || parent.warranty,
        combo.source || parent.source,
        combo.market_price ?? parent.market_price ?? 0,
        combo.min_sale_price ?? parent.min_sale_price ?? null,
        combo.debug_price ?? parent.debug_price ?? 0,
        combo.measure_unit || parent.measure_unit,
        parent_id,
        attrs,
      );
      results.push({ id: Number(info.lastInsertRowid), variant_attrs: combo.variant_attrs });
    }
  });

  insertAll();
  res.json({ code: 200, message: `成功创建 ${results.length} 个变体`, data: { count: results.length, results } });
});

// POST /api/products/batch-import — 智能批量导入（规格识别 + 自动SKU展开）
router.post('/batch-import', (req, res) => {
  const db = req.db;
  const { products } = req.body;

  if (!products || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ code: 400, message: 'products 不能为空' });
  }

  const rows = products.map(p => {
    const specMap = parseSpecCell(p.spec);
    const keys = Object.keys(specMap);
    let variants = [];
    if (keys.length > 0) {
      const isFuzzy = Object.values(specMap).some(v => v.length > 1);
      if (isFuzzy) {
        variants = cartesianProduct(specMap);
      } else {
        const attrs = {};
        keys.forEach(k => { attrs[k] = specMap[k][0]; });
        variants = [attrs];
      }
    }
    return { ...p, variants };
  });

  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.name)) groups.set(row.name, []);
    groups.get(row.name).push(row);
  }

  const results = [];
  const insertStmt = db.prepare(`
    INSERT INTO products (
      name, category_id, brand_id, model, unit, retail_price, cost_price, sale_price,
      description, image_path, params, status, barcode, external_code, cad_icon, icon_path,
      show_on_blueprint, install_price, extra_fee_stats, allow_discount, is_common,
      sn_enabled, batch_enabled, base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
      market_price, min_sale_price, debug_price, measure_unit,
      parent_id, variant_attrs
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const doImport = db.transaction(() => {
    for (const [groupName, groupRows] of groups) {
      const first = groupRows[0];
      const totalVariants = groupRows.reduce((sum, r) => sum + r.variants.length, 0);

      if (totalVariants > 0) {
        const parentInfo = insertStmt.run(
          groupName, first.category_id || null, first.brand_id || null,
          first.model || null, first.unit || '个',
          first.retail_price || 0, first.cost_price || 0, first.sale_price || 0,
          first.description || null, first.image_path || null, first.params || null,
          first.status ?? 1, first.barcode || null, first.external_code || null,
          first.cad_icon || null, first.icon_path || null,
          first.show_on_blueprint ?? 1, first.install_price ?? 0, first.extra_fee_stats ?? 1,
          first.allow_discount ?? 1, first.is_common ?? 0, first.sn_enabled ?? 0, first.batch_enabled ?? 0,
          first.base_params || null, first.blueprint_plan || null, first.wiring_plan || null,
          first.specs || null, first.packaging || null, first.warranty || null, first.source || null,
          first.market_price ?? 0, first.debug_price ?? 0, first.measure_unit || null,
          null, null
        );
        const parentId = Number(parentInfo.lastInsertRowid);
        results.push({ name: groupName, type: 'parent', id: parentId });

        for (const row of groupRows) {
          for (const attrs of row.variants) {
            const attrsJson = JSON.stringify(attrs);
            const info = insertStmt.run(
              groupName,
              row.category_id || first.category_id || null,
              row.brand_id || first.brand_id || null,
              row.model || first.model || null,
              row.unit || first.unit || '个',
              row.retail_price ?? first.retail_price ?? 0,
              row.cost_price ?? first.cost_price ?? 0,
              row.sale_price ?? first.sale_price ?? 0,
              row.description || first.description || null,
              row.image_path || first.image_path || null,
              row.params || first.params || null,
              row.status ?? first.status ?? 1,
              row.barcode || first.barcode || null,
              row.external_code || first.external_code || null,
              row.cad_icon || first.cad_icon || null,
              row.icon_path || first.icon_path || null,
              row.show_on_blueprint ?? first.show_on_blueprint ?? 1,
              row.install_price ?? first.install_price ?? 0,
              row.extra_fee_stats ?? first.extra_fee_stats ?? 1,
              row.allow_discount ?? first.allow_discount ?? 1,
              row.is_common ?? first.is_common ?? 0,
              row.sn_enabled ?? first.sn_enabled ?? 0,
              row.batch_enabled ?? first.batch_enabled ?? 0,
              row.base_params || first.base_params || null,
              row.blueprint_plan || first.blueprint_plan || null,
              row.wiring_plan || first.wiring_plan || null,
              row.specs || first.specs || null,
              row.packaging || first.packaging || null,
              row.warranty || first.warranty || null,
              row.source || first.source || null,
              row.market_price ?? first.market_price ?? 0,
              row.debug_price ?? first.debug_price ?? 0,
              row.measure_unit || first.measure_unit || null,
              parentId,
              attrsJson
            );
            results.push({ name: groupName, type: 'sku', parentId, id: Number(info.lastInsertRowid) });
          }
        }
      } else {
        const info = insertStmt.run(
          groupName, first.category_id || null, first.brand_id || null,
          first.model || null, first.unit || '个',
          first.retail_price || 0, first.cost_price || 0, first.sale_price || 0,
          first.description || null, first.image_path || null, first.params || null,
          first.status ?? 1, first.barcode || null, first.external_code || null,
          first.cad_icon || null, first.icon_path || null,
          first.show_on_blueprint ?? 1, first.install_price ?? 0, first.extra_fee_stats ?? 1,
          first.allow_discount ?? 1, first.is_common ?? 0, first.sn_enabled ?? 0, first.batch_enabled ?? 0,
          first.base_params || null, first.blueprint_plan || null, first.wiring_plan || null,
          first.specs || null, first.packaging || null, first.warranty || null, first.source || null,
          first.market_price ?? 0, first.debug_price ?? 0, first.measure_unit || null,
          null, null
        );
        results.push({ name: groupName, type: 'product', id: Number(info.lastInsertRowid) });
      }
    }
  });

  try {
    doImport();
    const parents = results.filter(r => r.type === 'parent').length;
    const skus = results.filter(r => r.type === 'sku').length;
    const singles = results.filter(r => r.type === 'product').length;
    res.json({
      code: 200,
      message: `导入完成：${parents} 个父产品 + ${skus} 个SKU + ${singles} 个独立产品`,
      data: { count: results.length, results },
    });
  } catch (err) {
    console.error('批量导入失败:', err);
    res.status(500).json({ code: 500, message: '批量导入失败：' + err.message });
  }
});

// POST /api/products/batch — 批量操作（删除/状态/重分配/清图等）
router.post('/batch', (req, res) => {
  const db = req.db;
  const { ids, action, params } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ code: 400, message: 'ids 不能为空' });
  }

  const placeholders = ids.map(() => '?').join(',');

  if (action === 'delete') {
    db.prepare(`UPDATE products SET status = 2, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(...ids);
    return res.json({ code: 200, message: `已将 ${ids.length} 个产品移至已删除` });
  }

  if (action === 'updateStatus' && params?.status !== undefined) {
    db.prepare(`UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(params.status, ...ids);
    return res.json({ code: 200, message: `成功更新 ${ids.length} 个产品状态` });
  }

  if (action === 'reassignParent' && params?.parent_id !== undefined) {
    db.prepare(`UPDATE products SET parent_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(params.parent_id, ...ids);
    return res.json({ code: 200, message: `成功重新分配 ${ids.length} 个产品` });
  }

  if (action === 'confirmImages') {
    db.prepare(`UPDATE products SET image_source = 'uploaded', updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(...ids);
    return res.json({ code: 200, message: `成功确认 ${ids.length} 个产品图片` });
  }

  if (action === 'clearImages') {
    db.prepare(`UPDATE products SET image_path = '', image_source = NULL, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`).run(...ids);
    return res.json({ code: 200, message: `成功清除 ${ids.length} 个产品图片` });
  }

  if (action === 'assignCategory' && params?.category_id) {
    const insertCL = db.prepare('INSERT OR IGNORE INTO product_category_links (product_id, category_id) VALUES (?, ?)');
    const updateCat = db.prepare('UPDATE products SET category_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND category_id IS NULL');
    const doAssign = db.transaction(() => {
      for (const pid of ids) {
        insertCL.run(pid, params.category_id);
        updateCat.run(params.category_id, pid);
      }
    });
    doAssign();
    return res.json({ code: 200, message: `已将 ${ids.length} 个产品分配到分类` });
  }

  if (action === 'hardDelete') {
    db.prepare(`DELETE FROM products WHERE id IN (${placeholders})`).run(...ids);
    return res.json({ code: 200, message: `成功物理删除 ${ids.length} 个产品` });
  }

  res.status(400).json({ code: 400, message: '不支持的操作' });
});

// POST /api/products/check-duplicates — 检测重名产品
router.post('/check-duplicates', (req, res) => {
  const db = req.db;
  const { names } = req.body;
  if (!names || !Array.isArray(names) || names.length === 0) {
    return res.status(400).json({ code: 400, message: 'names 不能为空' });
  }
  const placeholders = names.map(() => '?').join(',');
  const rows = db.prepare(`SELECT id, name, category_id, brand_id, model FROM products WHERE name IN (${placeholders}) AND status != 2`).all(...names);
  const grouped = {};
  for (const r of rows) {
    if (!grouped[r.name]) grouped[r.name] = [];
    grouped[r.name].push(r);
  }
  res.json({ code: 200, data: { duplicates: grouped } });
});

module.exports = router;
