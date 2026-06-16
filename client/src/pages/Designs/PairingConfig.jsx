import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Switch, Space, Tag, message, Popconfirm, Card, InputNumber, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

import request from '../../utils/request';

export default function PairingConfig() {
  const [data, setData] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/pairing-configs');
      const result = res.data || res || {};
      setData(Array.isArray(result) ? result : (result.list || []));
    } catch (e) { message.error(e?.message || '加载失败'); }
    setLoading(false);
  };

  const fetchProducts = async () => {
    try {
      const res = await request.get('/products');
      setProducts(res.data || []);
    } catch {}
  };

  useEffect(() => { fetchData(); fetchProducts(); }, []);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) {
        await request.put(`/pairing-configs/${editItem.id}`, values);
      } else {
        await request.post('/pairing-configs', values);
      }
      message.success('保存成功'); setModalOpen(false); form.resetFields(); setEditItem(null); fetchData();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/pairing-configs/${id}`);
      message.success('删除成功'); fetchData();
    } catch (e) { message.error(e?.message || '删除失败'); }
  };

  const columns = [
    { title: '配对名称', dataIndex: 'name' },
    { title: '主产品', dataIndex: 'product_id', align: 'center', render: v => { const p = products.find(x => x.id === v); return p ? p.name : '-'; } },
    { title: '配对产品', dataIndex: 'paired_product_id', align: 'center', render: v => { const p = products.find(x => x.id === v); return p ? p.name : '-'; } },
    { title: '类型', dataIndex: 'type', width: 80, align: 'center', render: v => <Tag color={v === 'replace' ? 'orange' : 'blue'}>{v === 'replace' ? '替换' : '搭配'}</Tag> },
    { title: '排序', dataIndex: 'sort_order', width: 60, align: 'center' },
    { title: '状态', dataIndex: 'status', width: 80, align: 'center', render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
    { title: '操作', width: 100, align: 'center', render: (_, r) => (
      <Space>
        <Tooltip title="编辑">
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setModalOpen(true); }} />
        </Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除">
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div data-dev="方案设置 > 配单配置 | pairing_config">
      <Card data-dev="方案设置 > 配单配置 > 工具栏 | pairing_toolbar" size="small" style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setModalOpen(true); }}>新增配对</Button>
      </Card>
      <Table data-dev="方案设置 > 配单配置 > 表格 | pairing_table" dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 20 }} size="small" />
      <Modal data-dev="方案设置 > 配单配置 > 编辑弹窗 | pairing_modal" title={editItem ? '编辑配对' : '新增配对'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="配对名称" rules={[{ required: true, message: '请输入' }]}><Input /></Form.Item>
          <Form.Item name="product_id" label="主产品" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} placeholder="选择主产品" /></Form.Item>
          <Form.Item name="paired_product_id" label="配对产品" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} placeholder="选择配对产品" /></Form.Item>
          <Space>
            <Form.Item name="type" label="类型" initialValue="replace"><Select options={[{ label: '替换', value: 'replace' }, { label: '搭配', value: 'match' }]} /></Form.Item>
            <Form.Item name="sort_order" label="排序" initialValue={0}><InputNumber min={0} /></Form.Item>
            <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}><Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked /></Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
