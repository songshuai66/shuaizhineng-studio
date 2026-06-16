const jwt = require('jsonwebtoken');

if (!process.env.JWT_SECRET) { throw new Error('JWT_SECRET must be set in server/.env'); }
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// 无需认证的公开路径
const AUTH_WHITELIST = [
  '/auth/login',
  '/auth/wx-login',
  '/auth/wechat-login',
  '/auth/register',
  '/license/activate',
  '/license/status',
  '/health',
];

// JWT Authentication middleware — 工作室版：仅验证登录，不检查权限
function authMiddleware(req, res, next) {
  if (AUTH_WHITELIST.some(p => req.path.startsWith(p))) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: '未登录或token已过期' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ code: 401, message: 'token无效或已过期' });
  }
}

// Generate JWT token
function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

module.exports = { authMiddleware, generateToken, JWT_SECRET };
