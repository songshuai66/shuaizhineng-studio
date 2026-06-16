/**
 * 客户字段页面默认配置 — 新租户首次进入设置时的初始值
 * 数据来源：已验证的客户池/我的客户/新增客户三页的最优展示状态
 * 优先级：localStorage > 此默认值 > API sort_order > 系统 fallback
 */

/** 系统字段清单 — 新增字段在此注册，前端自动写入 DB。CustomerSettings 的 SYSTEM_LOCKED_FIELDS 据此生成 */
export const SYSTEM_FIELD_MANIFEST = [
  { field_key: 'name', name: '客户姓名', section: '基本信息' },
  { field_key: 'phone', name: '电话', section: '基本信息' },
  { field_key: 'business_category', name: '业务类别', section: '基本信息' },
  { field_key: 'community', name: '小区', section: '房屋信息' },
  { field_key: 'house_number', name: '户号', section: '房屋信息' },
  { field_key: 'address', name: '地址', section: '房屋信息' },
  { field_key: 'follow_status', name: '跟进状态', section: '状态信息' },
  { field_key: 'lost_reason', name: '丢单原因', section: '状态信息' },
  { field_key: 'service_status', name: '服务状态', section: '状态信息' },
  { field_key: 'customer_manager_id', name: '客户经理', section: '基本信息' },
  { field_key: 'last_manager_name', name: '最近客户经理', section: '基本信息' },
  { field_key: 'creator_name', name: '创建者', section: '基本信息' },
  { field_key: 'customer_demand', name: '客户需求', section: '拓展信息' },
  { field_key: 'attachments', name: '附件上传', section: '拓展信息' },
  { field_key: 'created_at', name: '创建时间', section: '列表' },
  { field_key: 'last_follow_time', name: '上次跟进时间', section: '列表' },
  { field_key: 'updated_at', name: '更新时间', section: '列表' },
];

/** 三个页面的默认字段排列顺序（按 field_key） */
export const DEFAULT_PAGE_ORDER = {
  customer_pool: [
    'name',
    'phone',
    'house_number',
    'community',
    'address',
    'business_category',
    'updated_at',
    'creator_name',
    'created_at',
    'follow_status',
    'last_follow_time',
    'last_manager_name',
    'customer_manager_name',
    'lost_reason',
    'service_status',
    'customer_demand',
    'attachments',
  ],
  my_customers: [
    'name',
    'phone',
    'follow_status',
    'last_follow_time',
    'house_number',
    'community',
    'address',
    'business_category',
    'attachments',
    'customer_manager_name',
    'last_manager_name',
    'creator_name',
    'lost_reason',
    'service_status',
    'customer_demand',
    'created_at',
    'updated_at',
  ],
  add_customer: [
    'house_number',
    'community',
    'address',
    'name',
    'phone',
    'business_category',
    'follow_status',
    'customer_demand',
    'attachments',
  ],
};

/** 三个页面的默认显示/可搜索开关（仅记录与系统默认不一致的字段） */
export const DEFAULT_PAGE_CONFIG = {
  customer_pool: {
    community:       { display: true,  search: false },
    house_number:    { display: true,  search: false },
    address:         { display: true,  search: false },
    name:            { display: true,  search: true  },
    phone:           { display: true,  search: true  },
    creator_name:    { display: true,  search: false },
    follow_status:   { display: true,  search: true  },
    attachments:     { display: false, search: false },
    created_at:      { display: true,  search: false },
    last_follow_time:{ display: true,  search: true  },
    last_manager_name:{ display: true,  search: false },
    updated_at:      { display: true,  search: false },
  },
  my_customers: {
    house_number:         { display: true,  search: false },
    community:            { display: true,  search: false },
    creator_name:         { display: false, search: false },
    created_at:           { display: false, search: false },
    attachments:          { display: true,  search: false },
    last_follow_time:     { display: true,  search: true  },
    last_manager_name:    { display: true,  search: false },
  },
  add_customer: {
    business_category: { display: true,  search: false },
  },
};
