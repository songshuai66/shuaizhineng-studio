import { useState } from 'react';
import { Card, Table, Button, Input, Select, Row, Col, Statistic, Space, Modal, Form, InputNumber, Switch, Tag, message, Popconfirm, Tooltip, Divider } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ProfileOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import usePackageData from './hooks/usePackageData';
import TemplateItemsEditor from './components/TemplateItemsEditor';

export default function PackageList() {
  const { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, refresh } = usePackageData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [templateItems, setTemplateItems] = useState([]);
  const [form] = Form.useForm();

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const data = {
        ...values,
        template_items: templateItems.map(({ _key, _origIndex, ...item }) => item),
      };
      if (editItem) { await request.put(`/renovation-packages/${editItem.id}`, data); }
      else { await request.post('/renovation-packages', data); }
      message.success('保存成功');
      setModalOpen(false);
      form.resetFields();
      setEditItem(null);
      setTemplateItems([]);
      refresh();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/renovation-packages/${id}`); message.success('删除成功'); refresh(); }
    catch (e) { message.error('删除失败'); }
  };

  const openCreateModal = () => {
    setEditItem(null);
    form.resetFields();
    setTemplateItems([]);
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    setEditItem(r);
    const rawItems = JSON.parse(r.template_items || '[]');
    let keyCounter = 0;
    const itemsWithKeys = rawItems.map(item => ({
      ...item,
      _key: item._key || `key_${++keyCounter}_${Date.now()}`,
    }));
    setTemplateItems(itemsWithKeys);
    form.setFieldsValue({
      name: r.name,
      price_per_sqm: r.price_per_sqm,
      min_area: r.min_area,
      style: r.style,
      duration_days: r.duration_days,
      craft_description: r.craft_description,
      excludes: r.excludes,
      status: r.status,
    });
    setModalOpen(true);
  };

  const stats = [
    { title: '套餐总数', value: summary.total, icon: <ProfileOutlined />, color: '#007AFF' },
    { title: '已启用', value: summary.active, icon: <CheckCircleOutlined />, color: '#34c759' },
    { title: '已停用', value: summary.inactive, icon: <StopOutlined />, color: '#ff3b30' },
  ];

  const columns = [
    { title: <span data-dev="装修 > 套餐 > 字段 | name">套餐名称</span>, dataIndex: 'name', key: 'name', className: 'col-left' },
    { title: <span data-dev="装修 > 套餐 > 字段 | price">单价</span>, dataIndex: 'price_per_sqm', width: 100, align: 'center',
      render: v => `¥${Number(v || 0).toLocaleString()}/㎡` },
    { title: <span data-dev="装修 > 套餐 > 字段 | min_area">最小面积</span>, dataIndex: 'min_area', width: 80, align: 'center', render: v => v ? `${v}㎡` : '-' },
    { title: <span data-dev="装修 > 套餐 > 字段 | duration">工期</span>, dataIndex: 'duration_days', width: 80, align: 'center', render: v => v ? `${v}天` : '-' },
    { title: <span data-dev="装修 > 套餐 > 字段 | status">状态</span>, dataIndex: 'status', width: 80, align: 'center',
      render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
    { title: <span data-dev="装修 > 套餐 > 字段 | created_at">创建时间</span>, dataIndex: 'created_at', width: 150, align: 'center' },
    { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEditModal(r)}
            data-dev="装修 > 套餐 > 操作 > 编辑 | edit" /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 套餐 > 操作 > 删除 | delete" /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        {stats.map((s, i) => (
          <Col span={8} key={i}>
            <Card style={{ borderRadius: 14 }}><Statistic title={s.title} value={s.value} prefix={s.icon} styles={{ content: { color: s.color } }} /></Card>
          </Col>
        ))}
      </Row>

      <Card style={{ borderRadius: 14, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search placeholder="搜索套餐" allowClear style={{ width: 200 }} value={filters.keyword}
            onChange={e => setFilter('keyword', e.target.value)} onSearch={() => refresh()} data-dev="装修 > 套餐 > 筛选 > 关键词 | keyword" />
          <Select placeholder="状态" allowClear style={{ width: 100 }} value={filters.status || undefined}
            onChange={v => setFilter('status', v !== undefined ? v : '')} options={[{ label: '启用', value: '1' }, { label: '禁用', value: '0' }]} />
        </Space>
      </Card>

      <Card title={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} data-dev="装修 > 套餐 > 新增 | add">新增套餐</Button>
      } extra={<span>共 {total} 条</span>} style={{ borderRadius: 14 }}>
        <Table dataSource={list} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, pageSize, total, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <Modal
        title={editItem ? '编辑套餐模版' : '新增套餐模版'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); setTemplateItems([]); }}
        width={1200}
        destroyOnHidden
      >
        {/* 一区：基本信息表单 */}
        <div data-dev="装修 > 套餐模版 > 基本信息 | basic-info">
          <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 14, color: '#333' }}>基本信息</div>
          <Form form={form} layout="vertical">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="name" label="套餐名称" rules={[{ required: true, message: '请输入套餐名称' }]}>
                  <Input data-dev="装修 > 套餐 > 表单 > 名称 | name" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="price_per_sqm" label="单价（¥/㎡）" rules={[{ required: true, message: '请输入单价' }]}>
                  <InputNumber min={0} style={{ width: '100%' }} data-dev="装修 > 套餐 > 表单 > 单价 | price" />
                </Form.Item>
              </Col>
              <Col span={6}>
                <Form.Item name="min_area" label="最小面积（㎡）">
                  <InputNumber min={0} style={{ width: '100%' }} data-dev="装修 > 套餐 > 表单 > 最小面积 | min_area" />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="style" label="风格">
                  <Input data-dev="装修 > 套餐 > 表单 > 风格 | style" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="duration_days" label="工期（天）">
                  <InputNumber min={0} style={{ width: '100%' }} data-dev="装修 > 套餐 > 表单 > 工期 | duration" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="craft_description" label="施工工艺描述">
              <Input.TextArea rows={3} placeholder="工艺标准与验收要求" data-dev="装修 > 套餐 > 表单 > 工艺 | craft" />
            </Form.Item>
            <Form.Item name="excludes" label="不含项">
              <Input placeholder="如：封窗/定制柜/家电/软装" data-dev="装修 > 套餐 > 表单 > 不含项 | excludes" />
            </Form.Item>
            <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}>
              <Switch checkedChildren="启用" unCheckedChildren="禁用" data-dev="装修 > 套餐 > 表单 > 状态 | status" />
            </Form.Item>
          </Form>
        </div>

        <Divider style={{ margin: '16px 0' }} />

        {/* 二区：明细表格 */}
        <div data-dev="装修 > 套餐模版 > 明细 | template-items">
          <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 14, color: '#333' }}>套餐明细</div>
          <TemplateItemsEditor items={templateItems} onChange={setTemplateItems} />
        </div>
      </Modal>
    </div>
  );
}
