import { Table, Button, Input, Select, InputNumber, Tooltip, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { CONSTRUCTION_CATEGORIES, UNITS, CALC_METHODS } from '../constants';

export default function QuoteItemsTable({ items, onAdd, onRemove, onUpdate, showMaterialCol = true, rooms = [] }) {
  const columns = [
    { title: '#', width: 40, render: (_, __, i) => i + 1, align: 'center' },
  ];

  if (rooms.length > 0) {
    columns.push(
      { title: '房间', dataIndex: 'room_id', width: 80, align: 'center',
        render: (v, r) => (
          <Select size="small" value={v || undefined} style={{ width: 70 }} allowClear placeholder="全部"
            options={rooms.map(rm => ({ label: rm.name, value: rm._key || rm.id }))}
            onChange={val => onUpdate(r.id, 'room_id', val)} />
        )},
    );
  }

  columns.push(
    { title: <span data-dev="装修 > 明细 > 字段 | category">施工阶段</span>, dataIndex: 'category', width: 100,
      render: (v, r) => (
        <Select size="small" value={v} onChange={val => onUpdate(r.id, 'category', val)} style={{ width: 90 }}
          options={CONSTRUCTION_CATEGORIES.map(c => ({ label: c, value: c }))} data-dev="装修 > 明细 > 编辑 > 阶段 | category" />
      )},
    { title: <span data-dev="装修 > 明细 > 字段 | name">项目名称</span>, dataIndex: 'name',
      render: (v, r) => <Input size="small" value={v} onChange={e => onUpdate(r.id, 'name', e.target.value)} data-dev="装修 > 明细 > 编辑 > 名称 | name" /> },
    { title: <span data-dev="装修 > 明细 > 字段 | unit">单位</span>, dataIndex: 'unit', width: 70, align: 'center',
      render: (v, r) => <Select size="small" value={v} onChange={val => onUpdate(r.id, 'unit', val)} style={{ width: 60 }}
        options={UNITS.map(u => ({ label: u, value: u }))} /> },
    { title: <span data-dev="装修 > 明细 > 字段 | quantity">数量</span>, dataIndex: 'quantity', width: 80, align: 'center',
      render: (v, r) => <InputNumber size="small" value={v} min={0} onChange={val => onUpdate(r.id, 'quantity', val)} style={{ width: 70 }} /> },
    { title: '计算方式', dataIndex: 'calc_method', width: 105, align: 'center',
      render: (v, r) => (
        <Select size="small" value={v || 'manual'} style={{ width: 95 }}
          onChange={val => onUpdate(r.id, 'calc_method', val)}
          options={CALC_METHODS} />
      )},
    { title: <span data-dev="装修 > 明细 > 字段 | sale_price">对外单价</span>, dataIndex: 'sale_unit_price', width: 85, align: 'center',
      render: (v, r) => <InputNumber size="small" value={v} min={0} prefix="¥" onChange={val => onUpdate(r.id, 'sale_unit_price', val)} style={{ width: 80 }} /> },
  );

  if (showMaterialCol) {
    columns.push(
      { title: '规格', dataIndex: 'spec_name', width: 80, align: 'center',
        render: (v, r) => <Input size="small" value={v} onChange={e => onUpdate(r.id, 'spec_name', e.target.value)} placeholder={r.name || '可选'} /> },
      { title: <span data-dev="装修 > 明细 > 字段 | brand_model">品牌型号规格</span>, dataIndex: 'material_brand_model', width: 140,
        render: (v, r) => <Input size="small" value={v} onChange={e => onUpdate(r.id, 'material_brand_model', e.target.value)} placeholder="品牌/型号/规格" /> },
    );
  }

  columns.push(
    { title: '小计', width: 90, align: 'center',
      render: (_, r) => `¥${(r.quantity * (r.sale_unit_price || 0)).toLocaleString()}` },
    { title: <span data-dev="装修 > 明细 > 字段 | craft">工艺要求</span>, dataIndex: 'craft_requirement', width: 140,
      render: (v, r) => <Input size="small" value={v} onChange={e => onUpdate(r.id, 'craft_requirement', e.target.value)} placeholder="施工工艺要求" /> },
    { title: '操作', width: 60, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Popconfirm title="确定删除？" onConfirm={() => onRemove(r.id)}>
          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      )},
  );

  const summaryColSpan = (rooms.length > 0 ? 1 : 0) + 7 + (showMaterialCol ? 2 : 0);

  return (
    <div>
      <Tooltip title="添加行">
        <Button type="dashed" icon={<PlusOutlined />} onClick={() => onAdd()} block style={{ marginBottom: 8 }}>
          添加施工项目
        </Button>
      </Tooltip>
      <Table dataSource={items} columns={columns} rowKey="id" pagination={false} size="small" scroll={{ x: 1100 }}
        summary={() => {
          const sub = items.reduce((s, i) => s + (i.quantity || 0) * (i.sale_unit_price || 0), 0);
          return (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={summaryColSpan} align="right"><strong>施工小计：</strong></Table.Summary.Cell>
              <Table.Summary.Cell index={1} colSpan={3}><strong>¥{sub.toLocaleString()}</strong></Table.Summary.Cell>
            </Table.Summary.Row>
          );
        }}
      />
    </div>
  );
}
