import { useState, useEffect } from 'react';
import { Table, Button, Select, Card, Row, Col, Statistic, Tag, Space, message, Modal, Form, InputNumber, Input } from 'antd';
import { PlusOutlined, ShoppingCartOutlined, SwapOutlined, ProjectOutlined, CheckSquareOutlined, ClockCircleOutlined } from '@ant-design/icons';
import request from '../../utils/request';

export default function ProjectPurchasing() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [purchaseType, setPurchaseType] = useState('supplier');
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [targetId, setTargetId] = useState(null);
  const [receiptType, setReceiptType] = useState('direct');
  const [warehouseId, setWarehouseId] = useState(null);
  const [products, setProducts] = useState([]);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [addProductId, setAddProductId] = useState(null);
  const [addQuantity, setAddQuantity] = useState(1);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, sRes, wRes, prodRes] = await Promise.all([
          request.get('/projects/all'),
          request.get('/suppliers'),
          request.get('/warehouses'),
          request.get('/products'),
        ]);
        setProjects(pRes.data || []);
        setSuppliers(sRes.data?.list || sRes.data || []);
        setWarehouses(wRes.data?.list || []);
        setProducts(prodRes.data?.list || prodRes.data || []);
      } catch { message.error('加载选项失败'); }
    })();
  }, []);

  const loadProjectItems = async (projectId) => {
    setSelectedProject(projectId);
    setLoading(true);
    try {
      const res = await request.get(`/projects/${projectId}/relations`);
      const designs = res.data?.designs || [];
      const designItems = [];
      for (const design of designs) {
        try {
          const dRes = await request.get(`/designs/${design.id}`);
          const devices = dRes.data?.devices || [];
          devices.forEach(d => {
            if (d.product_id) designItems.push({
              id: designItems.length + 1,
              product_id: d.product_id,
              product_name: d.product_name || d.name || '',
              model: d.model || '',
              quantity: d.quantity || 1,
              purchased: 0,
              source: '方案带入',
            });
          });
        } catch { message.warning(`方案 "${design.name || design.id}" 加载失败`); }
      }
      // 查询该项目已出库记录，计算实际已采购量
      try {
        const smRes = await request.get('/stock-movements', { params: { project_id: projectId } });
        const smList = smRes.data?.list || [];
        const fulfilledMap = {};
        smList.forEach(sm => {
          fulfilledMap[sm.product_id] = (fulfilledMap[sm.product_id] || 0) + (sm.quantity || 0);
        });
        designItems.forEach(item => {
          item.purchased = fulfilledMap[item.product_id] || 0;
        });
      } catch { /* 查询历史数据失败不影响主流程 */ }
      setItems(designItems);
    } catch { message.error('加载项目数据失败'); }
    setLoading(false);
  };

  const handleAddProduct = () => {
    if (!addProductId) return;
    const prod = products.find(p => p.id === addProductId);
    if (!prod) return;
    setItems(prev => [...prev, {
      id: prev.length + 1,
      product_id: prod.id,
      product_name: prod.name,
      model: prod.model || '',
      quantity: addQuantity,
      purchased: 0,
      source: '手动添加',
    }]);
    setAddProductOpen(false); setAddProductId(null); setAddQuantity(1);
  };

  const handleBatchAction = async () => {
    const selectedItems = items.filter(i => selectedRowKeys.includes(i.id));
    if (selectedItems.length === 0) { message.warning('请先勾选产品'); return; }
    if (!targetId) { message.warning(purchaseType === 'supplier' ? '请选择供应商' : '请选择仓库'); return; }

    if (purchaseType === 'supplier') {
      const poItems = selectedItems.map(i => ({
        product_id: i.product_id,
        name: i.product_name,
        model: i.model,
        quantity: i.quantity - (i.purchased || 0),
        unit_price: 0,
        total_price: 0,
      }));
      try {
        await request.post('/purchase-orders', {
          supplier_id: targetId,
          project_id: selectedProject,
          receipt_type: receiptType,
          warehouse_id: receiptType === 'warehouse' ? warehouseId : null,
          items: poItems,
        });
        message.success('已生成采购单');
        setItems(prev => prev.map(i => selectedRowKeys.includes(i.id) ? { ...i, purchased: i.quantity } : i));
        setSelectedRowKeys([]);
        setPurchaseModalOpen(false);
      } catch { message.error('生成采购单失败'); }
    } else {
      for (const item of selectedItems) {
        try {
          await request.post('/stock-movements', {
            warehouse_id: targetId,
            product_id: item.product_id,
            movement_type: '项目出库',
            quantity: item.quantity - (item.purchased || 0),
            reference_type: 'manual',
            project_id: selectedProject,
          });
        } catch {
          message.error(`${item.product_name} 出库失败`);
          return;
        }
      }
      message.success('出库成功');
      setItems(prev => prev.map(i => selectedRowKeys.includes(i.id) ? { ...i, purchased: i.quantity } : i));
      setSelectedRowKeys([]);
      setPurchaseModalOpen(false);
    }
  };

  const pendingCount = items.filter(i => i.quantity - (i.purchased || 0) > 0).length;
  const doneCount = items.filter(i => i.quantity - (i.purchased || 0) === 0).length;

  const columns = [
    { title: '产品名称', dataIndex: 'product_name', ellipsis: true },
    { title: '规格/型号', dataIndex: 'model', width: 120, align: 'center' },
    { title: '需求数量', dataIndex: 'quantity', width: 80, align: 'center' },
    { title: '已采购', dataIndex: 'purchased', width: 80, align: 'center' },
    { title: '待采购', width: 80, align: 'center', render: (_, r) => {
      const pending = r.quantity - (r.purchased || 0);
      return <span style={{ color: pending > 0 ? '#fa8c16' : '#52c41a', fontWeight: 600 }}>{pending}</span>;
    }},
    { title: '来源', dataIndex: 'source', width: 80, align: 'center', render: v => <Tag>{v}</Tag> },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space>
          <ProjectOutlined style={{ fontSize: 18, color: '#1677ff' }} />
          <span style={{ fontWeight: 600 }}>选择项目：</span>
          <Select showSearch value={selectedProject} onChange={loadProjectItems}
            style={{ width: 340 }} placeholder="搜索并选择项目..."
            options={projects.map(p => ({ label: p.name, value: p.id }))}
            optionFilterProp="label" data-dev="项目采购 > 筛选 | 项目选择" />
        </Space>
      </Card>

      {selectedProject && (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            {[
              { label: '需采购产品', val: items.length, icon: <ShoppingCartOutlined />, color: '#1677ff' },
              { label: '已完成', val: doneCount, icon: <CheckSquareOutlined />, color: '#52c41a' },
              { label: '待采购', val: pendingCount, icon: <ClockCircleOutlined />, color: '#fa8c16' },
            ].map((s, i) => (
              <Col xs={12} sm={8} key={s.label}>
                <Card size="small" style={{ borderTop: `3px solid ${s.color}` }} data-dev="项目采购 > 统计 | 卡片">
                  <Statistic title={s.label} value={s.val} prefix={s.icon}
                    styles={{ content: { color: s.color, fontWeight: 700, fontSize: 20 } }} />
                </Card>
              </Col>
            ))}
          </Row>

          <Card size="small" style={{ marginBottom: 16 }}>
            <Space>
              <Button icon={<PlusOutlined />} onClick={() => setAddProductOpen(true)} data-dev="项目采购 > 操作 | 手动添加产品">手动添加产品</Button>
              <Button type="primary" icon={<ShoppingCartOutlined />} disabled={selectedRowKeys.length === 0}
                onClick={() => { setPurchaseType('supplier'); setTargetId(null); setPurchaseModalOpen(true); }} data-dev="项目采购 > 操作 | 从供应商采购">从供应商采购</Button>
              <Button icon={<SwapOutlined />} disabled={selectedRowKeys.length === 0}
                onClick={() => { setPurchaseType('warehouse'); setTargetId(null); setPurchaseModalOpen(true); }} data-dev="项目采购 > 操作 | 从仓库出库">从仓库出库</Button>
            </Space>
          </Card>

          <Table dataSource={items} columns={columns} rowKey="id" loading={loading}
            rowSelection={{ selectedRowKeys, onChange: keys => setSelectedRowKeys(keys) }}
            pagination={false} size="small" data-dev="项目采购 > 表格 | 采购清单" />
        </>
      )}

      <Modal title={purchaseType === 'supplier' ? '从供应商采购' : '从仓库出库'} open={purchaseModalOpen}
        onOk={handleBatchAction} onCancel={() => setPurchaseModalOpen(false)} width={500} destroyOnHidden>
        {purchaseType === 'supplier' ? (
          <>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, fontWeight: 600 }}>选择供应商</div>
              <Select showSearch optionFilterProp="label" value={targetId} onChange={setTargetId}
                style={{ width: '100%' }}
                options={suppliers.map(s => ({ label: s.name, value: s.id }))} placeholder="选择供应商" />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8, fontWeight: 600 }}>收货方式</div>
              <Select value={receiptType} onChange={setReceiptType} style={{ width: '100%' }}
                options={[{ label: '直发项目', value: 'direct' }, { label: '入库', value: 'warehouse' }]} />
            </div>
            {receiptType === 'warehouse' && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 600 }}>目标仓库</div>
                <Select value={warehouseId} onChange={setWarehouseId} style={{ width: '100%' }}
                  options={warehouses.map(w => ({ label: w.name, value: w.id }))} placeholder="选择入库仓库" />
              </div>
            )}
          </>
        ) : (
          <div style={{ marginBottom: 16 }}>
            <div style={{ marginBottom: 8, fontWeight: 600 }}>选择仓库</div>
            <Select value={targetId} onChange={setTargetId} style={{ width: '100%' }}
              options={warehouses.map(w => ({ label: w.name, value: w.id }))} placeholder="选择仓库" />
          </div>
        )}
        <div style={{ background: '#f9fafb', padding: 12, borderRadius: 6 }}>
          <strong>已选 {selectedRowKeys.length} 款产品：</strong>
          {items.filter(i => selectedRowKeys.includes(i.id)).map(i => (
            <div key={i.id} style={{ fontSize: 12, padding: '4px 0' }}>
              {i.product_name} ×{i.quantity - (i.purchased || 0)}
            </div>
          ))}
        </div>
      </Modal>

      <Modal title="手动添加产品" open={addProductOpen} onOk={handleAddProduct}
        onCancel={() => setAddProductOpen(false)} width={400} destroyOnHidden>
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>选择产品</div>
          <Select showSearch optionFilterProp="label" value={addProductId} onChange={setAddProductId}
            style={{ width: '100%' }}
            options={products.map(p => ({ label: `${p.name} ${p.model || ''}`, value: p.id }))} placeholder="搜索选择产品" />
        </div>
        <div>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>数量</div>
          <InputNumber min={1} value={addQuantity} onChange={setAddQuantity} style={{ width: '100%' }} />
        </div>
      </Modal>
    </div>
  );
}
