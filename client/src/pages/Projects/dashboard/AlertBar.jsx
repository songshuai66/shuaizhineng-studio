import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Card, Typography, Modal, List, Tag } from 'antd';
import { WarningOutlined, AuditOutlined, CheckSquareOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;
const ALERT_COLORS = { red: '#ff4d4f', orange: '#fa8c16', blue: '#1677ff', green: '#52c41a' };

const cardStyle = (i) => ({
  animationName: 'fadeInUp', animationDuration: '0.4s', animationFillMode: 'both', animationDelay: `${i * 0.06}s`,
});

export default function AlertBar({ kpi, todos, dashData }) {
  const navigate = useNavigate();
  const [nearDeadlineModal, setNearDeadlineModal] = useState(false);

  const alerts = [
    { label: '超时项目', val: kpi.overtime || 0, icon: <WarningOutlined />, color: ALERT_COLORS.red, bg: '#fff1f0', onClick: () => navigate('/projects/list?status=已超时') },
    { label: '待审批支出', val: todos.pendingApprovals || 0, icon: <AuditOutlined />, color: ALERT_COLORS.orange, bg: '#fff7e6', onClick: () => navigate('/projects/expenses?tab=pending') },
    { label: '待巡检/验收', val: (todos.pendingInspections || 0) + (todos.pendingAcceptances || 0), icon: <CheckSquareOutlined />, color: ALERT_COLORS.blue, bg: '#e6f4ff', onClick: () => navigate('/projects/list') },
  ];

  const nearDeadline = (dashData?.nearDeadlineProjects || []).filter(p => {
    const days = dayjs(p.node_end_on).diff(dayjs(), 'day');
    return days >= 0 && days <= 3;
  });
  const hasNearDeadline = nearDeadline.length > 0;

  if (hasNearDeadline) {
    alerts.push({
      label: '临近到期', val: nearDeadline.length, icon: <ClockCircleOutlined />, color: '#faad14', bg: '#fffbe6',
      onClick: () => setNearDeadlineModal(true),
    });
  }

  return (
    <>
      <Row gutter={[16, 16]} style={{ marginBottom: 20 }} data-dev="驾驶舱 > 预警条 | dashboard:alert">
        {alerts.map((a, i) => (
          <Col xs={24} sm={hasNearDeadline ? 6 : 8} key={a.label}>
            <Card className="alert-card" size="small" onClick={a.onClick} data-dev={`预警 | dashboard:alert:${a.label}`}
              style={{ ...cardStyle(i), borderLeft: `4px solid ${a.color}`, background: a.bg }} styles={{ body: { padding: '14px 18px' } }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{a.label}</Text>
                  <div style={{ fontSize: 32, fontWeight: 700, color: a.color, lineHeight: 1.2 }}>{a.val}</div>
                </div>
                <div style={{ fontSize: 28, color: a.color, opacity: 0.5 }}>{a.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal title="临近到期项目" open={nearDeadlineModal} onCancel={() => setNearDeadlineModal(false)} footer={null} width={600}>
        <List dataSource={nearDeadline} renderItem={p => {
          const days = dayjs(p.node_end_on).diff(dayjs(), 'day');
          return (
            <List.Item extra={<Tag color={days <= 1 ? 'red' : 'orange'}>{days <= 0 ? '今天到期' : `剩${days}天`}</Tag>}>
              <List.Item.Meta title={p.project_name} description={`节点: ${p.node_name} | 预计完工: ${p.node_end_on}`} />
            </List.Item>
          );
        }} />
      </Modal>
    </>
  );
}
