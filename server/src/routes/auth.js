const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { generateToken, authMiddleware } = require('../middleware/auth');

const MAX_SESSIONS_PER_USER = 3;

// 管理用户会话：最多3个设备同时在线，超过则踢最早的
function manageUserSessions(db, userId, token, req) {
  db.exec(`CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT NOT NULL,
    device_info TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );`);

  db.prepare(
    'INSERT INTO user_sessions (user_id, token, device_info, ip_address) VALUES (?, ?, ?, ?)'
  ).run(userId, token, req.headers['user-agent']?.slice(0, 200) || '', req.ip);

  const sessions = db.prepare(
    'SELECT id FROM user_sessions WHERE user_id = ? ORDER BY created_at DESC'
  ).all(userId);

  if (sessions.length > MAX_SESSIONS_PER_USER) {
    const toDelete = sessions.slice(MAX_SESSIONS_PER_USER).map(s => s.id);
    db.prepare(`DELETE FROM user_sessions WHERE id IN (${toDelete.map(() => '?').join(',')})`).run(...toDelete);
    console.log(`[session] User ${userId}: kicked ${toDelete.length} old session(s), kept ${MAX_SESSIONS_PER_USER}`);
  }
}

// POST /api/auth/login - 工作室版：单库直连，登录即全功能
router.post('/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ code: 400, message: '手机号和密码不能为空' });
  }

  const db = req.db;

  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!user) {
    return res.status(401).json({ code: 401, message: '账号不存在' });
  }
  if (user.status !== 1) {
    return res.status(403).json({ code: 403, message: '账号已被禁用' });
  }

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) {
    return res.status(401).json({ code: 401, message: '密码错误' });
  }

  const { password: _, ...userInfo } = user;

  // 工作室版：JWT 仅含用户基本信息，不编码权限/订阅/租户
  const token = generateToken({
    id: user.id,
    phone: user.phone,
    display_name: user.display_name,
    role: user.role,
    department: user.department,
  });

  manageUserSessions(db, user.id, token, req);

  res.json({
    code: 200,
    message: '登录成功',
    data: {
      token,
      user: userInfo,
    },
  });
});

// GET /api/auth/profile - 获取当前用户信息，需要认证
router.get('/profile', authMiddleware, (req, res) => {
  const db = req.db;
  const user = db.prepare(
    'SELECT id, username, display_name, phone, role, department, status, created_at FROM users WHERE id = ?'
  ).get(req.user.id);
  if (!user) {
    return res.status(404).json({ code: 404, message: '用户不存在' });
  }

  res.json({ code: 200, data: user });
});

// PUT /api/auth/password - 修改密码（需要认证）
router.put('/password', authMiddleware, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const db = req.db;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ code: 400, message: '旧密码和新密码不能为空' });
  }

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(oldPassword, user.password)) {
    return res.status(400).json({ code: 400, message: '旧密码错误' });
  }

  const hashedPassword = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hashedPassword, req.user.id);

  res.json({ code: 200, message: '密码修改成功' });
});

// POST /api/auth/wx-login - 微信小程序登录（工作室版简化）
router.post('/wx-login', (req, res) => {
  const { code, nickName, avatarUrl } = req.body;
  const db = req.db;

  if (!code) {
    return res.status(400).json({ code: 400, message: '缺少登录凭证code' });
  }

  const resolveOpenid = async () => {
    if (process.env.NODE_ENV === 'production' && process.env.WX_APPID && process.env.WX_SECRET) {
      try {
        const wxRes = await fetch(
          `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WX_APPID}&secret=${process.env.WX_SECRET}&js_code=${code}&grant_type=authorization_code`
        );
        const wxData = await wxRes.json();
        if (wxData.openid) return { openid: wxData.openid, unionid: wxData.unionid || null };
        return { error: wxData.errmsg || '微信登录失败' };
      } catch (e) {
        return { error: '微信服务调用失败' };
      }
    }
    return { openid: code, unionid: null };
  };

  resolveOpenid().then(({ openid, error }) => {
    if (error) {
      return res.status(400).json({ code: 400, message: error });
    }

    let user = db.prepare('SELECT * FROM users WHERE wx_openid = ?').get(openid);

    if (!user) {
      const username = `wx_${openid}`;
      const defaultPassword = bcrypt.hashSync(openid + Date.now(), 10);
      const result = db.prepare(
        'INSERT INTO users (username, password, display_name, wx_openid, wx_unionid, wx_nickname, wx_avatar, role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(username, defaultPassword, nickName || '微信用户', openid, null, nickName, avatarUrl, 'user');
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    } else {
      if (user.status !== 1) {
        return res.status(403).json({ code: 403, message: '账户已被禁用' });
      }
      if (nickName) db.prepare('UPDATE users SET wx_nickname = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(nickName, user.id);
      if (avatarUrl) db.prepare('UPDATE users SET wx_avatar = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(avatarUrl, user.id);
    }

    const { password: _, ...userInfo } = user;

    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role,
      display_name: user.display_name,
      department: user.department,
    });

    manageUserSessions(db, user.id, token, req);

    res.json({
      code: 200,
      message: '登录成功',
      data: { token, user: userInfo },
    });
  });
});

module.exports = router;
