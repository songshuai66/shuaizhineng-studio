import { Table, Button, Input, InputNumber, Switch, Space, Tooltip, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

let specCounter = 0;
const genSpecId = () => `spec_${++specCounter}_${Date.now()}`;

export default function TemplateSpecEditor({ specs = [], onChange }) {
  const addSpec = () => {
    onChange([...specs, {
      _key: genSpecId(),
      spec_name: '',
      sale_price: 0,
      cost_price: 0,
      is_default: specs.length === 0 ? 1 : 0,
    }]);
  };

  const updateSpec = (index, field, value) => {
    const updated = specs.map((s, i) => i === index ? { ...s, [field]: value } : s);
    if (field === 'is_default' && value) {
      updated.forEach((s, i) => { if (i !== index) s.is_default = 0; });
    }
    onChange(updated);
  };

  const removeSpec = (index) => {
    onChange(specs.filter((_, i) => i !== index));
  };

  const columns = [
    { title: '规格名称', dataIndex: 'spec_name', width: 140,
      render: (v, _, i) => <Input size="small" value={v} onChange={e => updateSpec(i, 'spec_name', e.target.value)} placeholder="如：80×80" /> },
    { title: '对外单价（¥）', dataIndex: 'sale_price', width: 110, align: 'center',
      render: (v, _, i) => <InputNumber size="small" value={v} min={0} onChange={val => updateSpec(i, 'sale_price', val)} style={{ width: 90 }} /> },
    { title: '成本单价（¥）', dataIndex: 'cost_price', width: 110, align: 'center',
      render: (v, _, i) => <InputNumber size="small" value={v} min={0} onChange={val => updateSpec(i, 'cost_price', val)} style={{ width: 90 }} /> },
    { title: '默认', dataIndex: 'is_default', width: 60, align: 'center',
      render: (v, _, i) => <Switch size="small" checked={v === 1 || v === true} onChange={val => updateSpec(i, 'is_default', val ? 1 : 0)} /> },
    { title: '操作', width: 60, align: 'center',
      render: (_, __, i) => (
        <Popconfirm title="确定删除？" onConfirm={() => removeSpec(i)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      )},
  ];

  return (
    <div>
      <Button type="dashed" icon={<PlusOutlined />} onClick={addSpec} style={{ marginBottom: 8 }} block data-dev="装修 > 模板 > 规格 > 添加 | add-spec">
        添加规格
      </Button>
      <Table dataSource={specs} columns={columns} rowKey="_key" pagination={false} size="small" />
    </div>
  );
}
