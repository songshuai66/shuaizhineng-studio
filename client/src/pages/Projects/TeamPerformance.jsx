import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Row, Col, Statistic, Typography, message } from 'antd';
import { TeamOutlined, ProjectOutlined, TrophyOutlined, DollarOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const { Text } = Typography;

const TeamPerformance = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await request.get('/dashboards/team-performance');
        if (res.code === 200) setData(res.data);
      } catch { message.error('加载团队绩效失败'); }
      setLoading(false);
    })();
  }, []);

  const totalProjects = data.reduce((s, r) => s + r.project_count, 0);
  const totalCompleted = data.reduce((s, r) => s + r.completed_count, 0);
  const overallRate = totalProjects > 0 ? (totalCompleted / totalProjects * 100).toFixed(1) : 0;
  const totalContract = data.reduce((s, r) => s + (r.total_contract || 0), 0);

  const columns = [
    { title: '排名', key: 'rank', width: 60, align: 'center', render: (_, __, i) => <Text strong style={{ color: i < 3 ? ['#faad14', '#999', '#cd7f32'][i] : '#666' }}>#{i + 1}</Text> },
    { title: '项目经理', dataIndex: 'display_name', width: 120, align: 'center',
      render: (v, r) => <Text strong>{v || r.username}</Text> },
    { title: '负责项目数', dataIndex: 'project_count', width: 100, align: 'center' },
    { title: '已完成', dataIndex: 'completed_count', width: 80, align: 'center' },
    { title: '进行中', dataIndex: 'active_count', width: 80, align: 'center' },
    { title: '完成率', dataIndex: 'completion_rate', width: 90, align: 'center',
      render: v => <Tag color={v >= 80 ? 'green' : v >= 50 ? 'orange' : 'red'}>{v}%</Tag> },
    { title: '合同总额', dataIndex: 'total_contract', width: 130, align: 'right', render: v => `¥${(v || 0).toLocaleString()}` },
    { title: '均单合同额', key: 'avg', width: 120, align: 'right',
      render: (_, r) => `¥${(r.project_count > 0 ? (r.total_contract / r.project_count) : 0).toLocaleString()}` },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card><Statistic title="活跃项目经理" value={data.length} prefix={<TeamOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="项目总数" value={totalProjects} prefix={<ProjectOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="整体完成率" value={overallRate} suffix="%" prefix={<TrophyOutlined />} /></Card></Col>
        <Col span={6}><Card><Statistic title="合同总额" value={totalContract} prefix={<DollarOutlined />} precision={0} /></Card></Col>
      </Row>
      <Card title="项目经理绩效排行">
        <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
          pagination={false} scroll={{ x: 900 }} size="middle" />
      </Card>
    </div>
  );
};

export default TeamPerformance;
