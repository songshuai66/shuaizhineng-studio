const express = require('express');
const router = express.Router();

// 检查并更新超时的跟进客户
function applyFollowUpTimeout(db) {
  try {
    const config = db.prepare("SELECT value FROM dictionaries WHERE type = 'follow_up_timeout' AND status = 1 LIMIT 1").get();
    const timeoutDays = config ? parseInt(config.value) : 7;
    if (!timeoutDays || timeoutDays < 1) return;

    const overdueCustomers = db.prepare(`
      SELECT c.id, c.follow_status, c.customer_manager_id,
        COALESCE(
          (SELECT MAX(cl.created_at) FROM customer_logs cl WHERE cl.customer_id = c.id),
          c.created_at
        ) AS last_activity
      FROM customers c
      WHERE c.follow_status IN ('未跟进', '跟进中')
    `).all();

    const now = new Date();
    const stmt = db.prepare(`UPDATE customers SET follow_status = ?, updated_at = bjnow() WHERE id = ?`);
    const logStmt = db.prepare('INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_at) VALUES (?, ?, ?, ?, ?, bjnow())');

    let updated = 0;
    for (const c of overdueCustomers) {
      const lastDate = new Date(c.last_activity);
      const diffDays = (now - lastDate) / (1000 * 60 * 60 * 24);
      if (diffDays > timeoutDays) {
        stmt.run('跟进超时', c.id);
        logStmt.run(c.id, c.follow_status, '跟进超时', `超过${timeoutDays}天未跟进，自动转为跟进超时`, c.customer_manager_id || null);
        updated++;
      }
    }
    if (updated > 0) {
      console.log(`[Timeout] ${updated} 位客户自动转为跟进超时`);
    }

    // 第二阶段：跟进超时超过 auto_return_days 天的客户自动放回客户池
    const autoReturnConfig = db.prepare("SELECT value FROM dictionaries WHERE type = 'follow_up_auto_return' AND status = 1 LIMIT 1").get();
    const autoReturnDays = autoReturnConfig ? parseInt(autoReturnConfig.value) : 14;
    if (autoReturnDays && autoReturnDays >= 1) {
      const overdueWithManager = db.prepare(`
        SELECT c.id, c.customer_manager_id,
          (SELECT MAX(cl.created_at) FROM customer_logs cl WHERE cl.customer_id = c.id AND cl.new_status = '跟进超时') AS overdue_since
        FROM customers c
        WHERE c.follow_status = '跟进超时' AND c.customer_manager_id IS NOT NULL
      `).all();

      let returned = 0;
      const returnLogStmt = db.prepare('INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_at) VALUES (?, ?, ?, ?, ?, bjnow())');
      for (const c of overdueWithManager) {
        if (!c.overdue_since) continue;
        const diffDays = (now - new Date(c.overdue_since)) / (1000 * 60 * 60 * 24);
        if (diffDays > autoReturnDays) {
          db.prepare('UPDATE customers SET last_manager_id = customer_manager_id, customer_manager_id = NULL, updated_at = bjnow() WHERE id = ?').run(c.id);
          returnLogStmt.run(c.id, '跟进超时', '未跟进', `跟进超时超${autoReturnDays}天自动放回客户池`, c.customer_manager_id);
          returned++;
        }
      }
      if (returned > 0) {
        console.log(`[AutoReturn] ${returned} 位跟进超时客户自动放回客户池`);
      }
    }
  } catch (e) {
    console.error('[Timeout] 检查失败:', e.message);
  }
}

// 核心列（shujuku真实列，不含 ext_data 里的）
const CORE_COLUMNS = [
  'name', 'phone', 'follow_status', 'service_status',
  'customer_manager_id', 'last_manager_id', 'community', 'house_number', 'address', 'remark',
  'business_category', 'project_manager_id'
];

