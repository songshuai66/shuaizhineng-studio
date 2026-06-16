import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, DatePicker, Space } from 'antd';
import { UserAddOutlined, TeamOutlined, PhoneOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import request from '../../utils/request';

export default function CustomerStats() {
  const [overview, setOverview] = useState({ total: 0, newThisMonth: 0, activeCount: 0, convertRate: 0 });
  const [sourceData, setSourceData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange && dateRange[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
      if (dateRange && dateRange[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
      const res = await request.get('/statistics/customers', { params });
      setOverview(res.overview || { total: 0, newThisMonth: 0, activeCount: 0, convertRate: 0 });
      setSourceData(res.bySource || []);
      setTrendData(res.trend || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const sourceColumns = [
    { title: '来源渠道', dataIndex: 'source', render: v => v || '未知' },
    { title: '客户数', dataIndex: 'count', width: 100 },
    { title: '占比', dataIndex: 'percent', width: 100, render: v => v ? `${Number(v).toFixed(1)}%` : '-' },
    { title: '成交数', dataIndex: 'deal_count', width: 80 },
    { title: '转化率', dataIndex: 'deal_rate', width: 100, render: v => v ? <span style={{ color: '#52c41a' }}>{Number(v).toFixed(1)}%</span> : '-' },
  ];

  const trendColumns = [
    { title: '月份', dataIndex: 'month' },
    { title: '新增客户', dataIndex: 'new_count', width: 100 },
    { title: '成交客户', dataIndex: 'deal_count', width: 100 },
    { title: '转化率', dataIndex: 'rate', width: 100, render: v => v ? `${Number(v).toFixed(1)}%` : '-' },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space><DatePicker.RangePicker onChange={v => { setDateRange(v); fetchData(); }} /></Space>
      </Card>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="客户总数" value={overview.total} prefix={<TeamOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="本月新增" value={overview.newThisMonth} prefix={<UserAddOutlined />} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="活跃客户" value={overview.activeCount} prefix={<PhoneOutlined />} styles={{ content: { color: '#007AFF' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="转化率" value={overview.convertRate} suffix="%" styles={{ content: { color: '#722ed1' } }} /></Card></Col>
      </Row>
      <Card title="客户来源分布" style={{ marginBottom: 16 }} size="small">
        <Table dataSource={sourceData} columns={sourceColumns} rowKey="source" loading={loading} pagination={false} size="small" />
      </Card>
      <Card title="客户增长趋势" size="small">
        <Table dataSource={trendData} columns={trendColumns} rowKey="month" loading={loading} pagination={false} size="small" />
      </Card>
    </div>
  );
}
