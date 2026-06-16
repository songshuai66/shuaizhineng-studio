import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, DatePicker, Space } from 'antd';
import { ShoppingOutlined, DollarOutlined } from '@ant-design/icons';

import request from '../../utils/request';

export default function PurchaseStats() {
  const [overview, setOverview] = useState({ totalOrders: 0, totalAmount: 0, completedRate: 0, avgOrderAmount: 0 });
  const [supplierData, setSupplierData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange && dateRange[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
      if (dateRange && dateRange[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
      const res = await request.get('/statistics/purchasing', { params });
      setOverview(res.overview || {});
      setSupplierData(res.bySupplier || []);
      setTrendData(res.trend || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const supplierColumns = [
    { title: '供应商', dataIndex: 'supplier_name' },
    { title: '采购次数', dataIndex: 'order_count', width: 100 },
    { title: '采购总额', dataIndex: 'total_price', width: 130, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: '完成率', dataIndex: 'completed_rate', width: 100, render: v => v ? <span style={{ color: '#52c41a' }}>{Number(v).toFixed(1)}%</span> : '-' },
  ];

  const trendColumns = [
    { title: '月份', dataIndex: 'month' },
    { title: '采购单数', dataIndex: 'order_count', width: 100 },
    { title: '采购金额', dataIndex: 'total_price', width: 130, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space><DatePicker.RangePicker onChange={v => { setDateRange(v); fetchData(); }} /></Space>
      </Card>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="采购单总数" value={overview.totalOrders} prefix={<ShoppingOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="采购总金额" value={overview.totalAmount} prefix="¥" styles={{ content: { color: '#007AFF' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="完成率" value={overview.completedRate} suffix="%" styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="平均单价" value={overview.avgOrderAmount} prefix="¥" styles={{ content: { color: '#722ed1' } }} /></Card></Col>
      </Row>
      <Card title="供应商采购排名" style={{ marginBottom: 16 }} size="small">
        <Table dataSource={supplierData} columns={supplierColumns} rowKey="supplier_name" loading={loading} pagination={false} size="small" />
      </Card>
      <Card title="采购趋势" size="small">
        <Table dataSource={trendData} columns={trendColumns} rowKey="month" loading={loading} pagination={false} size="small" />
      </Card>
    </div>
  );
}
