import { Row, Col, Card, Statistic } from 'antd';
import { ProjectOutlined, ThunderboltOutlined, RiseOutlined, CheckSquareOutlined, DollarOutlined, PieChartOutlined } from '@ant-design/icons';

const cardStyle = (i) => ({
  animationName: 'fadeInUp', animationDuration: '0.4s', animationFillMode: 'both', animationDelay: `${i * 0.06}s`,
});

export default function KpiCards({ kpi }) {
  const items = [
    { label: '项目总数', val: kpi.total || 0, icon: <ProjectOutlined />, color: '#1677ff' },
    { label: '进行中', val: kpi.active || 0, icon: <ThunderboltOutlined />, color: '#fa8c16' },
    { label: '已完工', val: kpi.completed || 0, icon: <RiseOutlined />, color: '#52c41a' },
    { label: '已验收', val: kpi.accepted || 0, icon: <CheckSquareOutlined />, color: '#389e0d' },
    { label: '合同总额', val: kpi.total_contract || 0, icon: <DollarOutlined />, color: '#722ed1', prefix: '¥' },
    { label: '当前利润', val: kpi.total_profit || 0, icon: <PieChartOutlined />, color: '#52c41a', prefix: '¥' },
  ];

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 20 }} data-dev="驾驶舱 > KPI卡片 | dashboard:kpi">
      {items.map((k, i) => (
        <Col xs={12} sm={8} md={4} key={k.label}>
          <Card className="kpi-card" size="small" style={{ ...cardStyle(i), borderTop: `3px solid ${k.color}` }} data-dev={`KPI | dashboard:kpi:${k.label}`}>
            <Statistic title={k.label} value={k.prefix ? k.val.toLocaleString() : k.val} prefix={k.icon}
              styles={{ content: { color: k.color, fontWeight: 700, fontSize: 22 } }} />
          </Card>
        </Col>
      ))}
    </Row>
  );
}
