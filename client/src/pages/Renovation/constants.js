export const QUOTE_MODES = ['套餐', '半包', '全包'];
export const MODE_COLORS = { '套餐': 'green', '半包': 'orange', '全包': 'blue' };

export const CONSTRUCTION_CATEGORIES = ['拆除改造', '水电改造', '泥瓦工程', '木工工程', '油漆工程', '安装工程', '其他'];

export const UNITS = ['㎡', 'm', '项', '点位', '个', '套', '桶', '卷'];

export const QUOTE_STATUS = ['草稿', '已报价', '已签约'];
export const STATUS_COLORS = { '草稿': 'default', '已报价': 'processing', '已签约': 'success' };

export const FEE_APPLIES_TO = ['施工', '主材', '总计'];

export const MATERIAL_CATEGORIES = ['地砖', '墙砖', '地板', '电线', '水管', '防水', '腻子', '乳胶漆', '吊顶', '橱柜', '卫浴', '五金', '辅材', '其他'];

export const CALC_METHODS = [
  { label: '手动输入', value: 'manual' },
  { label: '地面面积', value: 'ground_area' },
  { label: '墙面面积', value: 'wall_area' },
  { label: '顶面面积', value: 'ceiling_area' },
];

export const DRAWING_TYPES = ['平面布局图', '设计方案', '施工图纸'];

export const PLAN_STATUS = ['设计中', '已确认', '已归档'];

export const EXPORT_GROUP_BY = [
  { label: '按房间分组', value: 'room' },
  { label: '按施工类别', value: 'category' },
];

export const DEFAULT_ROOMS = [
  { name: '客厅', ground_area: 0, wall_area: 0, ceiling_area: 0 },
  { name: '主卧', ground_area: 0, wall_area: 0, ceiling_area: 0 },
  { name: '次卧', ground_area: 0, wall_area: 0, ceiling_area: 0 },
  { name: '厨房', ground_area: 0, wall_area: 0, ceiling_area: 0 },
  { name: '卫生间', ground_area: 0, wall_area: 0, ceiling_area: 0 },
];
