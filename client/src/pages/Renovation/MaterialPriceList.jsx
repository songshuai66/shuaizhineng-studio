import { useState } from 'react';
import { Card, Table, Button, Input, Select, Row, Col, Statistic, Space, Modal, Form, InputNumber, Tag, message, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, GoldOutlined, ToolOutlined, ShoppingOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useMaterialPriceData from './hooks/useMaterialPriceData';
import { MATERIAL_CATEGORIES } from './constants';

export default function MaterialPriceList() {
  const { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, refresh } = useMaterialPriceData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) { await request.put(`/renovation-materials/${editItem.id}`, values); }
      else { await request.post('/renovation-materials', values); }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); refresh();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/renovation-materials/${id}`); message.success('删除成功'); refresh(); }
    catch (e) { message.error('删除失败'); }
  };

  const stats = [
    { title: '材料总数', value: summary.total, icon: <ShoppingOutlined />, color: '#007AFF' },
    { title: '主材', value: summary.mainMaterials, icon: <GoldOutlined />, color: '#ff9500' },
    { title: '辅材', value: summary.auxiliaryMaterials, icon: <ToolOutlined />, color: '#5856d6' },
  ];

  const columns = [
    { title: <span data-dev="装修 > 材料 > 字段 | name">材料名称</span>, dataIndex: 'name', className: 'col-left' },
    { title: <span data-dev="装修 > 材料 > 字段 | category">分类</span>, dataIndex: 'category', width: 90, align: 'center', render: v => v ? <Tag>{v}</Tag> : '-' },
    { title: <span data-dev="装修 > 材料 > 字段 | brand">品牌</span>, dataIndex: 'brand', width: 90, align: 'center' },
    { title: <span data-dev="装修 > 材料 > 字段 | model">型号</span>, dataIndex: 'model', width: 100, align: 'center' },
    { title: <span data-dev="装修 > 材料 > 字段 | spec">规格</span>, dataIndex: 'spec', width: 100, align: 'center' },
    { title: <span data-dev="装修 > 材料 > 字段 | unit">单位</span>, dataIndex: 'unit', width: 60, align: 'center' },
    { title: <span data-dev="装修 > 材料 > 字段 | price">单价</span>, dataIndex: 'unit_price', width: 100, align: 'center', render: v => `¥${Number(v || 0).toLocaleString()}` },
    { title: <span data-dev="装修 > 材料 > 字段 | type">类型</span>, dataIndex: 'is_main_material', width: 70, align: 'center',
      render: v => v === 1 ? <Tag color="orange">主材</Tag> : <Tag color="blue">辅材</Tag> },
    { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }} data-dev="装修 > 材料 > 操作 > 编辑 | edit" /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 材料 > 操作 > 删除 | delete" /></Tooltip>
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
          <Input.Search placeholder="搜索材料/品牌/型号" allowClear style={{ width: 240 }} value={filters.keyword}
            onChange={e => setFilter('keyword', e.target.value)} onSearch={() => refresh()} data-dev="装修 > 材料 > 筛选 > 关键词 | keyword" />
          <Select placeholder="分类" allowClear style={{ width: 120 }} value={filters.category || undefined}
            onChange={v => setFilter('category', v || '')} options={MATERIAL_CATEGORIES.map(c => ({ label: c, value: c }))} data-dev="装修 > 材料 > 筛选 > 分类 | category" />
          <Select placeholder="类型" allowClear style={{ width: 100 }} value={filters.is_main_material || undefined}
            onChange={v => setFilter('is_main_material', v ?? '')} options={[{ label: '主材', value: '1' }, { label: '辅材', value: '0' }]} />
        </Space>
      </Card>

      <Card title={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }} data-dev="装修 > 材料 > 新增 | add">新增材料</Button>
      } extra={<span>共 {total} 条</span>} style={{ borderRadius: 14 }}>
        <Table dataSource={list} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, pageSize, total, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <Modal title={editItem ? '编辑材料' : '新增材料'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="材料名称" rules={[{ required: true }]}><Input data-dev="装修 > 材料 > 表单 > 名称 | name" /></Form.Item></Col>
            <Col span={12}><Form.Item name="category" label="分类"><Select options={MATERIAL_CATEGORIES.map(c => ({ label: c, value: c }))} data-dev="装修 > 材料 > 表单 > 分类 | category" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="brand" label="品牌"><Input data-dev="装修 > 材料 > 表单 > 品牌 | brand" /></Form.Item></Col>
            <Col span={8}><Form.Item name="model" label="型号"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="spec" label="规格"><Input /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="unit" label="单位"><Input placeholder="㎡/m/桶/卷" /></Form.Item></Col>
            <Col span={8}><Form.Item name="unit_price" label="参考单价"><InputNumber min={0} prefix="¥" style={{ width: '100%' }} data-dev="装修 > 材料 > 表单 > 单价 | price" /></Form.Item></Col>
            <Col span={8}><Form.Item name="is_main_material" label="类型" initialValue={1}><Select options={[{ label: '主材', value: 1 }, { label: '辅材', value: 0 }]} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
