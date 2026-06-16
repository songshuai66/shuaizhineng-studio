export const SERVICE_TYPES = [
  { label: '系统调试', value: 'debugging' },
  { label: '上门调试', value: 'installation' },
  { label: '硬件故障', value: 'hardware' },
  { label: '装修售后', value: 'renovation' },
  { label: '退换货', value: 'return' },
];

export const SERVICE_TYPE_MAP = Object.fromEntries(SERVICE_TYPES.map(s => [s.value, s.label]));

export const PRIORITY_OPTIONS = ['紧急', '高', '普通', '低'];
export const PRIORITY_COLORS = { '紧急': 'red', '高': 'orange', '普通': 'blue', '低': 'default' };

export const STATUS_OPTIONS = ['待分配', '处理中', '待确认', '已完成', '已关闭'];
export const STATUS_COLORS = { '待分配': 'default', '处理中': 'processing', '待确认': 'warning', '已完成': 'success', '已关闭': 'default' };

export const CATEGORY_OPTIONS = ['安装调试', '维保维修', '使用指导', '巡检检查', '投诉处理', '其他'];

export const WARRANTY_SOURCES = [
  { label: '厂家质保', value: 'manufacturer' },
  { label: '我方质保', value: 'ours' },
  { label: '无质保', value: 'none' },
];

export const FEE_DECISIONS = [
  { label: '质保', value: 'warranty' },
  { label: '收费', value: 'charge' },
];

export const LOGISTICS_PAYERS = [
  { label: '客户自付', value: 'customer' },
  { label: '平台承担', value: 'platform' },
];

export const WARRANTY_CATEGORIES = [
  { label: '全屋智能系统', value: 'system' },
  { label: '灯具', value: 'lighting' },
  { label: '智能硬件', value: 'hardware' },
  { label: '窗帘电机', value: 'motor' },
];
