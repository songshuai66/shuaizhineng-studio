import { useState, useEffect } from 'react';
import { Table, Select, Card, Space, Tag, DatePicker, Row, Col, Statistic, Button, message, Modal, Form, InputNumber, Input } from 'antd';
import { SwapOutlined, ArrowUpOutlined, ArrowDownOutlined, DollarOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import request from '../../utils/request';

const { RangePicker } = DatePicker;

const typeColors = {
  '采购入库': 'green', '项目出库': 'orange', '销售出库': 'blue',
  '调拨': 'purple', '领料': 'cyan', '退货入库': 'red', '盘点调整': 'default',
};

export default function StockMovements() {
  const [data, setData] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState(null);
  const [filterWarehouse, setFilterWarehouse] = useState(null);
  const [filterProduct, setFilterProduct] = useState(null);

  const [dateRange, setDateRange] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [products, setProducts] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.type = filterType;
      if (filterWarehouse) params.warehouse_id = filterWarehouse;
      if (filterProduct) params.product_id = filterProduct;

      if (dateRange && dateRange[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
      if (dateRange && dateRange[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
      const res = await request.get('/stock-movements', { params });
      setData(res.data?.list || []);
    } catch { message.error('加载出入库记录失败'); }
    setLoading(false);
  };

  const handleCreateMovement = async () => {
    try {
      const values = await createForm.validateFields();
      await request.post('/stock-movements', values);
      message.success('创建成功');
      setCreateOpen(false);
      createForm.resetFields();
      fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '创建失败');
    }
  };

  useEffect(() => {
    fetchData();
    (async () => {
      try { const res = await request.get('/warehouses'); setWarehouses(res.data?.list || []); }
      catch { message.error('加载仓库失败'); }
    })();
    (async () => {
      try { const res = await request.get('/products', { params: { status: 1, pageSize: 200 } }); setProducts(res.data?.list || []); }
      catch { message.error('加载产品失败'); }
    })();
  }, []);

  const now = dayjs();
  const thisMonth = data.filter(d => d.created_at && dayjs(d.created_at).isAfter(now.startOf('month')));
  const inCount = thisMonth.filter(d => d.movement_type?.includes('入库')).length;
  const outCount = thisMonth.filter(d => d.movement_type?.includes('出库')).length;
  const inAmount = thisMonth.filter(d => d.movement_type?.includes('入库')).reduce((s, d) => s + (d.total_price || 0), 0);
  const outAmount = thisMonth.filter(d => d.movement_type?.includes('出库')).reduce((s, d) => s + (d.total_price || 0), 0);

  const columns = [
    { title: '单号', dataIndex: 'movement_no', width: 160, align: 'center' },
    { title: '类型', dataIndex: 'movement_type', width: 100, align: 'center', render: v => <Tag color={typeColors[v] || 'default'}>{v}</Tag> },
    { title: '产品', dataIndex: 'product_name', ellipsis: true },
    { title: '仓库', dataIndex: 'warehouse_name', width: 120, align: 'center' },
    { title: '数量', dataIndex: 'quantity', width: 80, align: 'center' },
    { title: '金额', dataIndex: 'total_price', align: 'right', width: 100, render: v => v ? `¥${Number(v).toFixed(2)}` : '-' },
    { title: '来源', width: 130, align: 'center', render: (_, r) => {
      if (r.reference_type === 'purchase_order') return <Tag color="blue">采购单#{r.reference_id}</Tag>;
      if (r.reference_type === 'manual') return <Tag color="default">手动录入</Tag>;
      return <Tag color="default">手动录入</Tag>;
    }},
    { title: '操作人', dataIndex: 'operator_name', width: 80, align: 'center' },
    { title: '关联单据', dataIndex: 'reference_type', width: 100, align: 'center', render: (v, r) => v ? `${v}#${r.reference_id || ''}` : '-' },
    { title: '备注', dataIndex: 'remark', ellipsis: true, width: 120 },
    { title: '时间', dataIndex: 'created_at', width: 150, align: 'center', render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          { label: '本月入库', val: inCount, icon: <ArrowDownOutlined />, color: '#52c41a' },
          { label: '本月出库', val: outCount, icon: <ArrowUpOutlined />, color: '#ff4d4f' },
          { label: '入库金额', val: `¥${inAmount.toLocaleString()}`, icon: <DollarOutlined />, color: '#52c41a' },
          { label: '出库金额', val: `¥${outAmount.toLocaleString()}`, icon: <DollarOutlined />, color: '#ff4d4f' },
        ].map((s, i) => (
          <Col xs={12} sm={6} key={s.label}>
            <Card size="small" style={{ borderTop: `3px solid ${s.color}` }}>
              <Statistic title={s.label} value={s.val} prefix={s.icon}
                styles={{ content: { color: s.color, fontWeight: 700, fontSize: typeof s.val === 'number' ? 20 : 15 } }} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select placeholder="出入库类型" value={filterType} onChange={v => { setFilterType(v); }} allowClear style={{ width: 150 }}
            options={Object.keys(typeColors).map(t => ({ label: t, value: t }))} />
          <Select placeholder="仓库" value={filterWarehouse} onChange={v => { setFilterWarehouse(v); }} allowClear style={{ width: 150 }}
            options={warehouses.map(w => ({ label: w.name, value: w.id }))} />
          <Select showSearch optionFilterProp="label" placeholder="搜索产品" value={filterProduct} onChange={v => setFilterProduct(v)}
            allowClear style={{ width: 200 }}
            options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} />

          <RangePicker onChange={v => { setDateRange(v); }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { createForm.resetFields(); setCreateOpen(true); }}>新增出入库</Button>
          <Button type="primary" onClick={fetchData}>查询</Button>
        </Space>
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} size="small" scroll={{ x: 1300 }} />
      <Modal title="新增出入库" open={createOpen} onOk={handleCreateMovement}
        onCancel={() => setCreateOpen(false)} width={520} destroyOnHidden>
        <Form form={createForm} layout="vertical">
          <Form.Item name="movement_type" label="类型" rules={[{ required: true, message: '请选择' }]}>
            <Select options={Object.keys(typeColors).map(t => ({ label: t, value: t }))} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.movement_type !== cur.movement_type}>
            {({ getFieldValue }) => getFieldValue('movement_type') === '调拨' ? (
              <Form.Item name="target_warehouse_id" label="目标仓库" rules={[{ required: true, message: '请选择' }]}>
                <Select options={warehouses.map(w => ({ label: w.name, value: w.id }))} />
              </Form.Item>
            ) : null}
          </Form.Item>
          <Form.Item name="product_id" label="产品" rules={[{ required: true, message: '请选择' }]}>
            <Select showSearch optionFilterProp="label" placeholder="搜索产品"
              options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} />
          </Form.Item>
          <Form.Item name="warehouse_id" label="仓库" rules={[{ required: true, message: '请选择' }]}>
            <Select options={warehouses.map(w => ({ label: w.name, value: w.id }))} />
          </Form.Item>
          <Form.Item name="quantity" label="数量" rules={[{ required: true, message: '请输入' }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="unit_price" label="单价">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
