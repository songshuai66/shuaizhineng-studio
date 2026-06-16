const express = require('express');
const router = express.Router();

// 获取当前请求的用户ID（从JWT解析）
function getUserId(req) {
  return req.user?.id || 0;
}

// 工作室版：全员管理员权限
function isAdmin(req) {
  return true;
}

// GET /api/customer-field-configs
// 合并返回：公司默认(user_id=0) + 当前用户个人偏好(user_id=自己)
// 同 field_key 时，个人偏好覆盖公司默认
router.get('/', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);

  // 公司默认
  const companyDefaults = db.prepare(
    'SELECT * FROM customer_field_configs WHERE user_id = 0 ORDER BY sort_order ASC, id ASC'
  ).all();

  // 当前用户个人偏好
  let userOverrides = [];
  if (userId > 0) {
    userOverrides = db.prepare(
      'SELECT * FROM customer_field_configs WHERE user_id = ? ORDER BY sort_order ASC, id ASC'
    ).all(userId);
  }

  // 合并：个人偏好覆盖公司默认
  const overrideMap = {};
  userOverrides.forEach(f => { overrideMap[f.field_key] = f; });

  const merged = companyDefaults.map(f => overrideMap[f.field_key] || f);
  userOverrides.forEach(f => {
    if (!companyDefaults.find(cd => cd.field_key === f.field_key)) {
      merged.push(f);
    }
  });

  merged.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  res.json({ code: 200, data: merged });
});

// POST /api/customer-field-configs — 添加自定义字段
// 管理员添加 → user_id=0（公司默认，全公司可见）
// 普通用户添加 → user_id=自己（仅自己可见）
router.post('/', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);
  const { field_key, field_label, field_type, category, section, options, visible, required, is_filterable, filter_options, sort_order, page_config } = req.body;
  if (!field_key || !field_label) return res.status(400).json({ code: 400, message: '字段名和标签不能为空' });

  const targetUserId = isAdmin(req) ? (req.body.is_global === false ? userId : 0) : userId;

  // 检查同名字段是否已存在（同一 user_id 下）
  const existing = db.prepare(
    'SELECT id, field_key, field_label FROM customer_field_configs WHERE field_label = ? AND user_id = ?'
  ).get(field_label, targetUserId);
  if (existing) {
    return res.status(400).json({
      code: 400,
      message: `字段名称"${field_label}"已存在，请勿重复添加。可在列表中编辑已有字段`,
      existingId: existing.id,
    });
  }

  const result = db.prepare(
    'INSERT INTO customer_field_configs (field_key, field_label, field_type, category, section, options, visible, required, is_filterable, filter_options, sort_order, page_config, user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
  ).run(field_key, field_label, field_type || 'text', category || 'custom_input', section || '拓展信息', options, (visible === false || visible === 0 ? 0 : 1), required ? 1 : 0, is_filterable ? 1 : 0, filter_options || null, sort_order || 0, page_config || '{}', targetUserId);
  res.json({ code: 200, message: '创建成功', data: { id: result.lastInsertRowid } });
});

