/**
 * 根据客户信息自动生成方案/报价标题
 * 格式：小区-户号-姓府 智能报价 / 小区-户号-姓府 设计方案
 * @param {Object} customer - 客户对象（含 name, ext_data 等）
 * @param {'design'|'quote'} moduleType - 模块类型
 * @returns {string}
 */
export function generateDesignTitle(customer, moduleType) {
  const suffix = moduleType === 'design' ? '设计方案' : '智能报价';
  const surname = (customer.name || '').charAt(0);

  let ext = {};
  try {
    ext = typeof customer.ext_data === 'string'
      ? JSON.parse(customer.ext_data)
      : (customer.ext_data || {});
  } catch {}

  const estate = customer.estate_name || ext.estate_name || customer.community || ext.community || ext.小区 || customer.store || customer.area || '';
  const house = customer.house_number || ext.house_number || ext.door_number || ext.户号 || ext.detail_address || '';

  const owner = surname ? surname + '府' : '';
  const parts = [estate, house, owner].filter(Boolean);

  if (parts.length === 0) {
    const date = new Date().toISOString().slice(0, 10);
    return suffix + '_' + date;
  }

  return parts.join('') + ' ' + suffix;
}
