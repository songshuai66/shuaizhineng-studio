import { useState, useEffect } from 'react';
import { Table, Select, Card, Input, Space, Row, Col, Statistic, Button, message, Typography, Modal, Form, InputNumber, Popover, Tooltip } from 'antd';
import { SearchOutlined, DatabaseOutlined, WarningOutlined, LockOutlined, CheckSquareOutlined, SwapOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Text } = Typography;
const LOW_STOCK_THRESHOLD = 5;

export default function MyStock() {
  const [data, setData] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterWarehouse, setFilterWarehouse] = useState(null);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm] = Form.useForm();
  const [lockValue, setLockValue] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (searchText) params.keyword = searchText;
      if (filterWarehouse) params.warehouse_id = filterWarehouse;
      const res = await request.get('/inventory', { params });
      setData(res.data?.list || []);
    } catch { message.error('加载库存失败'); }
    setLoading(false);
  };

  const fetchWarehouses = async () => {
    try {
      const res = await request.get('/warehouses');
      setWarehouses(res.data?.list || []);
    } catch { message.error('加载仓库失败'); }
  };

  const fetchProducts = async () => {
    try {
      const res = await request.get('/products', { params: { status: 1, pageSize: 200 } });
      setProducts(res.data?.list || []);
    } catch { message.error('加载产品失败'); }
  };

  useEffect(() => { fetchData(); fetchWarehouses(); }, []);

  const handleAdjust = async () => {
    try {
      const values = await adjustForm.validateFields();
      await request.post('/inventory', values);
      message.success('库存调整成功');
      setAdjustOpen(false);
      adjustForm.resetFields();
      fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '盘点调整失败');
    }
  };

  const totalCategories = [...new Set(data.map(d => d.product_id))].length;
  const totalQuantity = data.reduce((s, d) => s + (d.quantity || 0), 0);
  const lowStockCount = data.filter(d => (d.quantity || 0) < LOW_STOCK_THRESHOLD && (d.quantity || 0) > 0).length;
  const totalLocked = data.reduce((s, d) => s + (d.locked_quantity || 0), 0);

  const stats = [
    { label: '库存品类', val: totalCategories, icon: <DatabaseOutlined />, color: '#1677ff' },
    { label: '库存总量', val: totalQuantity, icon: <CheckSquareOutlined />, color: '#52c41a' },
    { label: '低库存预警', val: lowStockCount, icon: <WarningOutlined />, color: '#fa8c16' },
    { label: '锁定数量', val: totalLocked, icon: <LockOutlined />, color: '#ff4d4f' },
  ];

  const columns = [
    { title: '产品名称', dataIndex: 'product_name', ellipsis: true, align: 'center' },
    { title: '型号', dataIndex: 'model', width: 120, align: 'center' },
    { title: '单位', dataIndex: 'unit', width: 60, align: 'center' },
    { title: '仓库', dataIndex: 'warehouse_name', width: 120, align: 'center' },
    { title: '库存数量', dataIndex: 'quantity', width: 100, align: 'center', render: v => <Text strong style={{ color: v <= 0 ? '#ff4d4f' : '#52c41a' }}>{v || 0}</Text> },
    { title: '锁定数量', dataIndex: 'locked_quantity', width: 100, align: 'center', render: v => v || 0 },
    { title: '可用数量', width: 100, align: 'center', render: (_, r) => {
      const available = (r.quantity || 0) - (r.locked_quantity || 0);
      return <Text strong style={{ color: available <= 0 ? '#ff4d4f' : '#007AFF' }}>{available}</Text>;
    }},
    { title: '操作', width: 70, align: 'center', render: (_, r) => (
      <Popover
        trigger="click"
        content={
          <div style={{ width: 180 }}>
            <div style={{ marginBottom: 8, fontSize: 12 }}>当前锁定: {r.locked_quantity || 0}</div>
            <InputNumber min={0} max={r.quantity} value={lockValue} onChange={setLockValue} style={{ width: '100%', marginBottom: 8 }} placeholder="锁定数量" />
            <Space>
              <Button size="small" type="primary" onClick={async () => {
                try {
                  if (lockValue === null || lockValue === undefined) { message.warning('请输入锁定数量'); return; }
                  await request.patch(`/inventory/${r.id}/lock`, { locked_quantity: lockValue });
                  message.success('已更新锁定数量');
                  fetchData();
                } catch (e) { message.error(e?.message || '锁定失败'); }
              }}>确定</Button>
              <Button size="small" onClick={() => setLockValue(null)}>取消</Button>
            </Space>
          </div>
        }
        title="库存锁定"
      >
        <Tooltip title="锁定/解锁"><Button type="text" size="small" icon={<LockOutlined />} onClick={() => setLockValue(r.locked_quantity || 0)} /></Tooltip>
      </Popover>
    )},
    { title: '最近更新', dataIndex: 'updated_at', width: 160, align: 'center', render: v => v ? new Date(v).toLocaleString('zh-CN') : '-' },
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {stats.map((s) => (
          <Col xs={12} sm={6} key={s.label}>
            <Card size="small" style={{ borderTop: `3px solid ${s.color}` }} data-dev="库存管理 > 统计 | 卡片">
              <Statistic title={s.label} value={s.val} prefix={s.icon}
                styles={{ content: { color: s.color, fontWeight: 700, fontSize: 20 } }} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input placeholder="搜索产品名称/型号" value={searchText} onChange={e => setSearchText(e.target.value)} onPressEnter={fetchData}
            prefix={<SearchOutlined />} style={{ width: 240 }} allowClear data-dev="库存管理 > 筛选 | 搜索" />
          <Select placeholder="选择仓库" value={filterWarehouse} onChange={v => setFilterWarehouse(v)} allowClear style={{ width: 180 }}
            options={warehouses.map(w => ({ label: w.name, value: w.id }))} data-dev="库存管理 > 筛选 | 仓库" />
          <Button type="primary" onClick={fetchData} data-dev="库存管理 > 筛选 | 查询">查询</Button>
          <Button icon={<SwapOutlined />} onClick={() => { adjustForm.resetFields(); fetchProducts(); setAdjustOpen(true); }} data-dev="库存管理 > 操作 | 盘点调整">盘点调整</Button>
        </Space>
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} size="small" />

      <Modal title="盘点调整" open={adjustOpen} onOk={handleAdjust}
        onCancel={() => setAdjustOpen(false)} width={480} destroyOnHidden>
        <Form form={adjustForm} layout="vertical">
          <Form.Item name="product_id" label="产品" rules={[{ required: true, message: '请选择' }]}>
            <Select showSearch optionFilterProp="label" placeholder="搜索产品"
              options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} />
          </Form.Item>
          <Form.Item name="warehouse_id" label="仓库" rules={[{ required: true, message: '请选择' }]}>
            <Select options={warehouses.map(w => ({ label: w.name, value: w.id }))} />
          </Form.Item>
          <Form.Item name="quantity" label="实际库存数量" rules={[{ required: true, message: '请输入' }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="输入盘点后的实际数量" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
