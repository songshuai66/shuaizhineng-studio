const express = require('express');
const router = express.Router();

// GET /api/products — 产品列表
router.get('/', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 20, keyword = '', category = '', category_id = '', category_ids = '', brand = '', brand_id = '', business_line = '', status, unit = '', model = '', show_on_blueprint, source = '', product_type = '', parent_id, platform_id = '' } = req.query;
  const offset = (page - 1) * pageSize;
  const filterCategoryId = category_ids || category_id || category;
  const filterBrandId = brand_id || brand;

  let where;
  const params = [];

  if (status === 'all') {
    where = 'WHERE p.status != 2';
  } else if (status !== undefined && status !== '') {
    where = 'WHERE p.status = ?';
    params.push(status);
    if (String(status) === '2') {
      db.prepare("DELETE FROM products WHERE status = 2 AND updated_at < datetime('now', '-30 days')").run();
      where += " AND p.updated_at >= datetime('now', '-30 days')";
    }
  } else {
    where = 'WHERE p.status = 1';
  }

  if (parent_id !== undefined) {
    if (parent_id === '' || parent_id === 'null') {
      where += ' AND p.parent_id IS NULL';
    } else {
      where += ' AND (p.parent_id = ? OR p.id = ?)';
      params.push(parent_id, parent_id);
    }
  }

  if (keyword) {
    where += ' AND (p.name LIKE ? OR p.model LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (filterCategoryId) {
    const ids = String(filterCategoryId).split(',').filter(Boolean);
    if (ids.length === 1) {
      where += ' AND p.category_id = ?';
      params.push(ids[0]);
    } else {
      where += ` AND p.category_id IN (${ids.map(() => '?').join(',')})`;
      params.push(...ids);
    }
  }
  if (filterBrandId) {
    where += ' AND p.brand_id = ?';
    params.push(filterBrandId);
  }
  if (business_line) {
    where += ' AND p.business_line = ?';
    params.push(business_line);
  }
  if (unit) {
    where += ' AND p.unit = ?';
    params.push(unit);
  }
  if (model) {
    where += ' AND p.model LIKE ?';
    params.push(`%${model}%`);
  }
  if (show_on_blueprint !== undefined && show_on_blueprint !== '' && show_on_blueprint !== null) {
    where += ' AND p.show_on_blueprint = ?';
    params.push(show_on_blueprint);
  }
  if (source) {
    where += ' AND p.source LIKE ?';
    params.push(`%${source}%`);
  }
  if (product_type) {
    where += ' AND p.category_id = ?';
    params.push(product_type);
  }
  if (platform_id) {
    where += ' AND EXISTS (SELECT 1 FROM product_platforms pp WHERE pp.product_id = p.id AND pp.platform_id = ?)';
    params.push(platform_id);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM products p ${where}`).get(...params).count;
  const list = db.prepare(`
    SELECT p.*, pc.name as category_name, pb.name as brand_name,
      (SELECT GROUP_CONCAT(pc2.name, ',') FROM product_category_links pcl
       LEFT JOIN product_categories pc2 ON pcl.category_id = pc2.id
       WHERE pcl.product_id = p.id) as category_names,
      (SELECT GROUP_CONCAT(pcl.category_id) FROM product_category_links pcl
       WHERE pcl.product_id = p.id) as category_ids,
      (SELECT image_path FROM products WHERE parent_id = p.id AND image_path IS NOT NULL AND image_path != '' AND status = 1 LIMIT 1) as child_image_path,
      (SELECT COUNT(*) FROM products WHERE parent_id = p.id AND status = 1) as variant_count,
      (SELECT GROUP_CONCAT(pl.name, ',') FROM product_platforms pp
       LEFT JOIN platforms pl ON pp.platform_id = pl.id
       WHERE pp.product_id = p.id) as platform_names,
      (SELECT MIN(sq.unit_price) FROM supplier_quotations sq
       WHERE sq.product_id = p.id
          OR sq.product_id IN (SELECT id FROM products WHERE parent_id = p.id)
      ) as min_supplier_price,
      (SELECT COUNT(DISTINCT sq.supplier_id) FROM supplier_quotations sq
       WHERE sq.product_id = p.id
          OR sq.product_id IN (SELECT id FROM products WHERE parent_id = p.id)
      ) as supplier_quote_count
    FROM products p
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    LEFT JOIN product_brands pb ON p.brand_id = pb.id
    ${where}
    ORDER BY p.created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(pageSize), offset);

  res.json({ code: 200, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

// POST /api/products/scrape — 工作室版暂不支持电商抓取
router.post('/scrape', (req, res) => {
  res.status(503).json({ code: 503, message: '电商商品抓取功能暂未开放' });
});

// GET /api/products/scrape/history — 抓取历史列表
router.get('/scrape/history', (req, res) => {
  const db = req.db;
  const { page = 1, pageSize = 10 } = req.query;
  const offset = (page - 1) * pageSize;
  const total = db.prepare('SELECT COUNT(*) as count FROM scrape_history').get().count;
  const list = db.prepare(
    'SELECT * FROM scrape_history ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(Number(pageSize), offset);
  res.json({ code: 200, data: { list, total, page: Number(page), pageSize: Number(pageSize) } });
});

// DELETE /api/products/scrape/history/:id — 删除抓取历史
router.delete('/scrape/history/:id', (req, res) => {
  const db = req.db;
  db.prepare('DELETE FROM scrape_history WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

// GET /api/products/scrape/:taskId — 工作室版暂不支持
router.get('/scrape/:taskId', (req, res) => {
  res.status(503).json({ code: 503, message: '电商商品抓取功能暂未开放' });
});

// POST /api/products/scrape/login — 工作室版暂不支持
router.post('/scrape/login', (req, res) => {
  res.status(503).json({ code: 503, message: '电商商品抓取功能暂未开放' });
});

// GET /api/products/:id/quotes — 产品所有供应商报价（含子SKU）
router.get('/:id/quotes', (req, res) => {
  const db = req.db;
  try {
    const { id } = req.params;
    const list = db.prepare(`
      SELECT sq.*, s.name as supplier_name
      FROM supplier_quotations sq
      JOIN suppliers s ON sq.supplier_id = s.id
      WHERE sq.product_id = ? OR sq.product_id IN (SELECT id FROM products WHERE parent_id = ?)
      ORDER BY sq.unit_price ASC
    `).all(id, id);
    res.json({ code: 200, data: { list } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/products/:id — 产品详情（含变体）
router.get('/:id', (req, res) => {
  const db = req.db;
  const product = db.prepare(`
    SELECT p.*, pc.name as category_name, pb.name as brand_name
    FROM products p
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    LEFT JOIN product_brands pb ON p.brand_id = pb.id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!product) {
    return res.status(404).json({ code: 404, message: '产品不存在' });
  }

  product.platform_ids = db.prepare(
    'SELECT platform_id FROM product_platforms WHERE product_id = ?'
  ).all(req.params.id).map(r => r.platform_id);

  if (product.parent_id) {
    try { product.variant_attrs_parsed = JSON.parse(product.variant_attrs || '{}'); } catch(e) { product.variant_attrs_parsed = {}; }

    product.parent = db.prepare(`
      SELECT p.*, pc.name as category_name, pb.name as brand_name
      FROM products p
      LEFT JOIN product_categories pc ON p.category_id = pc.id
      LEFT JOIN product_brands pb ON p.brand_id = pb.id
      WHERE p.id = ?
    `).get(product.parent_id);

    product.siblings = db.prepare(`
      SELECT p.*, pc.name as category_name, pb.name as brand_name
      FROM products p
      LEFT JOIN product_categories pc ON p.category_id = pc.id
      LEFT JOIN product_brands pb ON p.brand_id = pb.id
      WHERE (p.parent_id = ? OR p.id = ?) AND p.status = 1
      ORDER BY p.parent_id ASC, p.id ASC
    `).all(product.parent_id, product.parent_id);
  }

  product.variants = db.prepare(`
    SELECT p.*, pc.name as category_name, pb.name as brand_name
    FROM products p
    LEFT JOIN product_categories pc ON p.category_id = pc.id
    LEFT JOIN product_brands pb ON p.brand_id = pb.id
    WHERE p.parent_id = ? AND p.status = 1
    ORDER BY p.id ASC
  `).all(product.id);

  (product.variants || []).forEach(v => {
    try { v.variant_attrs_parsed = JSON.parse(v.variant_attrs || '{}'); } catch(e) { v.variant_attrs_parsed = {}; }
  });

  res.json({ code: 200, data: product });
});

// POST /api/products — 创建产品
router.post('/', (req, res) => {
  const db = req.db;
  const {
    name, category_id, category, brand_id, brand, model, unit,
    retail_price, cost_price, sale_price, description, image_path,
    status, barcode, external_code, cad_icon, icon_path, image_source,
    official_price, communication_protocol, power_supply, installation_method,
    rated_power, standby_power, dimensions, weight, internal_barcode, spec_url,
    show_on_blueprint, install_price, extra_fee_stats,
    allow_discount, is_common, sn_enabled, batch_enabled,
    base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
    market_price, debug_price, measure_unit,
    parent_id, variant_attrs, platform_ids,
  } = req.body;
  const params = req.body.params;
  const effectiveCategoryId = category_id || category || null;
  const effectiveBrandId = brand_id || brand || null;

  if (!name) {
    return res.status(400).json({ code: 400, message: '产品名称不能为空' });
  }

  const variantAttrsJson = variant_attrs ? (typeof variant_attrs === 'string' ? variant_attrs : JSON.stringify(variant_attrs)) : null;

  const result = db.prepare(`
    INSERT INTO products (
      name, category_id, brand_id, model, unit, retail_price, cost_price, sale_price,
      description, image_path, image_source, official_price, communication_protocol, power_supply, installation_method, rated_power, standby_power, dimensions, weight, internal_barcode, spec_url, params, status, barcode, external_code, cad_icon, icon_path,
      show_on_blueprint, install_price, extra_fee_stats, allow_discount, is_common,
      sn_enabled, batch_enabled, base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
      market_price, debug_price, measure_unit,
      parent_id, variant_attrs
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name, effectiveCategoryId, effectiveBrandId, model, unit || '个',
    retail_price || 0, cost_price || 0, sale_price || 0,
    description, image_path, image_source, official_price, communication_protocol, power_supply, installation_method, rated_power, standby_power, dimensions, weight, internal_barcode, spec_url, params, status ?? 1,
    barcode, external_code, cad_icon, icon_path,
    show_on_blueprint ?? 1, install_price ?? 0, extra_fee_stats ?? 1,
    allow_discount ?? 1, is_common ?? 0, sn_enabled ?? 0, batch_enabled ?? 0,
    base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
    market_price ?? 0, debug_price ?? 0, measure_unit,
    parent_id || null, variantAttrsJson,
  );

  if (platform_ids && platform_ids.length > 0) {
    const insertPP = db.prepare('INSERT OR IGNORE INTO product_platforms (product_id, platform_id) VALUES (?, ?)');
    for (const pid of platform_ids) insertPP.run(result.lastInsertRowid, pid);
  }

  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/products/:id — 更新产品
router.put('/:id', (req, res) => {
  const db = req.db;
  const {
    name, category_id, category, brand_id, brand, model, unit,
    retail_price, cost_price, sale_price, description, image_path,
    status, barcode, external_code, cad_icon, icon_path, image_source,
    official_price, communication_protocol, power_supply, installation_method,
    rated_power, standby_power, dimensions, weight, internal_barcode, spec_url,
    show_on_blueprint, install_price, extra_fee_stats,
    allow_discount, is_common, sn_enabled, batch_enabled,
    base_params, blueprint_plan, wiring_plan, specs, packaging, warranty, source,
    market_price, debug_price, measure_unit, parent_id, platform_ids, min_sale_price,
  } = req.body;
  const params = req.body.params;
  const effectiveCategoryId = category_id || category || null;
  const effectiveBrandId = brand_id || brand || null;

  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '产品不存在' });

  db.prepare(`
    UPDATE products SET
      name=?, category_id=?, brand_id=?, model=?, unit=?, retail_price=?, cost_price=?, sale_price=?,
      description=?, image_path=?, image_source=?, official_price=?, communication_protocol=?, power_supply=?, installation_method=?, rated_power=?, standby_power=?, dimensions=?, weight=?, internal_barcode=?, spec_url=?, params=?, status=?,
      barcode=?, external_code=?, cad_icon=?, icon_path=?,
      show_on_blueprint=?, install_price=?, extra_fee_stats=?, allow_discount=?, is_common=?,
      sn_enabled=?, batch_enabled=?, base_params=?, blueprint_plan=?, wiring_plan=?, specs=?, packaging=?, warranty=?, source=?,
      market_price=?, debug_price=?, measure_unit=?, parent_id=?, min_sale_price=?,
      updated_at=CURRENT_TIMESTAMP
    WHERE id=?
  `).run(
    name ?? existing.name,
    effectiveCategoryId ?? existing.category_id,
    effectiveBrandId ?? existing.brand_id,
    model ?? existing.model,
    unit ?? existing.unit,
    retail_price ?? existing.retail_price,
    cost_price ?? existing.cost_price,
    sale_price ?? existing.sale_price,
    description ?? existing.description,
    image_path !== undefined ? image_path : existing.image_path,
    image_source ?? existing.image_source,
    official_price ?? existing.official_price,
    communication_protocol ?? existing.communication_protocol,
    power_supply ?? existing.power_supply,
    installation_method ?? existing.installation_method,
    rated_power ?? existing.rated_power,
    standby_power ?? existing.standby_power,
    dimensions ?? existing.dimensions,
    weight ?? existing.weight,
    internal_barcode ?? existing.internal_barcode,
    spec_url ?? existing.spec_url,
    params ?? existing.params,
    status ?? existing.status,
    barcode ?? existing.barcode,
    external_code ?? existing.external_code,
    cad_icon ?? existing.cad_icon,
    icon_path ?? existing.icon_path,
    show_on_blueprint ?? existing.show_on_blueprint,
    install_price ?? existing.install_price,
    extra_fee_stats ?? existing.extra_fee_stats,
    allow_discount ?? existing.allow_discount,
    is_common ?? existing.is_common,
    sn_enabled ?? existing.sn_enabled,
    batch_enabled ?? existing.batch_enabled,
    base_params ?? existing.base_params,
    blueprint_plan ?? existing.blueprint_plan,
    wiring_plan ?? existing.wiring_plan,
    specs ?? existing.specs,
    packaging ?? existing.packaging,
    warranty ?? existing.warranty,
    source ?? existing.source,
    market_price ?? existing.market_price,
    debug_price ?? existing.debug_price,
    measure_unit ?? existing.measure_unit,
    parent_id !== undefined ? parent_id : existing.parent_id,
    min_sale_price ?? existing.min_sale_price,
    req.params.id,
  );

  db.prepare('DELETE FROM product_platforms WHERE product_id = ?').run(req.params.id);
  if (platform_ids && platform_ids.length > 0) {
    const insertPP = db.prepare('INSERT OR IGNORE INTO product_platforms (product_id, platform_id) VALUES (?, ?)');
    for (const pid of platform_ids) insertPP.run(req.params.id, pid);
  }

  // 多分类关联
  if (req.body.category_ids !== undefined) {
    db.prepare('DELETE FROM product_category_links WHERE product_id = ?').run(req.params.id);
    if (Array.isArray(req.body.category_ids) && req.body.category_ids.length > 0) {
      const insertCL = db.prepare('INSERT OR IGNORE INTO product_category_links (product_id, category_id) VALUES (?, ?)');
      for (const cid of req.body.category_ids) insertCL.run(req.params.id, cid);
    }
  }

  // 父级产品更新后同步信息字段到所有子SKU
  const children = db.prepare('SELECT id FROM products WHERE parent_id = ? AND status = 1').all(req.params.id);
  if (children.length > 0) {
    const SYNC_FIELDS = [
      'image_path', 'image_source', 'icon_path', 'cad_icon',
      'description', 'specs', 'packaging', 'warranty', 'params', 'base_params',
      'blueprint_plan', 'wiring_plan', 'spec_url', 'source',
      'communication_protocol', 'power_supply', 'installation_method',
      'rated_power', 'standby_power', 'dimensions', 'weight',
      'show_on_blueprint', 'install_price', 'extra_fee_stats', 'allow_discount',
      'sn_enabled', 'batch_enabled', 'measure_unit', 'unit',
      'category_id', 'brand_id', 'model',
    ];
    const setClauses = SYNC_FIELDS.filter(f => req.body[f] !== undefined).map(f => `${f} = ?`).join(', ');
    const childIds = children.map(c => c.id);
    if (setClauses) {
      const syncValues = SYNC_FIELDS.filter(f => req.body[f] !== undefined).map(f => req.body[f]);
      db.prepare(`UPDATE products SET ${setClauses}, updated_at = CURRENT_TIMESTAMP WHERE id IN (${childIds.map(() => '?').join(',')})`).run(...syncValues, ...childIds);
    }
    // 同步兼容平台到子SKU
    if (platform_ids !== undefined) {
      const deletePP = db.prepare('DELETE FROM product_platforms WHERE product_id = ?');
      const insertPP = db.prepare('INSERT OR IGNORE INTO product_platforms (product_id, platform_id) VALUES (?, ?)');
      for (const cid of childIds) {
        deletePP.run(cid);
        if (Array.isArray(platform_ids)) {
          for (const pid of platform_ids) insertPP.run(cid, pid);
        }
      }
    }
  }

  res.json({ code: 200, message: '更新成功' });
});

// PATCH /api/products/:id/prices — 仅更新变体价格
router.patch('/:id/prices', (req, res) => {
  const db = req.db;
  const { retail_price, cost_price, sale_price, market_price, min_sale_price, install_price, image_path } = req.body;
  db.prepare(`UPDATE products SET retail_price=?, cost_price=?, sale_price=?, market_price=?, min_sale_price=?, install_price=?, image_path=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(retail_price ?? 0, cost_price ?? 0, sale_price ?? 0, market_price ?? 0, min_sale_price ?? null, install_price ?? null, image_path ?? null, req.params.id);
  res.json({ code: 200, message: '价格更新成功' });
});

// DELETE /api/products/:id — 软删除产品（级联子变体）
router.delete('/:id', (req, res) => {
  const db = req.db;
  const id = req.params.id;
  const doDelete = db.transaction(() => {
    db.prepare('UPDATE products SET status = 2, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
    db.prepare('UPDATE products SET status = 2, updated_at = CURRENT_TIMESTAMP WHERE parent_id = ?').run(id);
  });
  doDelete();
  res.json({ code: 200, message: '已移至已删除' });
});

module.exports = router;
