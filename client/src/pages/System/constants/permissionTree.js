const PERMISSION_TREE = [
  {
    title: '工作台', key: 'dashboard', children: [
      { title: '查看工作台', key: 'dashboard:view' },
    ]
  },
  {
    title: '客户管理', key: 'customers', children: [
      { title: '客户池', key: 'customers:pool' },
      { title: '我的客户', key: 'customers:my' },
      { title: '跟进客户', key: 'customers:follow-up' },
      { title: '成交客户', key: 'customers:deal' },

      { title: '客户设置', key: 'customers:settings' },
      { title: '新增客户', key: 'customers:add' },
      { title: '编辑客户', key: 'customers:edit' },
      { title: '删除客户', key: 'customers:delete' },
      { title: '导出客户', key: 'customers:export' },
    ]
  },
  {
    title: '方案管理', key: 'designs', children: [
      { title: '快速报价', key: 'designs:quick-quote' },
      { title: '方案设计', key: 'designs:list' },
      { title: '我的方案', key: 'designs:my' },
      { title: '模板管理', key: 'designs:templates' },
      { title: '成本核算', key: 'designs:cost' },
      { title: '配单配置', key: 'designs:config' },
      { title: '新增方案', key: 'designs:add' },
      { title: '编辑方案', key: 'designs:edit' },
    ]
  },
  {
    title: '项目管理', key: 'projects', children: [
      { title: '项目类别', key: 'projects:categories' },
      { title: '巡检模板', key: 'projects:inspection-templates' },
      { title: '项目列表', key: 'projects:list' },
      { title: '施工进度', key: 'projects:schedule' },
      { title: '成本支出', key: 'projects:expenses' },
      { title: '项目看板', key: 'projects:kanban' },
      { title: '项目分类', key: 'projects:categories' },
      { title: '新增项目', key: 'projects:add' },
      { title: '编辑项目', key: 'projects:edit' },
      { title: '删除项目', key: 'projects:delete' },
      { title: '审批项目', key: 'projects:approve' },
    ]
  },
  {
    title: '产品管理', key: 'products', children: [
      { title: '产品清单', key: 'products:list' },
      { title: '产品分类', key: 'products:categories' },
      { title: '品牌库', key: 'products:brands' },
      { title: '新增产品', key: 'products:add' },
      { title: '编辑产品', key: 'products:edit' },
    ]
  },
  {
    title: '库存管理', key: 'inventory', children: [
      { title: '仓库管理', key: 'inventory:warehouses' },
      { title: '产品入库', key: 'inventory:stock-in' },
      { title: '产品出库', key: 'inventory:stock-out' },
      { title: '我的库存', key: 'inventory:my-stock' },
      { title: '出入库记录', key: 'inventory:movements' },
    ]
  },
  {
    title: '采购管理', key: 'purchasing', children: [
      { title: '采购单', key: 'purchasing:orders' },
      { title: '供应商管理', key: 'purchasing:suppliers' },
      { title: '新增采购', key: 'purchasing:add' },
      { title: '审批采购', key: 'purchasing:approve' },
    ]
  },
  {
    title: '售后管理', key: 'service', children: [
      { title: '售后工单', key: 'service:list' },
      { title: '服务模板', key: 'service:templates' },
      { title: '新增工单', key: 'service:add' },
      { title: '分配工单', key: 'service:assign' },
    ]
  },
  {
    title: '电子合同', key: 'contracts', children: [
      { title: '电子印章', key: 'contracts:seals' },
      { title: '合同模板', key: 'contracts:templates' },
      { title: '电子合同', key: 'contracts:list' },
      { title: '新增合同', key: 'contracts:add' },
      { title: '审批合同', key: 'contracts:approve' },
    ]
  },
  {
    title: '财务管理', key: 'finance', children: [
      { title: '项目收支', key: 'finance:project' },
      { title: '日常收支', key: 'finance:daily' },
      { title: '资金流水', key: 'finance:flow' },
      { title: '账户管理', key: 'finance:accounts' },
      { title: '新增流水', key: 'finance:add' },
      { title: '审批流水', key: 'finance:approve' },
    ]
  },
  {
    title: '数据统计', key: 'statistics', children: [
      { title: '客户统计', key: 'statistics:customers' },
      { title: '签约统计', key: 'statistics:contracts' },
      { title: '采购统计', key: 'statistics:purchasing' },
      { title: '库存统计', key: 'statistics:inventory' },
      { title: '售后统计', key: 'statistics:service' },
    ]
  },
  {
    title: '系统管理', key: 'system', children: [
      { title: '角色管理', key: 'system:roles' },
      { title: '部门管理', key: 'system:departments' },
      { title: '用户管理', key: 'system:users' },
    ]
  },
];

const DATA_SCOPE_OPTIONS = [
  { label: '全部数据', value: 'all', color: 'red' },
  { label: '本部门数据', value: 'department', color: 'orange' },
  { label: '仅本人数据', value: 'self', color: 'blue' },
  { label: '本部门及下属', value: 'department_and_sub', color: 'green' },
];

const FIELD_VISIBILITY_KEYS = [
  { key: 'creator_name', label: '创建者' },
  { key: 'sales_advisor_name', label: '销售顾问' },
  { key: 'project_manager_name', label: '项目经理' },
  { key: 'phone', label: '手机号码' },
  { key: 'source', label: '客户来源' },
];

function getAllKeys(tree) {
  const keys = [];
  function walk(nodes) {
    nodes.forEach(n => {
      keys.push(n.key);
      if (n.children) walk(n.children);
    });
  }
  walk(tree);
  return keys;
}

function migratePermissions(oldPerm) {
  if (!oldPerm) return [];
  if (typeof oldPerm === 'string') {
    try { oldPerm = JSON.parse(oldPerm); } catch { return []; }
  }
  if (Array.isArray(oldPerm)) return oldPerm;

  const result = [];
  if (oldPerm.pages) {
    oldPerm.pages.forEach(page => {
      result.push(page);
      if (oldPerm.buttons) {
        oldPerm.buttons.forEach(btn => result.push(`${page}:${btn}`));
      }
    });
  }
  return result;
}

export { PERMISSION_TREE, DATA_SCOPE_OPTIONS, FIELD_VISIBILITY_KEYS, getAllKeys, migratePermissions };