// PUT /api/customer-field-configs/batch — 批量更新 sort_order 和 page_config
// is_global=true 且是管理员 → 写公司默认(user_id=0)；否则写个人偏好(user_id=自己)
router.put('/batch', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);
  const { fields, is_global } = req.body;
  const targetUserId = (is_global && isAdmin(req)) ? 0 : userId;
  if (!Array.isArray(fields) || fields.length === 0) {
    return res.status(400).json({ code: 400, message: '请提供字段数组' });
  }
  try {
    // 只更新 sort_order 和 page_config。如果个人偏好记录不存在，从公司默认继承所有属性
    const updateOnly = db.prepare(
      'UPDATE customer_field_configs SET sort_order = ?, page_config = ? WHERE field_key = ? AND user_id = ?'
    );
    const copyFromCompany = db.prepare(
      `INSERT INTO customer_field_configs (field_key, field_label, field_type, section, sort_order, page_config, user_id, visible, is_filterable, options, filter_options, required, category)
       SELECT field_key, field_label, field_type, section, ?, ?, ?, visible, is_filterable, options, filter_options, required, category
       FROM customer_field_configs WHERE field_key = ? AND user_id = 0`
    );
    for (const f of fields) {
      const pageConfig = f.page_config || '{}';
      const sort = f.sort_order ?? 0;
      const fieldKey = f.field_key;
      if (!fieldKey) continue;
      const result = updateOnly.run(sort, pageConfig, fieldKey, targetUserId);
      if (result.changes === 0) {
        // 个人偏好记录不存在，从公司默认复制一份
        copyFromCompany.run(sort, pageConfig, targetUserId, fieldKey);
      }
    }
    res.json({ code: 200, message: '批量更新成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customer-field-configs/ensure-system-fields — 确保系统锁定字段存在于 DB
// 前端每次加载时调用，传入 SYSTEM_LOCKED_FIELDS 列表
// 新字段自动 INSERT OR IGNORE 到公司默认(user_id=0)，已存在则跳过
router.post('/ensure-system-fields', (req, res) => {
  const db = req.db;
  const { fields } = req.body;
  if (!Array.isArray(fields) || fields.length === 0) {
    return res.json({ code: 200, message: '无需同步', data: { created: 0 } });
  }
  try {
    const upsert = db.prepare(`
      INSERT OR IGNORE INTO customer_field_configs
        (field_key, field_label, field_type, category, section, visible, is_filterable, sort_order, page_config, user_id)
      VALUES (?, ?, 'text', 'customer', ?, 1, 0, ?, ?, 0)
    `);
    let created = 0;
    const fixLabel = db.prepare(
      `UPDATE customer_field_configs SET field_label = ? WHERE field_key = ? AND field_label = ? AND user_id = 0`
    );
    for (const f of fields) {
      const result = upsert.run(
        f.field_key,
        f.field_label || f.field_key,
        f.section || '基本信息',
        f.sort_order || 99,
        JSON.stringify(f.page_config || {})
      );
      if (result.changes > 0) { created++; }
      else { fixLabel.run(f.field_label, f.field_key, f.field_key); }
    }
    res.json({ code: 200, message: `已新增 ${created} 个系统字段`, data: { created } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customer-field-configs/sync — 一次性同步 localStorage 数据到 DB
router.post('/sync', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);
  if (!userId) return res.status(400).json({ code: 400, message: '未登录' });

  const { display_configs, display_orders } = req.body;

  try {
    const updateOnly = db.prepare(
      'UPDATE customer_field_configs SET sort_order = ?, page_config = ? WHERE field_key = ? AND user_id = ?'
    );
    const copyFromCompany = db.prepare(
      `INSERT INTO customer_field_configs (field_key, field_label, field_type, section, sort_order, page_config, user_id, visible, is_filterable, options, filter_options, required, category)
       SELECT field_key, field_label, field_type, section, ?, ?, ?, visible, is_filterable, options, filter_options, required, category
       FROM customer_field_configs WHERE field_key = ? AND user_id = 0`
    );

    // 从 display_orders 写入 sort_order
    const sortOrders = {};
    if (display_orders) {
      Object.entries(display_orders).forEach(([pageKey, orderKeys]) => {
        if (Array.isArray(orderKeys)) {
          orderKeys.forEach((key, i) => {
            if (!sortOrders[key]) sortOrders[key] = {};
            sortOrders[key].sort_order = sortOrders[key]?.sort_order ?? i;
          });
        }
      });
    }

    // 从 display_configs 写入 page_config
    const pageConfigs = {};
    if (display_configs) {
      Object.entries(display_configs).forEach(([pageKey, configs]) => {
        Object.entries(configs).forEach(([fieldKey, cfg]) => {
          if (!pageConfigs[fieldKey]) pageConfigs[fieldKey] = {};
          if (!pageConfigs[fieldKey][pageKey]) pageConfigs[fieldKey][pageKey] = {};
          pageConfigs[fieldKey][pageKey] = cfg;
        });
      });
    }

    // 合并 sort_order 和 page_config，写入 DB
    const allKeys = new Set([...Object.keys(sortOrders), ...Object.keys(pageConfigs)]);
    for (const fieldKey of allKeys) {
      const sort = sortOrders[fieldKey]?.sort_order ?? 0;
      const pc = JSON.stringify(pageConfigs[fieldKey] || {});
      const result = updateOnly.run(sort, pc, fieldKey, userId);
      if (result.changes === 0) {
        copyFromCompany.run(sort, pc, userId, fieldKey);
      }
    }

    const count = allKeys.size;
    res.json({ code: 200, message: `已同步 ${count} 个字段配置`, data: { count } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// PUT /api/customer-field-configs/:id
router.put('/:id', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);

  // 检查权限：只能改自己的或公司默认（管理员）
  const existing = db.prepare('SELECT * FROM customer_field_configs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '字段不存在' });
  if (existing.user_id !== 0 && existing.user_id !== userId && !isAdmin(req)) {
    return res.status(403).json({ code: 403, message: '无权修改此字段' });
  }

  if (req.body.field_label) {
    const dup = db.prepare('SELECT id FROM customer_field_configs WHERE field_label = ? AND id != ? AND user_id = ?')
      .get(req.body.field_label, req.params.id, existing.user_id);
    if (dup) {
      return res.status(400).json({ code: 400, message: `字段名称"${req.body.field_label}"已被其他字段使用，请换一个名称` });
    }
  }

  const allowedFields = ['field_key', 'field_label', 'field_type', 'category', 'section', 'options', 'visible', 'required', 'is_filterable', 'filter_options', 'sort_order', 'page_config'];
  const setClauses = [];
  const values = [];

  allowedFields.forEach(field => {
    if (req.body[field] !== undefined) {
      let value = req.body[field];
      if (field === 'visible') value = (value === false || value === 0 ? 0 : 1);
      if (field === 'required' || field === 'is_filterable') value = value ? 1 : 0;
      setClauses.push(`${field}=?`);
      values.push(value);
    }
  });

  if (setClauses.length === 0) {
    return res.status(400).json({ code: 400, message: '没有需要更新的字段' });
  }

  values.push(req.params.id);
  db.prepare(`UPDATE customer_field_configs SET ${setClauses.join(', ')} WHERE id=?`).run(...values);
  res.json({ code: 200, message: '更新成功' });
});

// DELETE /api/customer-field-configs/:id
router.delete('/:id', (req, res) => {
  const db = req.db;
  const userId = getUserId(req);

  const existing = db.prepare('SELECT * FROM customer_field_configs WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ code: 404, message: '字段不存在' });

  // 公司默认只有管理员能删，个人偏好自己可删
  if (existing.user_id === 0 && !isAdmin(req)) {
    return res.status(403).json({ code: 403, message: '无权删除公司默认字段' });
  }
  if (existing.user_id !== 0 && existing.user_id !== userId && !isAdmin(req)) {
    return res.status(403).json({ code: 403, message: '无权删除此字段' });
  }

  db.prepare('DELETE FROM customer_field_configs WHERE id = ?').run(req.params.id);
  res.json({ code: 200, message: '删除成功' });
});

module.exports = router;
