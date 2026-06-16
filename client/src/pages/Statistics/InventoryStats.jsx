import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, DatePicker, Space } from 'antd';
import { InboxOutlined, AlertOutlined } from '@ant-design/icons';

import request from '../../utils/request';

export default function InventoryStats() {
  const [overview, setOverview] = useState({ totalProducts: 0, totalValue: 0, lowStockCount: 0, zeroStockCount: 0 });
  const [warehouseData, setWarehouseData] = useState([]);
  const [lowStockData, setLowStockData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await request.get('/statistics/inventory');
      setOverview(res.overview || {});
      setWarehouseData(res.byWarehouse || []);
      setLowStockData(res.lowStock || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const warehouseColumns = [
    { title: '仓库名称', dataIndex: 'warehouse_name' },
    { title: '产品数', dataIndex: 'product_count', width: 100 },
    { title: '库存总值', dataIndex: 'total_value', width: 130, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: '低库存数', dataIndex: 'low_stock_count', width: 100, render: v => v > 0 ? <Tag color="red">{v}</Tag> : <Tag color="green">0</Tag> },
  ];

  const lowStockColumns = [
    { title: '产品名称', dataIndex: 'product_name' },
    { title: '仓库', dataIndex: 'warehouse_name', width: 120 },
    { title: '当前库存', dataIndex: 'quantity', width: 100, render: v => <span style={{ color: '#ff4d4f', fontWeight: 600 }}>{v}</span> },
    { title: '预警线', dataIndex: 'min_quantity', width: 100 },
    { title: '缺口', width: 80, render: (_, r) => <span style={{ color: '#ff4d4f' }}>{(r.min_quantity || 0) - (r.quantity || 0)}</span> },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="库存产品总数" value={overview.totalProducts} prefix={<InboxOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="库存总价值" value={overview.totalValue} prefix="¥" styles={{ content: { color: '#007AFF' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="低库存产品" value={overview.lowStockCount} prefix={<AlertOutlined />} styles={{ content: { color: '#faad14' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="零库存产品" value={overview.zeroStockCount} styles={{ content: { color: '#ff4d4f' } }} /></Card></Col>
      </Row>
      <Card title="仓库库存概览" style={{ marginBottom: 16 }} size="small">
        <Table dataSource={warehouseData} columns={warehouseColumns} rowKey="warehouse_name" loading={loading} pagination={false} size="small" />
      </Card>
      <Card title="低库存预警" size="small">
        <Table dataSource={lowStockData} columns={lowStockColumns} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} size="small" />
      </Card>
    </div>
  );
}
