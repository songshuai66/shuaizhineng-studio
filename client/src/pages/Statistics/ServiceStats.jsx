import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, DatePicker, Space } from 'antd';
import { ToolOutlined, ClockCircleOutlined } from '@ant-design/icons';

import request from '../../utils/request';

export default function ServiceStats() {
  const [overview, setOverview] = useState({ total: 0, pendingCount: 0, completedCount: 0, avgResolveTime: 0 });
  const [categoryData, setCategoryData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange && dateRange[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
      if (dateRange && dateRange[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
      const res = await request.get('/statistics/service', { params });
      setOverview(res.overview || {});
      setCategoryData(res.byCategory || []);
      setTrendData(res.trend || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const categoryColumns = [
    { title: '分类', dataIndex: 'category', render: v => <Tag color="blue">{v}</Tag> },
    { title: '工单数', dataIndex: 'count', width: 100 },
    { title: '已完成', dataIndex: 'completed', width: 100 },
    { title: '完成率', dataIndex: 'completed_rate', width: 100, render: v => v ? <span style={{ color: '#52c41a' }}>{Number(v).toFixed(1)}%</span> : '-' },
    { title: '平均处理时间', dataIndex: 'avg_hours', width: 120, render: v => v ? `${Number(v).toFixed(1)}小时` : '-' },
  ];

  const trendColumns = [
    { title: '月份', dataIndex: 'month' },
    { title: '新增工单', dataIndex: 'new_count', width: 100 },
    { title: '完成工单', dataIndex: 'completed_count', width: 100 },
    { title: '完成率', dataIndex: 'rate', width: 100, render: v => v ? `${Number(v).toFixed(1)}%` : '-' },
  ];

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space><DatePicker.RangePicker onChange={v => { setDateRange(v); fetchData(); }} /></Space>
      </Card>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="工单总数" value={overview.total} prefix={<ToolOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="待处理" value={overview.pendingCount} prefix={<ClockCircleOutlined />} styles={{ content: { color: '#faad14' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="已完成" value={overview.completedCount} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col span={6}><Card><Statistic title="平均处理时长" value={overview.avgResolveTime} suffix="小时" styles={{ content: { color: '#007AFF' } }} /></Card></Col>
      </Row>
      <Card title="分类统计" style={{ marginBottom: 16 }} size="small">
        <Table dataSource={categoryData} columns={categoryColumns} rowKey="category" loading={loading} pagination={false} size="small" />
      </Card>
      <Card title="售后趋势" size="small">
        <Table dataSource={trendData} columns={trendColumns} rowKey="month" loading={loading} pagination={false} size="small" />
      </Card>
    </div>
  );
}
