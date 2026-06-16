import { useState, useMemo } from 'react';
import { Card, Table, Button, Input, Tabs, Space, Modal, Form, Select, Tag, message, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, DownOutlined, RightOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useTemplateData from './hooks/useTemplateData';
import TemplateSpecEditor from './components/TemplateSpecEditor';
import { CONSTRUCTION_CATEGORIES, CALC_METHODS } from './constants';

export default function TemplateList() {
  const { list, loading, total, categories, filters, setFilter, refresh } = useTemplateData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [specs, setSpecs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data = { ...values, specs: specs.map(({ _key, ...s }) => s) };
      setSaving(true);
      if (editItem) await request.put(`/renovation-templates/${editItem.id}`, data);
      else await request.post('/renovation-templates', data);
      message.success(editItem ? '更新成功' : '创建成功');
      setModalOpen(false); form.resetFields(); setEditItem(null); setSpecs([]); refresh();
    } catch (e) {
      console.error('模板保存失败:', e);
      if (e?.errorFields) { message.error('请完善表单信息'); return; }
      if (e?.message) message.error(e.message);
      else message.error('保存失败');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/renovation-templates/${id}`);
      message.success('删除成功'); refresh();
    } catch (e) { message.error('删除失败'); }
  };

  const openCreate = () => { setEditItem(null); setSpecs([]); setModalOpen(true); };

  const handleModalOpen = (open) => {
    if (open && !editItem) { form.resetFields(); setSpecs([]); }
  };

  const openEdit = (r) => {
    setEditItem(r);
    form.setFieldsValue({ name: r.name, category: r.category, unit: r.unit, calc_method: r.calc_method });
    setSpecs((r.specs || []).map(s => ({ ...s, _key: `spec_${s.id}_${Date.now()}` })));
    setModalOpen(true);
  };

  const tabItems = useMemo(() => [
    { key: '', label: '全部' },
    ...(categories.length > 0 ? categories : CONSTRUCTION_CATEGORIES).map(c => ({ key: c, label: c })),
  ], [categories]);

  const columns = useMemo(() => [
    { title: <span data-dev="装修 > 模板 > 字段 | name">施工项名称</span>, dataIndex: 'name', className: 'col-left' },
    { title: <span data-dev="装修 > 模板 > 字段 | category">分类</span>, dataIndex: 'category', width: 100, align: 'center',
      render: v => v ? <Tag>{v}</Tag> : '-' },
    { title: <span data-dev="装修 > 模板 > 字段 | unit">单位</span>, dataIndex: 'unit', width: 60, align: 'center' },
    { title: <span data-dev="装修 > 模板 > 字段 | calc_method">计算方式</span>, dataIndex: 'calc_method', width: 100, align: 'center',
      render: v => CALC_METHODS.find(c => c.value === v)?.label || '手动输入' },
    { title: '规格数', key: 'specs', width: 70, align: 'center',
      render: (_, r) => (r.specs?.length || 0) },
    { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} data-dev="装修 > 模板 > 操作 > 编辑 | edit" />
          </Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 模板 > 操作 > 删除 | delete" />
            </Tooltip>
          </Popconfirm>
        </Space>
      )},
  ], []);

  const specColumns = useMemo(() => [
    { title: '规格名称', dataIndex: 'spec_name', align: 'center' },
    { title: '对外单价', dataIndex: 'sale_price', align: 'center',
      render: v => `¥${Number(v || 0).toLocaleString()}` },
    { title: '成本单价', dataIndex: 'cost_price', align: 'center',
      render: v => `¥${Number(v || 0).toLocaleString()}` },
    { title: '默认', dataIndex: 'is_default', width: 60, align: 'center',
      render: v => v ? <Tag color="green">✓</Tag> : '' },
  ], []);

  return (
    <div>
      <Card style={{ borderRadius: 14, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search placeholder="搜索模板" allowClear style={{ width: 200 }}
            value={filters.keyword} onChange={e => setFilter('keyword', e.target.value)} onSearch={refresh}
            data-dev="装修 > 模板 > 筛选 > 关键词 | keyword" />
        </Space>
      </Card>

      <Card
        title={<Button type="primary" icon={<PlusOutlined />} onClick={openCreate} data-dev="装修 > 模板 > 新增 | add">新增模板</Button>}
        extra={<span>共 {total} 条</span>}
        style={{ borderRadius: 14 }}
      >
        <Tabs activeKey={filters.category} onChange={v => setFilter('category', v)} items={tabItems} />
        <Table dataSource={list} columns={columns} rowKey="id" loading={loading} size="small"
          expandable={{
            expandedRowRender: (r) => (
              <div style={{ padding: '8px 24px' }}>
                <Table dataSource={r.specs || []} rowKey="id" pagination={false} size="small" columns={specColumns} />
              </div>
            ),
            rowExpandable: (r) => (r.specs?.length || 0) > 0,
            expandIcon: ({ expanded, onExpand, record }) =>
              (record.specs?.length || 0) > 0 ? (
                <span onClick={e => onExpand(record, e)} style={{ cursor: 'pointer', marginRight: 4 }}>
                  {expanded ? <DownOutlined style={{ fontSize: 10 }} /> : <RightOutlined style={{ fontSize: 10 }} />}
                </span>
              ) : <span style={{ display: 'inline-block', width: 20 }} />,
          }}
          pagination={false}
        />
      </Card>

      <Modal
        title={editItem ? '编辑模板' : '新增模板'}
        open={modalOpen}
        onOk={handleSubmit}
        confirmLoading={saving}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); setSpecs([]); }}
        width={700}
        destroyOnHidden
        afterOpenChange={handleModalOpen}
      >
        <Form form={form} layout="vertical">
          <Space size={16} style={{ width: '100%' }} wrap>
            <Form.Item name="name" label="施工项名称" rules={[{ required: true, message: '请输入名称' }]}>
              <Input style={{ width: 200 }} data-dev="装修 > 模板 > 表单 > 名称 | name" />
            </Form.Item>
            <Form.Item name="category" label="分类">
              <Select style={{ width: 120 }} options={CONSTRUCTION_CATEGORIES.map(c => ({ label: c, value: c }))}
                data-dev="装修 > 模板 > 表单 > 分类 | category" />
            </Form.Item>
            <Form.Item name="unit" label="单位" initialValue="㎡">
              <Input style={{ width: 60 }} data-dev="装修 > 模板 > 表单 > 单位 | unit" />
            </Form.Item>
            <Form.Item name="calc_method" label="计算方式" initialValue="manual">
              <Select style={{ width: 100 }} options={CALC_METHODS.map(c => ({ label: c.label, value: c.value }))}
                data-dev="装修 > 模板 > 表单 > 计算方式 | calc_method" />
            </Form.Item>
          </Space>
        </Form>
        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 500, marginBottom: 8 }}>规格列表</div>
          <TemplateSpecEditor specs={specs} onChange={setSpecs} />
        </div>
      </Modal>
    </div>
  );
}
