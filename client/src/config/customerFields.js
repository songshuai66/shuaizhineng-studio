/**
 * 客户字段公共配置与工具函数
 * 字段定义统一由 /customer-field-configs API 管理，此模块仅保留显示/排序/解析等工具
 */

/** 核心默认可见字段集合，列表页无配置时默认显示 */
export const CORE_VISIBLE_KEYS = new Set([
  'index', 'name', 'phone',
  'follow_status', 'last_follow_time',
  'community', 'house_number', 'address', 'business_category',
  'created_at', 'creator_name',
  'attachments', 'customer_manager_name',
]);

/**
 * 读取指定页面的显示配置（字段显示/搜索开关）
 */
export function getDisplayConfig(pageKey) {
  try {
    const raw = localStorage.getItem(`display_config_${pageKey}`);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

// 已硬编码的静态字段 key，动态字段跳过这些
export const STATIC_FIELD_KEYS = [
  'name', 'phone',
  'follow_status',
  'customer_demand',
  'creator_name', 'customer_manager_name', 'customer_manager_id',
];

// 新增客户弹窗中强制显示、不可关闭的字段
export const FORM_REQUIRED_FIELD_KEYS = new Set([
  'name', 'phone', 'community', 'house_number', 'address',
  'customer_demand', 'business_category', 'attachments',
]);

/**
 * 根据显示设置中的排序和显隐开关，重排 columns 数组
 * @param {Array} columns - 原始 columns 定义
 * @param {Object} displayConfig - 显示配置 { [fieldKey]: { display, search } }
 * @param {string} pageKey - 页面标识，用于读取排序
 * @param {Object} options - { fixedStart: ['id'], fixedEnd: [], fieldLabels: { fieldKey: '标签名' } }
 */
export function applyDisplayOrder(columns, displayConfig, pageKey, options = {}) {
  const fixedStart = options.fixedStart || [];
  const fixedEnd = options.fixedEnd || [];
  const fieldLabels = options.fieldLabels || {};
  const SYSTEM_FALLBACK_KEYS = [];

  const CORE_VISIBLE = new Set([...CORE_VISIBLE_KEYS, 'action']);

  function isDefaultVisible(key) {
    return CORE_VISIBLE.has(key);
  }

  let orderKeys = [];
  try {
    const raw = localStorage.getItem(`display_order_${pageKey}`);
    if (raw) orderKeys = JSON.parse(raw);
  } catch {}

  function getTitleText(title) {
    if (typeof title === 'string') return title;
    if (title && typeof title === 'object' && title.props) {
      const children = title.props.children;
      if (typeof children === 'string') return children;
      if (Array.isArray(children)) {
        const textParts = children.filter(c => typeof c === 'string');
        if (textParts.length > 0) return textParts.join('');
      }
    }
    return null;
  }

  const colByDataIndex = {};
  const colByKey = {};
  columns.forEach(col => {
    if (col.dataIndex) colByDataIndex[col.dataIndex] = col;
    if (col.key) colByKey[col.key] = col;
  });

  function findCol(id) {
    return colByDataIndex[id] || colByKey[id];
  }

  function colId(col) {
    return col.dataIndex || col.key;
  }

  const FIELD_WIDTHS = { '地址': 300, community: 140, '户号': 100 };

  function makeDefaultCol(key, label) {
    return { title: label, dataIndex: key, key, width: FIELD_WIDTHS[key] || 120, ellipsis: true, render: (val) => val != null ? String(val) : '-' };
  }

  const result = [];
  const used = new Set();

  fixedStart.forEach(key => {
    const col = findCol(key);
    if (col) { result.push(col); used.add(colId(col)); }
  });

  if (orderKeys.length > 0) {
    orderKeys.forEach(key => {
      if (used.has(key)) return;
      const cfg = displayConfig[key];
      if (cfg ? cfg.display === false : !isDefaultVisible(key)) return;
      let col = colByDataIndex[key];
      if (!col && fieldLabels[key]) {
        const existingCol = columns.find(c => {
          if (!c.dataIndex || used.has(colId(c))) return false;
          return getTitleText(c.title) === fieldLabels[key];
        });
        if (existingCol) {
          col = existingCol;
          used.add(colId(existingCol));
        } else {
          col = makeDefaultCol(key, fieldLabels[key]);
        }
      }
      if (col) { result.push(col); used.add(key); }
    });
  } else {
    columns.forEach(col => {
      if (!col.dataIndex) return;
      if (used.has(col.dataIndex)) return;
      if (SYSTEM_FALLBACK_KEYS.includes(col.dataIndex)) return;
      const cfg = displayConfig[col.dataIndex];
      if (cfg ? cfg.display === false : !isDefaultVisible(col.dataIndex)) return;

      result.push(col);
      used.add(col.dataIndex);
    });
  }

  columns.forEach(col => {
    if (!col.dataIndex) return;
    if (used.has(col.dataIndex)) return;
    if (SYSTEM_FALLBACK_KEYS.includes(col.dataIndex)) return;
    const cfg = displayConfig[col.dataIndex];
    if (orderKeys.length > 0 && !cfg) return;
    if (cfg ? cfg.display === false : !isDefaultVisible(col.dataIndex)) return;

    result.push(col);
    used.add(col.dataIndex);
  });

  SYSTEM_FALLBACK_KEYS.forEach(key => {
    if (colByDataIndex[key] && !used.has(key)) { result.push(colByDataIndex[key]); used.add(key); }
  });

  fixedEnd.forEach(key => {
    const col = findCol(key);
    if (col && !used.has(colId(col))) { result.push(col); used.add(colId(col)); }
  });
  columns.forEach(col => {
    if (!col.dataIndex && !used.has(colId(col))) {
      result.push(col);
    }
  });

  return result;
}

// 需要隐藏房屋额外信息的项目类别
export const HOUSE_INFO_HIDDEN_LINES = ['全屋智能', '智能设计', '智能硬件'];

/**
 * 判断字段在指定页面是否可搜索
 */
export function isFieldSearchable(key, getDisplayConfigNow) {
  const c = getDisplayConfigNow()[key];
  // 只看设置页的"可搜索"开关：明确开了(true)就显示，否则不显示
  if (c) return c.search === true;
  return false;
}

/**
 * 解析 record.ext_data 并合并到新对象中
 */
export function parseExtData(record) {
  const result = { ...record };
  if (record.ext_data) {
    try {
      const ext = typeof record.ext_data === 'string' ? JSON.parse(record.ext_data) : record.ext_data;
      Object.assign(result, ext);
    } catch {}
  }
  return result;
}

// 默认业务线
export const DEFAULT_BUSINESS_CATEGORY = '智能整装';

/**
 * 跟进状态 — 固定6个值，不可修改，不可通过字典/模板编辑。
 * 后端排序和超时逻辑也硬编码了这6个值，两边需保持一致。
 */
export const FOLLOW_STATUSES = [
  { name: '未跟进',   color: '#8c8c8c', sortOrder: 1 },
  { name: '跟进超时', color: '#faad14', sortOrder: 2 },
  { name: '跟进中',   color: '#1677ff', sortOrder: 3 },
  { name: '暂停中',   color: '#722ed1', sortOrder: 4 },
  { name: '已成交',   color: '#52c41a', sortOrder: 5 },
  { name: '已丢单',   color: '#ff4d4f', sortOrder: 6 },
];

/** 跟进状态名 → 颜色映射（从 FOLLOW_STATUSES 派生） */
export const FOLLOW_STATUS_COLOR_MAP = Object.fromEntries(
  FOLLOW_STATUSES.map(s => [s.name, s.color])
);

/** 解析 filter_options / options 字段（可能是 JSON 字符串或数组） */
export function parseFieldOptions(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : []; } catch { return []; }
  }
  return [];
}
