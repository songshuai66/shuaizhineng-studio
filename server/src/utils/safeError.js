/**
 * 安全错误信息脱敏
 * 生产环境不暴露内部错误详情，防止泄露数据库结构等信息
 */
function safeError(err) {
  if (process.env.NODE_ENV === 'development') {
    return err.message || String(err);
  }
  return '服务器内部错误，请稍后重试';
}

module.exports = { safeError };
