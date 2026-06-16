import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Switch, Space, Tag, message, Popconfirm, Card, Row, Col, Statistic } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ProfileOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../utils/request';
import { CONTRACT_TYPES, TEMPLATE_VARIABLES } from './constants';

export default function ContractTemplates() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/contract-templates');
      const d = res.data || res || {};
      setData(Array.isArray(d) ? d : (d.list || []));
    } catch (e) { message.error('加载失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) { await request.put(`/contract-templates/${editItem.id}`, values); }
      else { await request.post('/contract-templates', values); }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/contract-templates/${id}`); message.success('删除成功'); fetchData(); }
    catch (e) { message.error('删除失败'); }
  };

  const insertVariable = (v) => {
    const content = form.getFieldValue('content') || '';
    form.setFieldValue('content', content + v.key);
  };

  const stats = { total: data.length, active: data.filter(d => d.status === 1).length, inactive: data.filter(d => d.status === 0).length };

  const columns = [
    { title: <span data-dev="合同 > 模板 > 字段 | name">模板名称</span>, dataIndex: 'name', key: 'name', className: 'col-left' },
    { title: <span data-dev="合同 > 模板 > 字段 | type">合同类型</span>, dataIndex: 'type', key: 'type', width: 100,
      render: v => v ? <Tag color="blue">{v}</Tag> : <Tag>通用</Tag> },
    { title: <span data-dev="合同 > 模板 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 80,
      render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
    { title: <span data-dev="合同 > 模板 > 字段 | updated_at">更新时间</span>, dataIndex: 'updated_at', key: 'updated_at', width: 160,
      render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    { title: '操作', key: 'action', width: 100, fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }} data-dev="合同 > 模板 > 操作 > 编辑 | edit" />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="合同 > 模板 > 操作 > 删除 | delete" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="模板总数" value={stats.total} prefix={<ProfileOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已启用" value={stats.active} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已停用" value={stats.inactive} styles={{ content: { color: '#ff3b30' } }} prefix={<StopOutlined />} /></Card></Col>
      </Row>
      <Card title={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }} data-dev="合同 > 模板 > 新增 | add">新增合同模板</Button>} extra={<span>共 {data.length} 条</span>}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} />
      </Card>
      <Modal title={editItem ? '编辑合同模板' : '新增合同模板'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} width={700} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="模板名称" rules={[{ required: true }]}><Input placeholder="如：智能家居安装合同" data-dev="合同 > 模板 > 表单 > 名称 | name" /></Form.Item>
          <Form.Item name="type" label="合同类型"><Select options={CONTRACT_TYPES.map(t => ({ label: t, value: t }))} data-dev="合同 > 模板 > 表单 > 类型 | type" /></Form.Item>
          <div style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: '#86868b', marginRight: 8 }}>可用变量：</span>
            {TEMPLATE_VARIABLES.map(v => <Tag key={v.key} style={{ cursor: 'pointer' }} onClick={() => insertVariable(v)}>{v.label}</Tag>)}
          </div>
          <Form.Item name="content" label="合同内容模板"><Input.TextArea rows={10} placeholder="合同正文内容，支持上方变量替换" data-dev="合同 > 模板 > 表单 > 内容 | content" /></Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}><Switch checkedChildren="启用" unCheckedChildren="禁用" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
