import { useState, useEffect } from 'react';
import { Drawer, Table, Button, Modal, Form, Select, InputNumber, Input, DatePicker, message, Popconfirm, Tooltip, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../../utils/request';

export default function QuoteDrawer({ open, product, onClose, suppliers }) {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchQuotes = async () => {
    if (!product) return;
    setLoading(true);
    try {
      const res = await request.get(`/products/${product.id}/quotes`);
      setQuotes(res.data?.list || []);
    } catch { message.error('加载报价失败'); }
    setLoading(false);
  };

  useEffect(() => { if (open && product) fetchQuotes(); }, [open, product]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (values.quoted_date) values.quoted_date = dayjs(values.quoted_date).format('YYYY-MM-DD');
      if (editItem) {
        await request.put(`/supplier-quotations/${editItem.id}`, values);
      } else {
        await request.post('/supplier-quotations', { ...values, product_id: product.id });
      }
      message.success(editItem ? '更新成功' : '新增成功');
      setAddOpen(false); form.resetFields(); setEditItem(null); fetchQuotes();
    } catch (e) { if (e?.errorFields) return; message.error('操作失败'); }
  };

  const handleDelete = async (id) => {
    try { await request.delete(`/supplier-quotations/${id}`); message.success('删除成功'); fetchQuotes(); }
    catch { message.error('删除失败'); }
  };

  const columns = [
    { title: '供应商', dataIndex: 'supplier_name', width: 120, align: 'center' },
    { title: '报价单价', dataIndex: 'unit_price', width: 100, align: 'right', render: v => <span style={{ fontWeight: 600, color: '#1677ff' }}>¥{Number(v || 0).toFixed(2)}</span> },
    { title: '报价日期', dataIndex: 'quoted_date', width: 100, align: 'center' },
    { title: '备注', dataIndex: 'remark', ellipsis: true },
    { title: '操作', width: 80, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => { setEditItem(r); form.setFieldsValue(r); setAddOpen(true); }} /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  if (!product) return null;

  return (
    <>
      <Drawer title={`${product.name} — 供应商报价`} open={open} onClose={onClose} width={560} destroyOnHidden
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); form.resetFields(); setAddOpen(true); }}>新增报价</Button>}>
        <div style={{ marginBottom: 16, padding: 12, background: '#f9fafb', borderRadius: 8 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{product.name}</div>
          <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
            {[product.model, product.brand_name, product.category_name].filter(Boolean).join(' | ')}
            {product.sale_price != null && <span style={{ marginLeft: 8 }}>零售价 ¥{Number(product.sale_price).toFixed(2)}</span>}
          </div>
        </div>
        <Table dataSource={quotes} columns={columns} rowKey="id" loading={loading} size="small" pagination={false} />
      </Drawer>

      <Modal title={editItem ? '编辑报价' : '新增报价'} open={addOpen} onOk={handleSubmit}
        onCancel={() => { setAddOpen(false); form.resetFields(); setEditItem(null); }} width={400} destroyOnHidden>
        <Form form={form} layout="vertical">
          {!editItem && (
            <Form.Item name="supplier_id" label="供应商" rules={[{ required: true, message: '请选择' }]}>
              <Select showSearch optionFilterProp="label" options={suppliers.map(s => ({ label: s.name, value: s.id }))} placeholder="选择供应商" />
            </Form.Item>
          )}
          <Form.Item name="unit_price" label="报价单价" rules={[{ required: true, message: '请输入' }]}>
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" placeholder="0.00" />
          </Form.Item>
          <Form.Item name="quoted_date" label="报价日期"><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
