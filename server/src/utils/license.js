// ⚠️ DEPRECATED: License 管理已迁移到管理后台 (shuaizhineng-admin)
// 本文件保留仅用于向后兼容，二期将移除
// server/src/utils/license.js
const crypto = require('crypto');

// 生成 License Key：前缀 + 随机字符串
function generateLicenseKey(tier) {
  const prefix = { personal: 'P', team: 'T', enterprise: 'E' }[tier] || 'X';
  const randomPart = crypto.randomBytes(12).toString('hex').toUpperCase();
  return `${prefix}-${randomPart.slice(0, 8)}-${randomPart.slice(8, 16)}-${randomPart.slice(16, 24)}`;
}

// 哈希 License Key（存储时只存哈希）
function hashLicenseKey(key) {
  return crypto.createHash('sha256').update(key).digest('hex');
}

// 验证激活：检查 key 是否存在、未使用、未被吊销
function validateActivation(db, key) {
  const keyHash = hashLicenseKey(key);
  const license = db.prepare('SELECT * FROM license_keys WHERE key_hash = ?').get(keyHash);
  if (!license) {
    return { valid: false, reason: '无效的 License Key' };
  }
  if (license.status === 'activated') {
    return { valid: false, reason: '该 License Key 已被激活' };
  }
  if (license.status === 'revoked') {
    return { valid: false, reason: '该 License Key 已被吊销' };
  }
  return { valid: true, license };
}

// 检查订阅状态
function checkSubscription(db, tenantId) {
  const sub = db.prepare('SELECT * FROM subscriptions WHERE tenant_id = ?').get(tenantId);
  if (!sub) {
    return { active: false, reason: '未找到订阅记录' };
  }
  if (sub.status === 'suspended') {
    return { active: false, reason: '订阅已被暂停' };
  }
  if (sub.expires_at) {
    const now = new Date();
    const expires = new Date(sub.expires_at);
    if (expires < now) {
      return { active: false, reason: '订阅已过期' };
    }
  }
  return { active: true, subscription: sub };
}

module.exports = { generateLicenseKey, hashLicenseKey, validateActivation, checkSubscription };
