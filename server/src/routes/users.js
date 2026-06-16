const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

// GET /api/users/all - 获取全部用户（简单列表，用于下拉选择等）
router.get('/all', (req, res) => {
  const db = req.db;
  try {
    const users = db.prepare('SELECT id, username, phone, display_name, department, role FROM users WHERE status = 1 ORDER BY id').all();
    res.json({ code: 200, data: users });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// GET /api/users - 获取用户列表（含角色信息）
router.get('/', (req, res) => {
  const db = req.db;
  try {
    // 兼容旧 DB 无 department_id 列
    const hasDeptId = db.prepare("PRAGMA table_info(users)").all().some(c => c.name === 'department_id');
    const deptJoin = hasDeptId
      ? 'LEFT JOIN departments d ON u.department_id = d.id'
      : 'LEFT JOIN departments d ON u.department = d.name';
    const deptField = hasDeptId ? 'u.department_id' : 'NULL as department_id';
    
    const users = db.prepare(`
      SELECT u.id, u.username, u.display_name, u.phone, u.role, u.department, ${deptField},
             d.name as department_name,
             u.status, u.created_at, u.updated_at,
             GROUP_CONCAT(r.name) as role_names,
             GROUP_CONCAT(ur.role_id) as role_ids
      FROM users u
      ${deptJoin}
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();
    
    // 处理数据格式
    const result = users.map(u => ({
      ...u,
      role_names: u.role_names ? u.role_names.split(',') : [],
      role_ids: u.role_ids ? u.role_ids.split(',').map(Number) : [],
    }));
    
    res.json({ code: 200, data: result });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// POST /api/users - 新增用户
router.post('/', (req, res) => {
  const db = req.db;
  try {
    const { username, password, display_name, phone, role, department, department_id, status } = req.body;
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
    }

    // department_id → department 文本
    let deptName = department || '';
    if (department_id) {
      const dept = db.prepare('SELECT name FROM departments WHERE id = ?').get(department_id);
      deptName = dept ? dept.name : '';
    }

    // 检查用户名唯一性
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      return res.status(400).json({ code: 400, message: '用户名已存在' });
    }

    // 人数超限检查（企业版无限制）
    const tenantId = req.user?.tenant_id;
    const tier = req.user?.tier;
    if (tenantId && tier && tier !== 'enterprise') {
      const sub = db.prepare('SELECT max_users FROM subscriptions WHERE tenant_id = ? AND status = ?').get(tenantId, 'active');
      if (sub) {
        const currentCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = 1').get(tenantId).count;
        if (currentCount >= sub.max_users) {
          return res.status(400).json({
            code: 400,
            message: `当前套餐最多支持${sub.max_users}个用户，请升级套餐`,
          });
        }
      }
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      'INSERT INTO users (username, password, display_name, phone, role, department, department_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(username, hashedPassword, display_name || '', phone || '', role || 'staff', deptName, department_id || null, status !== undefined ? status : 1);

    res.json({ code: 200, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/users/:id - 更新用户
router.put('/:id', (req, res) => {
  const db = req.db;
  try {
    const { display_name, phone, role, department, department_id, status } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

    // 启用用户时检查人数上限
    if (req.body.status === 1) {
      const tenantId = req.user?.tenant_id;
      const tier = req.user?.tier;
      if (tenantId && tier && tier !== 'enterprise') {
        const sub = db.prepare('SELECT max_users FROM subscriptions WHERE tenant_id = ? AND status = ?').get(tenantId, 'active');
        if (sub) {
          const currentCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE tenant_id = ? AND status = 1').get(tenantId).count;
          if (currentCount >= sub.max_users) {
            return res.status(400).json({
              code: 400,
              message: `当前套餐最多支持${sub.max_users}个用户，请升级套餐`,
            });
          }
        }
      }
    }

    // 如果 department_id 有变化，查出部门名写入 department 文本字段
    let deptName = department || null;
    if (department_id !== undefined) {
      const dept = db.prepare('SELECT name FROM departments WHERE id = ?').get(department_id);
      deptName = dept ? dept.name : null;
    }

    db.prepare(
      `UPDATE users SET display_name=COALESCE(?,display_name), phone=COALESCE(?,phone),
       role=COALESCE(?,role), department=COALESCE(?,department),
       department_id=?,
       status=COALESCE(?,status), updated_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(display_name || null, phone || null, role || null, deptName,
          department_id !== undefined ? (department_id || null) : user.department_id,
          status !== undefined ? status : null, req.params.id);

    res.json({ code: 200, message: '更新成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// PUT /api/users/:id/password - 重置密码
router.put('/:id/password', (req, res) => {
  const db = req.db;
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ code: 400, message: '密码至少6位' });
    }
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

    const hashedPassword = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(hashedPassword, req.params.id);

    res.json({ code: 200, message: '密码重置成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

// DELETE /api/users/:id - 删除用户
router.delete('/:id', (req, res) => {
  const db = req.db;
  try {
    if (Number(req.params.id) === 1) {
      return res.status(400).json({ code: 400, message: '不能删除超级管理员' });
    }
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });

    db.prepare('DELETE FROM user_roles WHERE user_id = ?').run(req.params.id);
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);

    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
