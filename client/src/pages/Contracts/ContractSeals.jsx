import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Switch, Space, Tag, message, Popconfirm, Card, Row, Col, Statistic, Avatar } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SafetyOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import request from '../../utils/request';

export default function ContractSeals() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try { const res = await request.get('/contract-seals'); setData(res.data?.list || []); }
    catch (e) { message.error(e?.message || '加载失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) { await request.put(`/contract-seals/${editItem.id}`, values); }
      else { await request.post('/contract-seals', values); }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/contract-seals/${id}`); message.success('删除成功'); fetchData(); }
    catch (e) { message.error(e?.message || '删除失败'); }
  };

  const stats = { total: data.length, active: data.filter(d => d.status === 1).length, inactive: data.filter(d => d.status === 0).length };

  const columns = [
    { title: <span data-dev="合同 > 印章 > 字段 | name">印章名称</span>, dataIndex: 'name', key: 'name', className: 'col-left' },
    { title: <span data-dev="合同 > 印章 > 字段 | image_path">预览</span>, dataIndex: 'image_path', key: 'image_path', width: 80,
      render: v => v ? <Avatar src={v} shape="square" size={40} /> : '-' },
    { title: <span data-dev="合同 > 印章 > 字段 | authorized_users">授权人</span>, dataIndex: 'authorized_users', key: 'authorized_users', width: 100 },
    { title: <span data-dev="合同 > 印章 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 80,
      render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
    { title: '操作', key: 'action', width: 100, fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }} data-dev="合同 > 印章 > 操作 > 编辑 | edit" />
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="合同 > 印章 > 操作 > 删除 | delete" />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="印章总数" value={stats.total} prefix={<SafetyOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已启用" value={stats.active} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} /></Card></Col>
        <Col span={8}><Card style={{ borderRadius: 14 }}><Statistic title="已停用" value={stats.inactive} styles={{ content: { color: '#ff3b30' } }} prefix={<StopOutlined />} /></Card></Col>
      </Row>
      <Card title={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }} data-dev="合同 > 印章 > 新增 | add">新增印章</Button>} extra={<span>共 {data.length} 个</span>}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20, showTotal: t => `共 ${t} 个` }} />
      </Card>
      <Modal title={editItem ? '编辑印章' : '新增印章'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="印章名称" rules={[{ required: true }]}><Input placeholder="如：公司公章、合同专用章" data-dev="合同 > 印章 > 表单 > 名称 | name" /></Form.Item>
          <Form.Item name="image_path" label="印章图片URL"><Input placeholder="上传印章图片后填入URL" data-dev="合同 > 印章 > 表单 > 图片 | image_path" /></Form.Item>
          <Form.Item name="authorized_users" label="授权人"><Input data-dev="合同 > 印章 > 表单 > 授权人 | authorized_users" /></Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}><Switch checkedChildren="启用" unCheckedChildren="禁用" /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
