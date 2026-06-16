export const statusConfig = {
  '待启动': { color: 'default', bg: '#fafafa', borderColor: '#d9d9d9' },
  '进行中': { color: 'processing', bg: '#e8f4fd', borderColor: '#007AFF' },
  '暂停中': { color: 'warning', bg: '#fff7e6', borderColor: '#fa8c16' },
  '已超时': { color: 'error', bg: '#fff2f0', borderColor: '#ff4d4f' },
  '已完工': { color: 'success', bg: '#f6ffed', borderColor: '#52c41a' },
  '已验收': { color: 'green', bg: '#f6ffed', borderColor: '#389e0d' },
  '已结算': { color: 'blue', bg: '#e8f4fd', borderColor: '#0055cc' },
};

export const statusColors = {
  '待启动': 'default', '进行中': 'processing', '暂停中': 'warning',
  '已超时': 'error', '已完工': 'success', '已验收': 'green',
  '已结算': 'blue', '已暂停': 'warning',
};

export const statuses = ['待启动', '进行中', '暂停中', '已超时', '已完工', '已验收', '已结算'];

export const allStatuses = ['待启动', '进行中', '暂停中', '已完工', '已验收', '已结算'];

export const EXPENSE_CATEGORIES = ['人工费', '材料费', '设备采购', '运输费', '外包费', '差旅费', '其他'];
