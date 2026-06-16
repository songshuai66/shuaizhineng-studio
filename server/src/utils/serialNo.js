/**
 * 生成业务单号：前缀 + YYYYMMDD + 3位序号
 * @param {object} db - better-sqlite3 shujuku实例
 * @param {string} table - 表名
 * @param {string} column - 单号列名
 * @param {string} prefix - 前缀（如 CT, ST, PO, FT, MV）
 */
function generateSerialNo(db, table, column, prefix) {
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const count = db.prepare(`SELECT COUNT(*) as c FROM ${table} WHERE ${column} LIKE ?`).get(`${prefix}${today}%`).c;
  return `${prefix}${today}${String(count + 1).padStart(3, '0')}`;
}

module.exports = { generateSerialNo };
