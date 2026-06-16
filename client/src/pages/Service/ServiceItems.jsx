import { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, Input, Select, InputNumber, Space, Tag, message, Popconfirm, Card, Row, Col, Statistic, Switch } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ProfileOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import { CATEGORY_OPTIONS } from './constants';
import { useBusinessLineOptions } from '../../hooks/useBusinessLine';
import request from '../../utils/request';

export default function ServiceItems() {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/service-templates', { params: { page, pageSize } });
      const d = res.data || {};
      setData(d.list || []);
      setTotal(d.total || 0);
    } catch (e) { message.error('加载失败'); }
    setLoading(false);
  }, [page, pageSize]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const stats = { total, active: data.filter(d => d.status === 1).length, inactive: data.filter(d => d.status === 0).length };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) {
        await request.put(`/service-templates/${editItem.id}`, values);
      } else {
        await request.post('/service-templates', values);
      }
      message.success(editItem ? '更新成功' : '创建成功');
      setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    await request.delete(`/service-templates/${id}`);
    message.success('删除成功'); fetchData();
  };

  const columns = [
    { title: <span data-dev="售后 > 服务项目 > 字段 | name">服务名称</span>, dataIndex: 'name', key: 'name', ellipsis: true, className: 'col-left' },
    { title: <span data-dev="售后 > 服务项目 > 字段 | category">分类</span>, dataIndex: 'category', key: 'category', width: 110, render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
    { title: <span data-dev="售后 > 服务项目 > 字段 | business_line">业务线</span>, dataIndex: 'business_line', key: 'business_line', width: 120, render: v => v ? <Tag color="purple">{v}</Tag> : '-' },
    { title: <span data-dev="售后 > 服务项目 > 字段 | estimated_hours">预计工时(h)</span>, dataIndex: 'estimated_hours', key: 'estimated_hours', width: 100 },
    { title: <span data-dev="售后 > 服务项目 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 80,
      render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">停用</Tag> },
    { title: '操作', key: 'action', width: 100, fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }} data-dev="售后 > 服务项目 > 操作 > 编辑 | edit" />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="售后 > 服务项目 > 操作 > 删除 | delete" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="服务项目总数" value={stats.total} prefix={<ProfileOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已启用" value={stats.active} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已停用" value={stats.inactive} styles={{ content: { color: '#ff3b30' } }} prefix={<StopOutlined />} /></Card></Col>
      </Row>

      <Card
        title={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }} data-dev="售后 > 服务项目 > 新增 | add">新增服务项目</Button>}
        extra={<span>共 {total} 条</span>}
      >
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} scroll={{ x: 800 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: t => `共 ${t} 条`, pageSizeOptions: ['10','20','50','100'], onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <Modal title={editItem ? '编辑服务项目' : '新增服务项目'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} destroyOnHidden width={520}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="服务名称" rules={[{ required: true }]}><Input data-dev="售后 > 服务项目 > 表单 > 名称 | name" /></Form.Item>
          <Form.Item name="category" label="分类"><Select options={CATEGORY_OPTIONS.map(t => ({ label: t, value: t }))} placeholder="选择分类" data-dev="售后 > 服务项目 > 表单 > 分类 | category" /></Form.Item>
          <Form.Item name="business_line" label="业务线" initialValue="智能整装"><Select options={businessLineOptions} data-dev="售后 > 服务项目 > 表单 > 业务线 | business_line" /></Form.Item>
          <Space>
            <Form.Item name="estimated_hours" label="预计工时(小时)" initialValue={0}><InputNumber min={0} step={0.5} /></Form.Item>
            <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}><Switch checkedChildren="启用" unCheckedChildren="停用" /></Form.Item>
          </Space>
          <Form.Item name="description" label="描述"><Input.TextArea rows={4} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
