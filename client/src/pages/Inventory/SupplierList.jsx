import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Switch, Space, Tag, Card, message, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import request from '../../utils/request';

export default function SupplierList() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/suppliers');
      setData(res.data?.list || res.data || []);
    } catch { message.error('加载供应商失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      values.status = values.status ? 1 : 0;
      if (editItem) {
        await request.put(`/suppliers/${editItem.id}`, values);
      } else {
        await request.post('/suppliers', values);
      }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/suppliers/${id}`); message.success('删除成功'); fetchData(); }
    catch { message.error('删除失败'); }
  };

  const columns = [
    { title: '供应商名称', dataIndex: 'name', align: 'center' },
    { title: '联系人', dataIndex: 'contact', width: 100, align: 'center' },
    { title: '联系电话', dataIndex: 'phone', width: 130, align: 'center' },
    { title: '主营品类', dataIndex: 'products', width: 120, align: 'center' },
    { title: '结算方式', dataIndex: 'settlement_type', width: 100, align: 'center' },
    { title: '合作状态', dataIndex: 'status', width: 90, align: 'center', render: v => v === 1 ? <Tag color="green">合作中</Tag> : <Tag color="red">已停止</Tag> },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    { title: '操作', width: 100, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue({ ...r, status: r.status === 1 }); setModalOpen(true); }} /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }}>新增供应商</Button>
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} size="small" />
      <Modal title={editItem ? '编辑供应商' : '新增供应商'} open={modalOpen} onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} width={560} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="供应商名称" rules={[{ required: true, message: '请输入' }]}><Input /></Form.Item>
          <Space>
            <Form.Item name="contact" label="联系人"><Input /></Form.Item>
            <Form.Item name="phone" label="联系电话"><Input /></Form.Item>
          </Space>
          <Form.Item name="products" label="主营品类"><Input placeholder="如：开关面板、灯具、传感器" /></Form.Item>
          <Form.Item name="address" label="地址"><Input /></Form.Item>
          <Form.Item name="settlement_type" label="结算方式"><Input placeholder="如：月结30天" /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={true}>
            <Switch checkedChildren="合作中" unCheckedChildren="已停止" defaultChecked />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
