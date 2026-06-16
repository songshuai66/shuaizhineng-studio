import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Spin, theme, App } from 'antd';
import {
  TeamOutlined,
  ProjectOutlined,
  CustomerServiceOutlined,
  UserAddOutlined,
  DollarOutlined,
  AppstoreOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';

const { Title, Text } = Typography;

const Dashboard = () => {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeProjects: 0,
    pendingService: 0,
    newCustomersThisMonth: 0,
    monthlyRevenue: 0,
    totalProducts: 0,
  });
  const [quickStats, setQuickStats] = useState({ customers: 0, contracts: 0, projects: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    Promise.all([
      request.get('/customers', { params: { pageSize: 1 } }).then(r => r.data?.total || 0).catch(() => 0),
      request.get('/contracts', { params: { pageSize: 1 } }).then(r => r.data?.total || 0).catch(() => 0),
      request.get('/projects', { params: { pageSize: 1 } }).then(r => r.data?.total || 0).catch(() => 0),
    ]).then(([customers, contracts, projects]) => {
      setQuickStats({ customers, contracts, projects });
    });
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await request.get('/stats/overview');
      setStats(res.data || res);
    } catch (err) {
      message.error('获取统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { title: '总客户', value: stats.totalCustomers, icon: <TeamOutlined />, color: token.colorPrimary },
    { title: '进行中项目', value: stats.activeProjects, icon: <ProjectOutlined />, color: token.colorSuccess },
    { title: '待处理售后', value: stats.pendingService, icon: <CustomerServiceOutlined />, color: token.colorWarning },
    { title: '本月新增客户', value: stats.newCustomersThisMonth, icon: <UserAddOutlined />, color: '#af52de' },
    { title: '本月成交额', value: stats.monthlyRevenue, icon: <DollarOutlined />, color: token.colorError, prefix: '¥' },
    { title: '产品总数', value: stats.totalProducts, icon: <AppstoreOutlined />, color: '#30d158' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
        <Card style={{ flex: 1 }}><Statistic title="客户总数" value={quickStats.customers} prefix={<TeamOutlined />} /></Card>
        <Card style={{ flex: 1 }}><Statistic title="合同总数" value={quickStats.contracts} prefix={<FileTextOutlined />} /></Card>
        <Card style={{ flex: 1 }}><Statistic title="项目总数" value={quickStats.projects} prefix={<ProjectOutlined />} /></Card>
      </div>

      <Title level={4} style={{ marginBottom: 8 }}>
        工作台概览
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
        树艾智能整装管理平台 · 关键数据指标
      </Text>

      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          {statCards.map((item) => (
            <Col xs={24} sm={12} md={8} lg={4} key={item.title}>
              <Card>
                <Statistic
                  title={item.title}
                  value={item.value}
                  prefix={item.prefix || item.icon}
                  styles={{ content: { color: item.color, fontWeight: 600 } }}
                />
              </Card>
            </Col>
          ))}
        </Row>
      </Spin>
    </div>
  );
};

export default Dashboard;