// GET /api/customers/all - Simple list for dropdowns (must be before /:id)
router.get('/all', (req, res) => {
  try {
    const db = req.db;
    const list = db.prepare('SELECT id, name, phone FROM customers ORDER BY name').all();
    res.json({ code: 200, data: list });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// PUT /api/customers/settings/timeout — 更新超时配置
router.put('/settings/timeout', (req, res) => {
  try {
    const db = req.db;
    const { timeout_days, auto_return_days, max_overdue_limit } = req.body;

    const upsertDict = (type, label, value) => {
      const existing = db.prepare("SELECT id FROM dictionaries WHERE type = ? LIMIT 1").get(type);
      if (existing) {
        db.prepare("UPDATE dictionaries SET value = ?, updated_at = bjnow() WHERE type = ?")
          .run(String(value), type);
      } else {
        db.prepare("INSERT INTO dictionaries (type, label, value, sort_order, status) VALUES (?, ?, ?, 0, 1)")
          .run(type, label, String(value));
      }
    };

    if (timeout_days !== undefined) upsertDict('follow_up_timeout', '跟进超时天数', timeout_days);
    if (auto_return_days !== undefined) upsertDict('follow_up_auto_return', '自动回池天数', auto_return_days);
    if (max_overdue_limit !== undefined) upsertDict('follow_up_max_overdue', '暂停分配阈值', max_overdue_limit);

    res.json({ code: 200, message: '保存成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/settings/timeout — 获取超时配置
router.get('/settings/timeout', (req, res) => {
  try {
    const db = req.db;
    const configs = db.prepare(
      "SELECT type, value FROM dictionaries WHERE type IN ('follow_up_timeout', 'follow_up_auto_return', 'follow_up_max_overdue')"
    ).all();
    const result = {};
    configs.forEach(c => { result[c.type] = parseInt(c.value) || 0; });
    res.json({ code: 200, data: {
      timeout_days: result.follow_up_timeout || 7,
      auto_return_days: result.follow_up_auto_return || 14,
      max_overdue_limit: result.follow_up_max_overdue || 10,
    }});
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/:id/manager-history — 客户经理变更历史
router.get('/:id/manager-history', (req, res) => {
  try {
    const db = req.db;
    const history = db.prepare(`
      SELECT DISTINCT cl.manager_id, u.display_name as manager_name,
        MIN(cl.created_at) as first_at, MAX(cl.created_at) as last_at
      FROM customer_logs cl
      LEFT JOIN users u ON cl.manager_id = u.id
      WHERE cl.customer_id = ? AND cl.manager_id IS NOT NULL
      GROUP BY cl.manager_id
      ORDER BY first_at DESC
    `).all(req.params.id);
    res.json({ code: 200, data: history });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/:id/logs - Get customer follow-up logs
router.get('/:id/logs', (req, res) => {
  try {
    const db = req.db;
    const logs = db.prepare(`
      SELECT cl.*, u.display_name as operator_name, mu.display_name as manager_name
      FROM customer_logs cl
      LEFT JOIN users u ON cl.created_by = u.id
      LEFT JOIN users mu ON cl.manager_id = mu.id
      WHERE cl.customer_id = ?
      ORDER BY cl.created_at DESC
    `).all(req.params.id);
    res.json({ code: 200, data: logs });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customers/:id/logs - Manually add a follow-up log
router.post('/:id/logs', (req, res) => {
  try {
    const db = req.db;
    const { new_status, remark } = req.body;
    if (!new_status) return res.status(400).json({ code: 400, message: '状态不能为空' });

    const oldCustomer = db.prepare('SELECT follow_status, customer_manager_id FROM customers WHERE id = ?').get(req.params.id);

    db.prepare('INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())')
      .run(req.params.id, oldCustomer?.follow_status || '', new_status, remark || '', oldCustomer?.customer_manager_id || null, req.user.id);

    res.json({ code: 200, message: '跟进记录已添加' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers - List customers with filters
router.get('/', (req, res) => {
  try {
    const db = req.db;
    applyFollowUpTimeout(db);

    const {
      page = 1,
      pageSize = 20,
      keyword = '',
      follow_status = '',
      service_status = '',
      salesperson = '',
      created_by = '',
      create_start = '',
      create_end = '',
      update_start = '',
      update_end = '',
      mine = '',
      ext_filters = '',
      sort_by = '',
      sort_dir = ''
    } = req.query;

    const pageNum = parseInt(page) || 1;
    const size = parseInt(pageSize) || 20;
    const offset = (pageNum - 1) * size;

    let where = 'WHERE 1=1';
    const params = [];

    // Keyword search on name, phone, id, community, ext_data
    if (keyword) {
      where += ' AND (c.name LIKE ? OR c.phone LIKE ? OR CAST(c.id AS TEXT) LIKE ? OR c.community LIKE ? OR c.ext_data LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    // Filter by follow_status (支持多选，逗号分隔)
    if (follow_status) {
      const statuses = follow_status.split(',').filter(Boolean);
      if (statuses.length === 1) {
        where += ' AND c.follow_status = ?';
        params.push(statuses[0]);
      } else if (statuses.length > 1) {
        where += ` AND c.follow_status IN (${statuses.map(() => '?').join(',')})`;
        params.push(...statuses);
      }
    }

    // 排除某些状态（如跟进中Tab排除已成交、已丢单）
    const excludeStatuses = req.query.exclude_statuses;
    if (excludeStatuses) {
      const excluded = excludeStatuses.split(',').filter(Boolean);
      if (excluded.length === 1) {
        where += ' AND c.follow_status != ?';
        params.push(excluded[0]);
      } else if (excluded.length > 1) {
        where += ` AND c.follow_status NOT IN (${excluded.map(() => '?').join(',')})`;
        params.push(...excluded);
      }
    }

    // Filter by service_status (支持多选，逗号分隔)
    if (service_status) {
      const statuses = service_status.split(',').filter(Boolean);
      if (statuses.length === 1) {
        where += ' AND c.service_status = ?';
        params.push(statuses[0]);
      } else if (statuses.length > 1) {
        where += ` AND c.service_status IN (${statuses.map(() => '?').join(',')})`;
        params.push(...statuses);
      }
    }

    // Filter by customer_manager_id (salesperson)
    if (salesperson) {
      where += ' AND c.customer_manager_id = ?';
      params.push(salesperson);
    }

    // Filter by created_by (creator)
    if (created_by) {
      where += ' AND c.created_by = ?';
      params.push(created_by);
    }

    // Date range filter on created_at
    if (create_start) {
      where += ' AND c.created_at >= ?';
      params.push(create_start);
    }
    if (create_end) {
      where += ' AND c.created_at <= ?';
      params.push(create_end + ' 23:59:59');
    }

    // Date range filter on updated_at
    if (update_start) {
      where += ' AND c.updated_at >= ?';
      params.push(update_start);
    }
    if (update_end) {
      where += ' AND c.updated_at <= ?';
      params.push(update_end + ' 23:59:59');
    }

    // 默认客户池：仅显示未分配客户；mine=true 时按数据权限看已分配客户
    const dataScope = req.user?.data_scope || 'self';
    const userId = req.user?.id;
    const userDeptId = req.user?.department_id;

    if (mine === 'true' && userId) {
      // "我的客户"：按 data_scope 过滤 customer_manager_id
      if (dataScope === 'self') {
        where += ' AND c.customer_manager_id = ?';
        params.push(userId);
      } else if (dataScope === 'department' && userDeptId) {
        const deptUsers = db.prepare('SELECT id FROM users WHERE department_id = ?').all(userDeptId);
        if (deptUsers.length > 0) {
          where += ` AND c.customer_manager_id IN (${deptUsers.map(() => '?').join(',')})`;
          deptUsers.forEach(u => params.push(u.id));
        } else {
          where += ' AND c.customer_manager_id = ?';
          params.push(userId);
        }
      } else if (dataScope === 'department_and_sub' && userDeptId) {
        // 递归查子部门
        const deptIds = [userDeptId];
        const children = db.prepare('SELECT id FROM departments WHERE parent_id = ?').all(userDeptId);
        children.forEach(d => deptIds.push(d.id));
        // 二级子部门
        children.forEach(d => {
          const sub = db.prepare('SELECT id FROM departments WHERE parent_id = ?').all(d.id);
          sub.forEach(s => deptIds.push(s.id));
        });
        const deptUsers = db.prepare(`SELECT id FROM users WHERE department_id IN (${deptIds.map(() => '?').join(',')})`).all(...deptIds);
        if (deptUsers.length > 0) {
          where += ` AND c.customer_manager_id IN (${deptUsers.map(() => '?').join(',')})`;
          deptUsers.forEach(u => params.push(u.id));
        } else {
          where += ' AND c.customer_manager_id = ?';
          params.push(userId);
        }
      }
      // dataScope === 'all' 时不限制
    } else {
      // 客户池：仅显示未分配的客户
      where += ' AND c.customer_manager_id IS NULL';
    }

    // Dynamic extend field filters (core columns + ext_data JSON)
    if (ext_filters) {
      try {
        const filters = JSON.parse(ext_filters);
        for (const [key, val] of Object.entries(filters)) {
          if (val === undefined || val === null || val === '') continue;
          if (CORE_COLUMNS.includes(key)) {
            // 核心列：直接 WHERE 等值查询
            where += ` AND c.${key} = ?`;
            params.push(val);
          } else {
            // 扩展字段：用 json_extract 查 ext_data JSON 内部
            // ext_data 为 NULL 或 key 不存在时 json_extract 返回 NULL，NULL = val 为 false，自然被排除
            where += ` AND json_extract(c.ext_data, ?) = ?`;
            params.push('$.' + key, val);
          }
        }
      } catch { /* ignore invalid JSON */ }
    }

    const total = db.prepare(`SELECT COUNT(*) as count FROM customers c ${where}`).get(...params).count;

    // 今日新增：当天创建的客户数（使用同样的 where 条件，不含分页）
    const todayNew = db.prepare(`SELECT COUNT(*) as count FROM customers c ${where} AND date(c.created_at) = date(bjnow())`).get(...params).count;

    // 转化率：已成交客户数（使用同样的 where 条件）
    const conversionCount = db.prepare(`SELECT COUNT(*) as count FROM customers c ${where} AND c.follow_status = '已成交'`).get(...params).count;

    // 待跟进：非终态客户数（全库统计，非当前页）
    const pendingCount = db.prepare(`SELECT COUNT(*) as count FROM customers c ${where} AND (c.follow_status IS NULL OR c.follow_status NOT IN ('已成交', '已丢单'))`).get(...params).count;

    const list = db.prepare(`
      SELECT c.*, u.display_name as creator_name, cm.display_name as customer_manager_name,
             fl.last_follow_time, fl.last_follow_content,
             lum.display_name as last_manager_name
      FROM customers c
      LEFT JOIN users u ON c.created_by = u.id
      LEFT JOIN users cm ON c.customer_manager_id = cm.id
      LEFT JOIN users lum ON c.last_manager_id = lum.id
      LEFT JOIN (
        SELECT customer_id, created_at as last_follow_time, remark as last_follow_content
        FROM customer_logs
        WHERE id IN (SELECT MAX(id) FROM customer_logs GROUP BY customer_id)
      ) fl ON fl.customer_id = c.id
      ${where}
      ORDER BY ${(() => {
        const ALLOWED_SORT = ['created_at', 'updated_at', 'last_follow_time', 'name', 'follow_status', 'service_status'];
        const col = ALLOWED_SORT.includes(sort_by) ? sort_by : 'created_at';
        const dir = sort_dir === 'ASC' ? 'ASC' : 'DESC';
        if (col === 'follow_status') {
          return `CASE c.follow_status WHEN '未跟进' THEN 1 WHEN '跟进超时' THEN 2 WHEN '跟进中' THEN 3 WHEN '暂停中' THEN 4 WHEN '已成交' THEN 5 WHEN '已丢单' THEN 6 ELSE 7 END ${dir}`;
        }
        const prefix = col === 'last_follow_time' ? 'fl' : 'c';
        return `${prefix}.${col} ${dir}`;
      })()}
      LIMIT ? OFFSET ?
    `).all(...params, size, offset);

    // Parse ext_data for each row
    const parsedList = list.map(row => {
      let ext = {};
      if (row.ext_data) {
        try { ext = JSON.parse(row.ext_data); } catch {}
      }
      return { ...ext, ...row, ext_data: undefined };
    });

    res.json({ code: 200, data: { list: parsedList, total, today_new: todayNew, conversion_count: conversionCount, pending_count: pendingCount, page: pageNum, pageSize: size } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/:id - Get customer detail
router.get('/:id', (req, res) => {
  try {
    const db = req.db;
    const customer = db.prepare(`
      SELECT c.*, u.display_name as creator_name, cm.display_name as customer_manager_name
      FROM customers c
      LEFT JOIN users u ON c.created_by = u.id
      LEFT JOIN users cm ON c.customer_manager_id = cm.id
      WHERE c.id = ?
    `).get(req.params.id);

    if (!customer) {
      return res.status(404).json({ code: 404, message: '客户不存在' });
    }

    // Parse ext_data
    let ext = {};
    if (customer.ext_data) {
      try { ext = JSON.parse(customer.ext_data); } catch {}
    }
    const result = { ...ext, ...customer, ext_data: undefined };

    res.json({ code: 200, data: result });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// GET /api/customers/:id/relations — 客户全关联数据
router.get('/:id/relations', (req, res) => {
  const db = req.db;
  const { id } = req.params;

  const customer = db.prepare('SELECT id FROM customers WHERE id = ?').get(id);
  if (!customer) return res.status(404).json({ code: 404, message: '客户不存在' });

  const designs = db.prepare(`
    SELECT id, name, status, created_at
    FROM designs WHERE customer_id = ? ORDER BY created_at DESC
  `).all(id);

  const quotes = db.prepare(`
    SELECT id, name, total_price, status, created_at
    FROM quotes WHERE customer_id = ? ORDER BY created_at DESC
  `).all(id);

  const projects = db.prepare(`
    SELECT id, name, status, created_at
    FROM projects WHERE customer_id = ? ORDER BY created_at DESC
  `).all(id);

  const contracts = db.prepare(`
    SELECT id, title as name, status, created_at
    FROM contracts WHERE customer_id = ? ORDER BY created_at DESC
  `).all(id);

  const service_tickets = db.prepare(`
    SELECT id, title as name, status, priority, created_at
    FROM service_tickets WHERE customer_id = ? ORDER BY created_at DESC
  `).all(id);

  res.json({ code: 200, data: { customer, designs, quotes, projects, contracts, service_tickets } });
});

// POST /api/customers - Create customer
router.post('/', (req, res) => {
  try {
    const db = req.db;
    const { name, phone, follow_status, customer_manager_id, community, house_number, address, business_category, project_manager_id, remark } = req.body;
    if (!name) return res.status(400).json({ code: 400, message: '客户姓名不能为空' });

    // 提取非核心字段到 ext_data
    const extData = {};
    Object.entries(req.body).forEach(([k, v]) => {
      if (!CORE_COLUMNS.includes(k) && v !== undefined && v !== null && v !== '') {
        extData[k] = v;
      }
    });
    const extDataStr = Object.keys(extData).length > 0 ? JSON.stringify(extData) : null;

    const result = db.prepare(`
      INSERT INTO customers (customer_no, name, phone, follow_status, customer_manager_id, community, house_number, address, business_category, project_manager_id, remark, ext_data, created_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, bjnow(), bjnow())
    `).run(
      null, name, phone || null,
      follow_status || '未跟进',
      customer_manager_id || null, community || null, house_number || null, address || null,
      business_category || null, project_manager_id || null, remark || null,
      extDataStr, req.user.id
    );

    // 生成客户编号 KH0001 格式
    const newId = result.lastInsertRowid;
    db.prepare('UPDATE customers SET customer_no = ? WHERE id = ?')
      .run('KH' + String(newId).padStart(4, '0'), newId);

    db.prepare("INSERT INTO customer_logs (customer_id, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, bjnow())")
      .run(newId, follow_status || '未跟进', '新建客户', customer_manager_id || null, req.user.id);

    res.json({ code: 200, message: '创建成功', data: { id: newId } });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// PUT /api/customers/:id - Update customer
router.put('/:id', (req, res) => {
  try {
    const db = req.db;

    const existing = db.prepare('SELECT ext_data, follow_status, customer_manager_id FROM customers WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ code: 404, message: '客户不存在' });

    const setClauses = [];
    const values = [];

    // 核心列直接 SET
    CORE_COLUMNS.forEach(key => {
      if (key in req.body && key !== 'last_manager_id') {
        // 改客户经理时，先保留旧值到 last_manager_id
        if (key === 'customer_manager_id') {
          setClauses.push('last_manager_id = customer_manager_id');
        }
        setClauses.push(`${key}=?`);
        values.push(req.body[key]);
      }
    });

    // 非核心列合并到 ext_data
    let extDataObj = {};
    if (existing.ext_data) {
      try { extDataObj = JSON.parse(existing.ext_data); } catch {}
    }
    let extChanged = false;
    Object.entries(req.body).forEach(([k, v]) => {
      if (!CORE_COLUMNS.includes(k)) {
        if (v !== undefined && v !== null && v !== '') {
          extDataObj[k] = v;
          extChanged = true;
        } else if (v === null || v === '') {
          delete extDataObj[k];
          extChanged = true;
        }
      }
    });
    if (extChanged) {
      setClauses.push('ext_data=?');
      values.push(Object.keys(extDataObj).length > 0 ? JSON.stringify(extDataObj) : null);
    }

    if (setClauses.length === 0) {
      return res.status(400).json({ code: 400, message: '没有需要更新的字段' });
    }

    setClauses.push(`updated_at = bjnow()`)
    values.push(req.params.id);

    db.prepare(`UPDATE customers SET ${setClauses.join(', ')} WHERE id=?`).run(...values);

    // If follow_status changed, record follow-up log
    if (existing && 'follow_status' in req.body && existing.follow_status !== req.body.follow_status) {
      db.prepare('INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())')
        .run(req.params.id, existing.follow_status, req.body.follow_status, '', existing.customer_manager_id || null, req.user.id);
    }

    // 客户经理变更记日志
    if ('customer_manager_id' in req.body && existing.customer_manager_id !== req.body.customer_manager_id) {
      db.prepare('INSERT INTO customer_logs (customer_id, log_type, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, bjnow())')
        .run(req.params.id, 'manager_change', '变更客户经理', req.body.customer_manager_id || null, req.user.id);
    }

    // 已丢单自动回池：清除客户经理，记录日志
    if (req.body.follow_status === '已丢单' && existing.customer_manager_id) {
      db.prepare('UPDATE customers SET last_manager_id = customer_manager_id, customer_manager_id = NULL WHERE id = ?').run(req.params.id);
      db.prepare('INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())')
        .run(req.params.id, '已丢单', '未跟进', '已丢单自动放回客户池', existing.customer_manager_id, req.user.id);
    }

    res.json({ code: 200, message: '更新成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// DELETE /api/customers/:id - Delete customer
router.delete('/:id', (req, res) => {
  try {
    const db = req.db;
    db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
    res.json({ code: 200, message: '删除成功' });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customers/batch-assign — 批量分配客户
router.post('/batch-assign', (req, res) => {
  try {
    const db = req.db;
    const { customer_ids, customer_manager_id } = req.body;
    if (!customer_ids || !customer_ids.length || !customer_manager_id) {
      return res.status(400).json({ code: 400, message: '缺少参数' });
    }
    const doAssign = db.transaction(() => {
      const placeholders = customer_ids.map(() => '?').join(',');
      const result = db.prepare(
        `UPDATE customers SET last_manager_id = customer_manager_id, customer_manager_id = ?, updated_at = bjnow() WHERE id IN (${placeholders})`
      ).run(customer_manager_id, ...customer_ids);
      // 记录客户经理变更日志
      const insertLog = db.prepare(
        'INSERT INTO customer_logs (customer_id, log_type, old_status, new_status, remark, manager_id, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())'
      );
      for (const cid of customer_ids) {
        insertLog.run(cid, 'manager_change', null, null, '转入客户经理', customer_manager_id);
      }
      return result.changes;
    });
    const updated = doAssign();
    res.json({ code: 200, data: { updated }, message: `已分配 ${updated} 位客户` });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customers/batch-release — 批量放回客户池
router.post('/batch-release', (req, res) => {
  try {
    const db = req.db;
    const { ids } = req.body;
    if (!ids || !ids.length) {
      return res.status(400).json({ code: 400, message: '缺少参数' });
    }
    const doRelease = db.transaction(() => {
      const placeholders = ids.map(() => '?').join(',');
      // 先查出当前经理，再 UPDATE（避免子查询在 UPDATE 后读到 NULL）
      const getManager = db.prepare('SELECT customer_manager_id FROM customers WHERE id = ?');
      const preSnapshot = {};
      for (const cid of ids) {
        const row = getManager.get(cid);
        preSnapshot[cid] = row?.customer_manager_id || null;
      }
      const result = db.prepare(
        `UPDATE customers SET last_manager_id = customer_manager_id, customer_manager_id = NULL, updated_at = bjnow() WHERE id IN (${placeholders})`
      ).run(...ids);
      // 记录放回日志
      const insertLog = db.prepare(
        'INSERT INTO customer_logs (customer_id, log_type, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, bjnow())'
      );
      for (const cid of ids) {
        insertLog.run(cid, 'manager_change', '放回客户池', preSnapshot[cid], req.user.id);
      }
      return result.changes;
    });
    const updated = doRelease();
    res.json({ code: 200, data: { updated }, message: `已放回 ${updated} 位客户到客户池` });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});


// POST /api/customers/batch-delete — 批量删除客户
router.post('/batch-delete', (req, res) => {
  try {
    const db = req.db;
    const { ids } = req.body;
    if (!ids || !ids.length) {
      return res.status(400).json({ code: 400, message: '缺少参数' });
    }
    const doDelete = db.transaction(() => {
      const placeholders = ids.map(() => '?').join(',');
      db.prepare(`DELETE FROM customer_logs WHERE customer_id IN (${placeholders})`).run(...ids);
      const result = db.prepare(`DELETE FROM customers WHERE id IN (${placeholders})`).run(...ids);
      return result.changes;
    });
    const deleted = doDelete();
    res.json({ code: 200, data: { deleted }, message: `已删除 ${deleted} 位客户` });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});

// POST /api/customers/batch-update — 批量更新客户（如批量改状态）
router.post('/batch-update', (req, res) => {
  try {
    const db = req.db;
    const { ids, updates } = req.body;
    if (!ids || !ids.length || !updates || Object.keys(updates).length === 0) {
      return res.status(400).json({ code: 400, message: '缺少参数' });
    }
    const doUpdate = db.transaction(() => {
      const setClauses = [];
      const values = [];
      CORE_COLUMNS.forEach(key => {
        if (key in updates) {
          setClauses.push(`${key}=?`);
          values.push(updates[key]);
        }
      });
      if (setClauses.length === 0) {
        throw new Error('没有可更新的字段');
      }
      setClauses.push(`updated_at = bjnow()`);
      const placeholders = ids.map(() => '?').join(',');
      values.push(...ids);
      const result = db.prepare(
        `UPDATE customers SET ${setClauses.join(', ')} WHERE id IN (${placeholders})`
      ).run(...values);
      if (updates.follow_status) {
        const insertLog = db.prepare(
          'INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())'
        );
        for (const cid of ids) {
          const old = db.prepare('SELECT follow_status, customer_manager_id FROM customers WHERE id = ?').get(cid);
          insertLog.run(cid, old?.follow_status || '', updates.follow_status, '批量更新', old?.customer_manager_id || null, req.user.id);
        }
        // 已丢单自动回池
        if (updates.follow_status === '已丢单') {
          const releasePlaceholders = ids.map(() => '?').join(',');
          db.prepare(`UPDATE customers SET last_manager_id = customer_manager_id, customer_manager_id = NULL WHERE id IN (${releasePlaceholders}) AND customer_manager_id IS NOT NULL`).run(...ids);
          const releaseLog = db.prepare(
            'INSERT INTO customer_logs (customer_id, old_status, new_status, remark, manager_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, bjnow())'
          );
          for (const cid of ids) {
            const cust = db.prepare('SELECT customer_manager_id FROM customers WHERE id = ?').get(cid);
            releaseLog.run(cid, '已丢单', '未跟进', '已丢单自动放回客户池', cust?.customer_manager_id || null, req.user.id);
          }
        }
      }
      return result.changes;
    });
    const updated = doUpdate();
    res.json({ code: 200, data: { updated }, message: `已更新 ${updated} 位客户` });
  } catch (e) {
    res.status(500).json({ code: 500, message: e.message });
  }
});
module.exports = router;

