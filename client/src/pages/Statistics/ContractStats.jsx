import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, DatePicker, Space } from 'antd';
import { FileTextOutlined, CheckCircleOutlined } from '@ant-design/icons';

import request from '../../utils/request';

export default function ContractStats() {
  const [overview, setOverview] = useState({ total: 0, totalAmount: 0, signedCount: 0, avgAmount: 0 });
  const [typeData, setTypeData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange && dateRange[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
      if (dateRange && dateRange[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
      const res = await request.get('/statistics/contracts', { params });
      setOverview(res.overview || {});
      setTypeData(res.byType || []);
      setTrendData(res.trend || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const typeColumns = [
    { title: '合同类型', dataIndex: 'type', render: v => <Tag color="blue">{v || '未分类'}</Tag> },
    { title: '合同数', dataIndex: 'count', width: 100 },
    { title: '总金额', dataIndex: 'total_price', width: 120, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: '平均金额', dataIndex: 'avg_amount', width: 120, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
  ];

  const trendColumns = [
    { title: '月份', dataIndex: 'month' },
    { title: '合同数', dataIndex: 'count', width: 100 },
    { title: '合同金额', dataIndex: 'total_price', width: 130, render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: '签约数', dataIndex: 'signed_count', width: 100 },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space><DatePicker.RangePicker onChange={v => { setDateRange(v); fetchData(); }} /></Space>
      </Card>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="合同总数" value={overview.total} prefix={<FileTextOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="合同总金额" value={overview.totalAmount} prefix="¥" styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="已签署" value={overview.signedCount} prefix={<CheckCircleOutlined />} styles={{ content: { color: '#007AFF' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="平均金额" value={overview.avgAmount} prefix="¥" styles={{ content: { color: '#722ed1' } }} /></Card></Col>
      </Row>
      <Card title="合同类型分布" style={{ marginBottom: 16 }} size="small">
        <Table dataSource={typeData} columns={typeColumns} rowKey="type" loading={loading} pagination={false} size="small" />
      </Card>
      <Card title="签约趋势" size="small">
        <Table dataSource={trendData} columns={trendColumns} rowKey="month" loading={loading} pagination={false} size="small" />
      </Card>
    </div>
  );
}
