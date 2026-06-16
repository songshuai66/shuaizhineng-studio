// 工作室版数据库清理
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'smarthome.db');
const db = new Database(dbPath);

const TABLES_TO_DROP = [
  'feature_flags',
  'field_role_permissions',
  'permission_defs',
  'user_roles',
  'roles',
  'departments',
  'subscriptions',
  'license_keys',
  'platforms',
  'tenant_ai_keys',
  'scrape_history',
  'schema_migrations',
  'user_sessions',
  'design_operation_logs',
];

console.log('Studio DB Cleanup...');
for (const table of TABLES_TO_DROP) {
  try {
    db.exec(`DROP TABLE IF EXISTS ${table}`);
    console.log(`  DROP ${table}`);
  } catch (e) {
    console.log(`  SKIP ${table}: ${e.message}`);
  }
}
console.log('Done.');
db.close();
