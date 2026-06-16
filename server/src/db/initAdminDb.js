const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

function initAdminDb(dbPath) {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 注册 bjnow() 函数：返回北京时间字符串
  db.function('bjnow', () => {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  });

  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      db_path TEXT NOT NULL,
      status INTEGER DEFAULT 1,
      plan TEXT DEFAULT 'personal',
      expired_at DATETIME,
      created_at DATETIME DEFAULT (bjnow()),
      updated_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER REFERENCES tenants(id),
      license_key TEXT UNIQUE NOT NULL,
      max_devices INTEGER DEFAULT 5,
      activated_at DATETIME,
      revoked_at DATETIME,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS master_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      unit TEXT DEFAULT '个',
      source_tenant_id INTEGER,
      specs TEXT,
      image_url TEXT,
      download_count INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (bjnow()),
      updated_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS product_syncs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER REFERENCES tenants(id),
      master_product_id INTEGER REFERENCES master_products(id),
      synced_at DATETIME DEFAULT (bjnow()),
      synced_version TEXT DEFAULT '1.0'
    );

    CREATE TABLE IF NOT EXISTS master_resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER,
      file_type TEXT,
      thumbnail TEXT,
      description TEXT,
      version TEXT DEFAULT '1.0',
      download_count INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS resource_downloads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER REFERENCES tenants(id),
      resource_id INTEGER REFERENCES master_resources(id),
      downloaded_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS ai_tools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      tool_key TEXT UNIQUE NOT NULL,
      provider TEXT NOT NULL,
      model TEXT,
      api_config TEXT,
      allow_byok INTEGER DEFAULT 1,
      rate_limit INTEGER DEFAULT 100,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS tenant_ai_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER REFERENCES tenants(id),
      tool_key TEXT NOT NULL,
      api_key TEXT NOT NULL,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT (bjnow()),
      updated_at DATETIME DEFAULT (bjnow()),
      UNIQUE(tenant_id, tool_key)
    );

    CREATE TABLE IF NOT EXISTS ai_call_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER REFERENCES tenants(id),
      tool_key TEXT,
      key_source TEXT DEFAULT 'platform',
      tokens_in INTEGER,
      tokens_out INTEGER,
      duration_ms INTEGER,
      cost REAL,
      status TEXT,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      totp_secret TEXT,
      totp_enabled INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      last_login DATETIME,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER REFERENCES admin_users(id),
      action TEXT NOT NULL,
      target_type TEXT,
      target_id INTEGER,
      detail TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      ip_address TEXT,
      success INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (bjnow())
    );

    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT (bjnow())
    );
  `);

  // 创建默认超级管理员（admin / admin123）
  const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get('admin');
  if (!existing) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO admin_users (username, password) VALUES (?, ?)').run('admin', hash);
    console.log('Default admin user created: admin / admin123');
  }

  return db;
}

module.exports = { initAdminDb };
