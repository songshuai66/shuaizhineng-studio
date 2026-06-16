import { useState, useEffect } from 'react';
import { Spin, Typography, message } from 'antd';
import request from '../../utils/request';
import KpiCards from './dashboard/KpiCards';
import AlertBar from './dashboard/AlertBar';
import TrendChart from './dashboard/TrendChart';
import StatusDistribution from './dashboard/StatusDistribution';
import BusinessLinePie from './dashboard/BusinessLinePie';
import TopProjectsTable from './dashboard/TopProjectsTable';
import TodoCenter from './dashboard/TodoCenter';

const { Title, Text } = Typography;

export default function ProjectDashboard() {
  const [loading, setLoading] = useState(true);
  const [dashData, setDashData] = useState(null);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [dashRes, projRes] = await Promise.all([
          request.get('/dashboards/project-overview'),
          request.get('/projects/all'),
        ]);
        if (dashRes.code === 200) setDashData(dashRes.data);
        if (projRes.code === 200) setProjects(projRes.data || []);
      } catch { message.error('加载驾驶舱数据失败'); }
      setLoading(false);
    })();
  }, []);

  const kpi = dashData?.kpi || {};
  const todos = dashData?.todos || {};
  const monthlyTrend = dashData?.monthlyTrend || [];
  const byBusinessLine = dashData?.byBusinessLine || [];
  const topProjects = dashData?.topProjects || [];
  const statusCounts = dashData?.kpi ? {
    '待启动': (kpi.total || 0) - (kpi.active || 0) - (kpi.completed || 0) - (kpi.accepted || 0) - (kpi.settled || 0),
    '进行中': kpi.active || 0, '已完工': kpi.completed || 0, '已验收': kpi.accepted || 0, '已结算': kpi.settled || 0,
  } : {};
  const pieData = byBusinessLine.map(d => ({ name: d.business_line || '未分类', value: d.count, amount: d.amount }));

  const cardStyle = (i) => ({
    animationName: 'fadeInUp', animationDuration: '0.4s', animationFillMode: 'both', animationDelay: `${i * 0.06}s`,
  });

  return (
    <div data-dev="管理驾驶舱 | dashboard:container">
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .alert-card { transition: transform 0.15s, box-shadow 0.15s; cursor: pointer; }
        .alert-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .kpi-card { transition: box-shadow 0.2s; }
        .kpi-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
      `}</style>

      <div style={{ marginBottom: 20 }}>
        <Title level={4} style={{ marginBottom: 0 }}>管理驾驶舱</Title>
        <Text type="secondary">项目数据总览 · 实时监控</Text>
      </div>

      <Spin spinning={loading}>
        <AlertBar kpi={kpi} todos={todos} dashData={dashData} />
        <KpiCards kpi={kpi} />
        <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
          <div style={{ flex: '15' }}><TrendChart data={monthlyTrend} cardStyle={cardStyle(9)} /></div>
          <div style={{ flex: '9' }}><StatusDistribution statusCounts={statusCounts} total={kpi.total || 0} cardStyle={cardStyle(10)} /></div>
        </div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
          <div style={{ flex: '6' }}><BusinessLinePie data={pieData} cardStyle={cardStyle(11)} /></div>
          <div style={{ flex: '18' }}><TopProjectsTable projects={topProjects} cardStyle={cardStyle(12)} /></div>
        </div>
        <TodoCenter projects={projects} />
      </Spin>
    </div>
  );
}
