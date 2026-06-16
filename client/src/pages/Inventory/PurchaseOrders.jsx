import { useState, useEffect } from 'react';
import { Table, Button, Select, Card, Input, InputNumber, Row, Col, Statistic, Tag, Space, message, Popconfirm, Tooltip, Modal, Form, Divider } from 'antd';
import { PlusOutlined, EyeOutlined, DeleteOutlined, AuditOutlined, DollarOutlined, ClockCircleOutlined, CheckCircleOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../utils/request';

const statusColors = { '待提交': 'default', '待审核': 'warning', '已审核': 'processing', '已下单': 'blue', '已收货': 'cyan', '已完成': 'success', '已取消': 'red' };
const STATUS_TRANSITIONS = {
  '待提交': ['待审核', '已取消'],
  '待审核': ['已审核', '已取消'],
  '已审核': ['已下单', '已取消'],
  '已下单': ['已收货', '已取消'],
  '已收货': ['已完成'],
  '已完成': [],
  '已取消': [],
};
const receiptLabels = { warehouse: '入库', direct: '直发项目' };

export default function PurchaseOrders() {
  const [data, setData] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [filterSupplier, setFilterSupplier] = useState(null);
  const [filterStatus, setFilterStatus] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [poItems, setPoItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [addingProduct, setAddingProduct] = useState(null);
  const [addingName, setAddingName] = useState('');
  const [addingModel, setAddingModel] = useState('');
  const [addingUnit, setAddingUnit] = useState('');
  const [addingQty, setAddingQty] = useState(1);
  const [addingPrice, setAddingPrice] = useState(0);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterSupplier) params.supplier_id = filterSupplier;
      if (filterStatus) params.status = filterStatus;
      if (searchText) params.keyword = searchText;
      const res = await request.get('/purchase-orders', { params });
      setData(res.data?.list || []);
    } catch { message.error('加载采购单失败'); }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    (async () => {
      try { const res = await request.get('/suppliers'); setSuppliers(res.data?.list || res.data || []); }
      catch { message.error('加载供应商失败'); }
      try { const res = await request.get('/products', { params: { status: 1, pageSize: 200 } }); setProducts(res.data?.list || []); }
      catch { message.error('加载产品失败'); }
      try { const res = await request.get('/warehouses'); setWarehouses(res.data?.list || []); }
      catch { message.error('加载仓库失败'); }
      try { const res = await request.get('/projects/all'); setProjects(res.data || []); }
      catch { message.error('加载项目失败'); }
    })();
  }, []);

  const openDetail = async (r) => {
    try {
      const res = await request.get(`/purchase-orders/${r.id}`);
      setDetailItem(res.data);
      setDetailOpen(true);
    } catch { message.error('加载详情失败'); }
  };

  const changeStatus = async (id, status) => {
    try {
      await request.put(`/purchase-orders/${id}/status`, { status });
      message.success('状态已更新'); fetchData();
    } catch { message.error('更新失败'); }
  };

  const addPoItem = () => {
    const itemName = addingProduct ? (products.find(p => p.id === addingProduct)?.name || '') : addingName.trim();
    if (!itemName) { message.warning('请选择产品或输入产品名称'); return; }
    if (addingQty <= 0) { message.warning('数量必须大于0'); return; }
    const key = addingProduct ? `p_${addingProduct}` : `c_${itemName}_${addingModel}`;
    if (poItems.find(i => i.key === key)) { message.warning('该产品已在列表中'); return; }
    setPoItems(prev => [...prev, {
      key,
      product_id: addingProduct || null,
      name: itemName,
      model: addingProduct ? (products.find(p => p.id === addingProduct)?.model || '') : addingModel.trim(),
      unit: addingProduct ? (products.find(p => p.id === addingProduct)?.unit || '') : addingUnit.trim(),
      quantity: addingQty,
      unit_price: addingPrice,
      total_price: addingPrice * addingQty,
    }]);
    setAddingProduct(null); setAddingName(''); setAddingModel(''); setAddingUnit(''); setAddingQty(1); setAddingPrice(0);
  };

  const removePoItem = (key) => setPoItems(prev => prev.filter(i => i.key !== key));

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields();
      if (poItems.length === 0) { message.warning('请至少添加一个产品'); return; }
      await request.post('/purchase-orders', {
        supplier_id: values.supplier_id,
        project_id: values.project_id || null,
        receipt_type: values.receipt_type || 'warehouse',
        warehouse_id: values.receipt_type === 'warehouse' ? values.warehouse_id : null,
        items: poItems,
      });
      message.success('采购单已创建');
      setCreateOpen(false); createForm.resetFields(); setPoItems([]); fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '创建失败');
    }
  };

  const pendingCount = data.filter(d => d.status === '待审核').length;
  const activeCount = data.filter(d => !['已完成', '已取消'].includes(d.status)).length;
  const thisMonthAmount = data.filter(d => d.created_at && dayjs(d.created_at).isAfter(dayjs().startOf('month'))).reduce((s, d) => s + (d.total_price || 0), 0);
  const completedCount = data.filter(d => d.status === '已完成').length;

  const columns = [
    { title: '采购单号', dataIndex: 'order_no', width: 140, align: 'center' },
    { title: '供应商', dataIndex: 'supplier_name', width: 130, align: 'center' },
    { title: '关联项目', dataIndex: 'project_name', width: 130, align: 'center', render: v => v || '-' },
    { title: '收货方式', dataIndex: 'receipt_type', width: 90, align: 'center', render: v => {
      const isDirect = v === 'direct';
      return <Tag color={isDirect ? 'orange' : 'blue'}>{receiptLabels[v] || '入库'}</Tag>;
    }},
    { title: '总金额', dataIndex: 'total_price', width: 110, align: 'right', render: v => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span> },
    { title: '状态', dataIndex: 'status', width: 100, align: 'center', render: (v, r) => (
      <Select size="small" value={v} onChange={s => changeStatus(r.id, s)} style={{ width: 90 }}
        options={(STATUS_TRANSITIONS[v] || Object.keys(statusColors)).map(s => ({ label: s, value: s }))} data-dev="采购单 > 操作 | 状态修改" />
    )},
    { title: '创建日期', dataIndex: 'created_at', width: 110, align: 'center', render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '操作', width: 100, align: 'center', render: (_, r) => (
      <Space size={0}>
        <Tooltip title="查看详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => openDetail(r)} data-dev="采购单 > 操作 | 查看详情" /></Tooltip>
        <Popconfirm title="确定删除？" onConfirm={async () => { try { await request.delete(`/purchase-orders/${r.id}`); message.success('已删除'); fetchData(); } catch { message.error('删除失败'); } }}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="采购单 > 操作 | 删除" /></Tooltip>
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          { label: '待审核', val: pendingCount, icon: <AuditOutlined />, color: '#fa8c16' },
          { label: '进行中', val: activeCount, icon: <ClockCircleOutlined />, color: '#1677ff' },
          { label: '本月采购额', val: `¥${thisMonthAmount.toLocaleString()}`, icon: <DollarOutlined />, color: '#ff4d4f' },
          { label: '已完成', val: completedCount, icon: <CheckCircleOutlined />, color: '#52c41a' },
        ].map((s, i) => (
          <Col xs={12} sm={6} key={s.label}>
            <Card size="small" style={{ borderTop: `3px solid ${s.color}` }} data-dev="采购单 > 统计 | 卡片">
              <Statistic title={s.label} value={s.val} prefix={s.icon}
                styles={{ content: { color: s.color, fontWeight: 700, fontSize: typeof s.val === 'number' ? 20 : 15 } }} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select placeholder="筛选供应商" value={filterSupplier} onChange={v => setFilterSupplier(v)} allowClear style={{ width: 180 }}
            options={suppliers.map(s => ({ label: s.name, value: s.id }))} />
          <Select placeholder="筛选状态" value={filterStatus} onChange={v => setFilterStatus(v)} allowClear style={{ width: 120 }}
            options={Object.keys(statusColors).map(s => ({ label: s, value: s }))} />
          <Input placeholder="搜索单号/备注" value={searchText} onChange={e => setSearchText(e.target.value)} onPressEnter={fetchData}
            style={{ width: 200 }} allowClear />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { createForm.resetFields(); setPoItems([]); setCreateOpen(true); }} data-dev="采购单 > 操作 | 新增采购单">新增采购单</Button>
          <Button type="primary" onClick={fetchData} data-dev="采购单 > 筛选 | 查询">查询</Button>
        </Space>
      </Card>
      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} size="small" data-dev="采购单 > 表格 | 采购单列表" />

      <Modal title={`采购单详情 - ${detailItem?.order_no || ''}`} open={detailOpen} onCancel={() => setDetailOpen(false)}
        footer={[<Button key="close" onClick={() => setDetailOpen(false)}>关闭</Button>]} width={800} destroyOnHidden>
        {detailItem && (
          <>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}><strong>供应商：</strong>{detailItem.supplier_name}</Col>
              <Col span={8}><strong>收货方式：</strong><Tag color={detailItem.receipt_type === 'direct' ? 'orange' : 'blue'}>{receiptLabels[detailItem.receipt_type] || '入库'}</Tag></Col>
              <Col span={8}><strong>状态：</strong><Tag color={statusColors[detailItem.status]}>{detailItem.status}</Tag></Col>
            </Row>
            <Table dataSource={detailItem.items || []} rowKey="id" size="small" pagination={false}
              columns={[
                { title: '产品名称', dataIndex: 'name', ellipsis: true },
                { title: '品牌', dataIndex: 'brand', width: 80, align: 'center' },
                { title: '型号', dataIndex: 'model', width: 120, align: 'center' },
                { title: '数量', dataIndex: 'quantity', width: 80, align: 'center' },
                { title: '单价', dataIndex: 'unit_price', width: 100, align: 'right', render: v => `¥${Number(v).toFixed(2)}` },
                { title: '小计', dataIndex: 'total_price', width: 110, align: 'right', render: v => `¥${Number(v).toLocaleString()}` },
              ]}
              summary={() => {
                const items = detailItem.items || [];
                const totalQty = items.reduce((s, i) => s + (i.quantity || 0), 0);
                return (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={4}><strong>合计</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="center"><strong>{totalQty}</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={2} />
                    <Table.Summary.Cell index={3} align="right"><strong>¥{(detailItem.total_price || 0).toLocaleString()}</strong></Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }}
            />
          </>
        )}
      </Modal>

      <Modal title="新增采购单" open={createOpen} onOk={handleCreate}
        onCancel={() => { setCreateOpen(false); setPoItems([]); }} width={700} destroyOnHidden>
        <Form form={createForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="supplier_id" label="供应商" rules={[{ required: true, message: '请选择' }]}>
                <Select showSearch optionFilterProp="label" placeholder="选择供应商"
                  options={suppliers.map(s => ({ label: s.name, value: s.id }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="project_id" label="关联项目">
                <Select allowClear showSearch optionFilterProp="label" placeholder="可选，通用采购可不选"
                  options={projects.map(p => ({ label: p.name, value: p.id }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="receipt_type" label="收货方式" initialValue="warehouse">
                <Select options={[{ label: '入库', value: 'warehouse' }, { label: '直发项目', value: 'direct' }]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item noStyle shouldUpdate={(prev, cur) => prev.receipt_type !== cur.receipt_type}>
                {({ getFieldValue }) => getFieldValue('receipt_type') !== 'direct' ? (
                  <Form.Item name="warehouse_id" label="目标仓库" rules={[{ required: true, message: '请选择' }]}>
                    <Select placeholder="选择入库仓库" options={warehouses.map(w => ({ label: w.name, value: w.id }))} />
                  </Form.Item>
                ) : null}
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <Divider style={{ margin: '8px 0' }} />
        <div style={{ fontWeight: 600, marginBottom: 8 }}>采购产品</div>

        <Space style={{ marginBottom: 8 }} wrap>
          <Select showSearch optionFilterProp="label" value={addingProduct} onChange={v => { setAddingProduct(v); setAddingName(''); setAddingModel(''); }}
            allowClear style={{ width: 220 }} placeholder="选择产品（或自定义）"
            options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} />
          {!addingProduct && (
            <>
              <Input value={addingName} onChange={e => setAddingName(e.target.value)} style={{ width: 120 }} placeholder="产品名称" />
              <Input value={addingModel} onChange={e => setAddingModel(e.target.value)} style={{ width: 90 }} placeholder="型号" />
              <Input value={addingUnit} onChange={e => setAddingUnit(e.target.value)} style={{ width: 70 }} placeholder="单位" />
            </>
          )}
          <InputNumber min={1} value={addingQty} onChange={setAddingQty} style={{ width: 70 }} placeholder="数量" />
          <InputNumber min={0} precision={2} value={addingPrice} onChange={setAddingPrice} style={{ width: 110 }} prefix="¥" placeholder="单价" />
          <Button type="primary" icon={<PlusOutlined />} onClick={addPoItem}>添加</Button>
        </Space>

        {poItems.length > 0 && (
          <Table dataSource={poItems} rowKey="key" size="small" pagination={false}
            columns={[
              { title: '产品名称', dataIndex: 'name', ellipsis: true },
              { title: '型号', dataIndex: 'model', width: 90, align: 'center' },
              { title: '单位', dataIndex: 'unit', width: 60, align: 'center' },
              { title: '数量', dataIndex: 'quantity', width: 70, align: 'center' },
              { title: '单价', dataIndex: 'unit_price', width: 100, align: 'right', render: v => `¥${Number(v).toFixed(2)}` },
              { title: '小计', width: 100, align: 'right', render: (_, r) => `¥${(r.quantity * r.unit_price).toLocaleString()}` },
              { title: '', width: 40, align: 'center', render: (_, r) => (
                <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removePoItem(r.key)} />
              )},
            ]}
            summary={() => {
              const total = poItems.reduce((s, i) => s + (i.quantity || 0) * (i.unit_price || 0), 0);
              return (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4}><strong>合计</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right"><strong>¥{total.toLocaleString()}</strong></Table.Summary.Cell>
                  <Table.Summary.Cell index={2} />
                </Table.Summary.Row>
              );
            }}
          />
        )}
      </Modal>
    </div>
  );
}
