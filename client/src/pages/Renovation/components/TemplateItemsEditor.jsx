import { Table, Button, Input, Select, InputNumber, Switch, Space, Popconfirm, Tag, Tooltip } from 'antd';
import { PlusOutlined, DeleteOutlined, DownOutlined, RightOutlined } from '@ant-design/icons';
import { CONSTRUCTION_CATEGORIES, UNITS } from '../constants';

const UPGRADE_PRICE_TYPES = [
  { label: '免费赠送', value: 'free' },
  { label: '按单位加价', value: 'per_unit' },
  { label: '单项加价', value: 'per_item' },
];

let idCounter = 0;
const genId = () => `tpl_${++idCounter}_${Date.now()}`;

export default function TemplateItemsEditor({ items = [], onChange }) {
  if (!Array.isArray(items)) return null;

  const addItem = (isMaterial) => {
    const newItem = {
      _key: genId(),
      name: '',
      category: '',
      unit: isMaterial ? '个' : '项',
      brand: '',
      craft: '',
      is_material: isMaterial,
      sale_price: 0,
      cost_price: 0,
      sort_order: items.length,
      has_upgrade: false,
      upgrade_name: '',
      upgrade_desc: '',
      upgrade_quantity: 0,
      upgrade_price_type: '',
      upgrade_price: 0,
    };
    onChange([...items, newItem]);
  };

  const updateItem = (index, field, value) => {
    onChange(items.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const expandedRowRender = (record, index) => {
    if (!record.has_upgrade) return null;
    return (
      <div style={{ padding: '12px 24px', background: '#fafafa', borderRadius: 8, margin: '0 0 8px 0' }} data-dev="装修 > 套餐模版 > 升级配置 | upgrade-config">
        <div style={{ fontWeight: 500, marginBottom: 8, color: '#007AFF' }}>升级配置</div>
        <Space wrap size={12} align="start">
          <div>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#999' }}>升级名称</div>
            <Input size="small" value={record.upgrade_name} style={{ width: 150 }}
              onChange={e => updateItem(index, 'upgrade_name', e.target.value)} placeholder="如：升级为进口品牌"
              data-dev="装修 > 套餐模版 > 升级 > 名称 | upgrade_name" />
          </div>
          <div>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#999' }}>升级内容描述</div>
            <Input size="small" value={record.upgrade_desc} style={{ width: 200 }}
              onChange={e => updateItem(index, 'upgrade_desc', e.target.value)} placeholder="升级说明"
              data-dev="装修 > 套餐模版 > 升级 > 描述 | upgrade_desc" />
          </div>
          <div>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#999' }}>数量</div>
            <InputNumber size="small" value={record.upgrade_quantity} min={0} style={{ width: 80 }}
              onChange={val => updateItem(index, 'upgrade_quantity', val)}
              data-dev="装修 > 套餐模版 > 升级 > 数量 | upgrade_quantity" />
          </div>
          <div>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#999' }}>计价方式</div>
            <Select size="small" value={record.upgrade_price_type || undefined} style={{ width: 130 }} placeholder="选择计价方式"
              onChange={val => updateItem(index, 'upgrade_price_type', val)}
              options={UPGRADE_PRICE_TYPES}
              data-dev="装修 > 套餐模版 > 升级 > 计价方式 | upgrade_price_type" />
          </div>
          <div>
            <div style={{ marginBottom: 4, fontSize: 12, color: '#999' }}>升级价格</div>
            <InputNumber size="small" value={record.upgrade_price} min={0} prefix="¥" style={{ width: 120 }}
              onChange={val => updateItem(index, 'upgrade_price', val)}
              data-dev="装修 > 套餐模版 > 升级 > 价格 | upgrade_price" />
          </div>
        </Space>
      </div>
    );
  };

  const columns = [
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | sort_order">#</span>,
      width: 50, align: 'center',
      render: (_, __, i) => <span style={{ color: '#999' }}>{i + 1}</span>,
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | name">项目名称</span>,
      dataIndex: 'name', width: 140,
      render: (v, _, i) => (
        <Input size="small" value={v} onChange={e => updateItem(i, 'name', e.target.value)}
          placeholder="项目名称" data-dev="装修 > 套餐模版 > 编辑 > 名称 | name" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | category">施工阶段</span>,
      dataIndex: 'category', width: 110, align: 'center',
      render: (v, _, i) => (
        <Select size="small" value={v || undefined} onChange={val => updateItem(i, 'category', val)}
          style={{ width: 100 }} placeholder="选择" allowClear
          options={CONSTRUCTION_CATEGORIES.map(c => ({ label: c, value: c }))}
          data-dev="装修 > 套餐模版 > 编辑 > 阶段 | category" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | unit">单位</span>,
      dataIndex: 'unit', width: 70, align: 'center',
      render: (v, _, i) => (
        <Select size="small" value={v || undefined} onChange={val => updateItem(i, 'unit', val)}
          style={{ width: 60 }} options={UNITS.map(u => ({ label: u, value: u }))}
          data-dev="装修 > 套餐模版 > 编辑 > 单位 | unit" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | brand">品牌</span>,
      dataIndex: 'brand', width: 100, align: 'center',
      render: (v, _, i) => (
        <Input size="small" value={v} onChange={e => updateItem(i, 'brand', e.target.value)}
          placeholder="品牌" data-dev="装修 > 套餐模版 > 编辑 > 品牌 | brand" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | sale_price">对外单价（¥）</span>,
      dataIndex: 'sale_price', width: 110, align: 'center',
      render: (v, _, i) => (
        <InputNumber size="small" value={v || 0} min={0} prefix="¥"
          onChange={val => updateItem(i, 'sale_price', val)}
          style={{ width: 100 }}
          data-dev="装修 > 套餐模版 > 编辑 > 对外单价 | sale_price" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | cost_price">成本单价（¥）</span>,
      dataIndex: 'cost_price', width: 110, align: 'center',
      render: (v, _, i) => (
        <InputNumber size="small" value={v || 0} min={0} prefix="¥"
          onChange={val => updateItem(i, 'cost_price', val)}
          style={{ width: 100 }}
          data-dev="装修 > 套餐模版 > 编辑 > 成本单价 | cost_price" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | craft">工艺要求</span>,
      dataIndex: 'craft', width: 140,
      render: (v, _, i) => (
        <Input size="small" value={v} onChange={e => updateItem(i, 'craft', e.target.value)}
          placeholder="工艺/备注" data-dev="装修 > 套餐模版 > 编辑 > 工艺 | craft" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | is_material">主材</span>,
      dataIndex: 'is_material', width: 60, align: 'center',
      render: (v, _, i) => (
        <Switch size="small" checked={v} onChange={val => updateItem(i, 'is_material', val)}
          data-dev="装修 > 套餐模版 > 编辑 > 主材 | is_material" />
      ),
    },
    {
      title: <span data-dev="装修 > 套餐模版 > 字段 | has_upgrade">可升级</span>,
      dataIndex: 'has_upgrade', width: 70, align: 'center',
      render: (v, _, i) => (
        <Switch size="small" checked={v} onChange={val => updateItem(i, 'has_upgrade', val)}
          data-dev="装修 > 套餐模版 > 编辑 > 可升级 | has_upgrade" />
      ),
    },
    {
      title: '操作', width: 60, fixed: 'right', align: 'center',
      render: (_, __, i) => (
        <Popconfirm title="确定删除？" onConfirm={() => removeItem(i)}>
          <Tooltip title="删除">
            <Button type="text" size="small" danger icon={<DeleteOutlined />}
              data-dev="装修 > 套餐模版 > 操作 > 删除 | delete" />
          </Tooltip>
        </Popconfirm>
      ),
    },
  ];

  const upgradeItems = items
    .map((item, i) => ({ ...item, _origIndex: i }))
    .filter(item => item.has_upgrade);

  return (
    <div data-dev="装修 > 套餐模版 | template-items-editor">
      <div style={{ marginBottom: 8, display: 'flex', gap: 8 }}>
        <Button type="dashed" icon={<PlusOutlined />} onClick={() => addItem(false)}
          data-dev="装修 > 套餐模版 > 添加施工项目 | add-construction">
          添加施工项目
        </Button>
        <Button type="dashed" icon={<PlusOutlined />} onClick={() => addItem(true)}
          data-dev="装修 > 套餐模版 > 添加主材项目 | add-material">
          添加主材项目
        </Button>
      </div>

      <Table
        dataSource={items}
        columns={columns}
        rowKey="_key"
        pagination={false}
        size="small"
        scroll={{ x: 1000 }}
        expandable={{
          expandedRowRender,
          rowExpandable: (record) => record.has_upgrade,
          expandIcon: ({ expanded, onExpand, record }) =>
            record.has_upgrade ? (
              <span onClick={e => onExpand(record, e)} style={{ cursor: 'pointer', marginRight: 4 }}>
                {expanded ? <DownOutlined style={{ fontSize: 10 }} /> : <RightOutlined style={{ fontSize: 10 }} />}
              </span>
            ) : <span style={{ display: 'inline-block', width: 20 }} />,
        }}
        locale={{ emptyText: '暂无明细项，请点击下方按钮添加' }}
      />

      {upgradeItems.length > 0 && (
        <div style={{ marginTop: 16, padding: 12, background: '#fffbe6', borderRadius: 8, border: '1px solid #ffe58f' }}
          data-dev="装修 > 套餐模版 > 升级清单汇总 | upgrade-summary">
          <div style={{ fontWeight: 500, marginBottom: 8 }}>升级清单汇总</div>
          <Table
            dataSource={upgradeItems}
            rowKey="_key"
            pagination={false}
            size="small"
            columns={[
              { title: '升级名称', dataIndex: 'upgrade_name', align: 'center', render: v => v || '-' },
              { title: '关联项目', dataIndex: 'name', align: 'center', render: v => v || '-' },
              { title: '描述', dataIndex: 'upgrade_desc', align: 'center', render: v => v || '-' },
              { title: '数量', dataIndex: 'upgrade_quantity', width: 80, align: 'center' },
              {
                title: '计价方式', dataIndex: 'upgrade_price_type', width: 100, align: 'center',
                render: v => {
                  const found = UPGRADE_PRICE_TYPES.find(t => t.value === v);
                  return found ? found.label : (v || '-');
                },
              },
              {
                title: '价格', dataIndex: 'upgrade_price', width: 100, align: 'center',
                render: v => (v ? `¥${Number(v).toLocaleString()}` : '-'),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
