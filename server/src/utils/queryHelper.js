/**
 * 数据范围查询助手
 * 
 * 用法：
 *   const { applyDataScope } = require('../utils/queryHelper');
 *   const { sql, params } = applyDataScope(req, 'SELECT * FROM customers', []);
 *   const rows = db.prepare(sql).all(...params);
 * 
 * 前置条件：路由需先调用 createDataScopeFilter 中间件，
 *           它会注入 req.scopeWhere 和 req.scopeParams。
 */

/**
 * 将数据范围过滤条件注入 SQL
 * @param {Object} req - Express req（需已含 scopeWhere/scopeParams）
 * @param {string} baseSql - 基础 SQL
 * @param {Array} baseParams - 基础 SQL 的参数
 * @param {Object} options
 * @param {string} options.creatorField - 创建人字段，默认 'created_by'
 * @param {string} options.tableAlias - 表别名（如 'c', 'p'）
 * @returns {{ sql: string, params: Array }}
 */
function applyDataScope(req, baseSql, baseParams = [], options = {}) {
  const scopeWhere = req.scopeWhere;
  const scopeParams = req.scopeParams || [];

  // 没有数据范围限制或 dataScope=all → 不注入
  if (!scopeWhere) {
    return { sql: baseSql, params: baseParams };
  }

  // 注入 scopeWhere：在 WHERE 后追加，或在 ORDER BY/GROUP BY/LIMIT 之前插入
  let sql = baseSql.trim();
  const orderIdx = sql.search(/\bORDER\s+BY\b/i);
  const groupIdx = sql.search(/\bGROUP\s+BY\b/i);
  const limitIdx = sql.search(/\bLIMIT\b/i);
  
  // 找到第一个需要插入位置的关键词
  const insertIdx = Math.min(
    orderIdx > 0 ? orderIdx : Infinity,
    groupIdx > 0 ? groupIdx : Infinity,
    limitIdx > 0 ? limitIdx : Infinity
  );

  if (sql.match(/\bWHERE\b/i)) {
    // 已有 WHERE → AND 追加
    if (insertIdx < Infinity) {
      sql = sql.slice(0, insertIdx) + ` AND ${scopeWhere} ` + sql.slice(insertIdx);
    } else {
      sql += ` AND ${scopeWhere}`;
    }
  } else {
    // 无 WHERE → 新建 WHERE 子句
    if (insertIdx < Infinity) {
      sql = sql.slice(0, insertIdx) + ` WHERE ${scopeWhere} ` + sql.slice(insertIdx);
    } else {
      sql += ` WHERE ${scopeWhere}`;
    }
  }

  return {
    sql,
    params: [...baseParams, ...scopeParams],
  };
}

module.exports = { applyDataScope };
