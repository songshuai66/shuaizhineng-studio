import { Card, Tag, Progress, Typography } from 'antd';

const { Text } = Typography;
const statusConfig = { '待启动': { color: 'default' }, '进行中': { color: 'processing' }, '已完工': { color: 'success' }, '已验收': { color: 'green' }, '已结算': { color: 'blue' }, '已暂停': { color: 'warning' } };

export default function StatusDistribution({ statusCounts, total, cardStyle }) {
  const order = ['待启动', '进行中', '已完工', '已验收', '已结算', '已暂停'];
  return (
    <Card title="状态分布" size="small" data-dev="状态分布 | dashboard:status" style={{ ...cardStyle }} styles={{ body: { padding: '12px 16px' } }}>
      {order.filter(s => (statusCounts[s] || 0) > 0).map(s => {
        const cnt = statusCounts[s] || 0;
        const pct = total > 0 ? Math.round(cnt / total * 100) : 0;
        const sc = s === '进行中' ? '#1677ff' : s === '已完工' ? '#52c41a' : s === '已验收' ? '#389e0d' : s === '已结算' ? '#0055cc' : s === '已暂停' ? '#faad14' : '#999';
        return (
          <div key={s} style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
            <Tag color={statusConfig[s]?.color} style={{ width: 70, textAlign: 'center', flexShrink: 0 }}>{s}</Tag>
            <Progress percent={pct} size="small" style={{ flex: 1, margin: '0 8px' }} showInfo={false} strokeColor={sc} />
            <Text strong style={{ width: 28, textAlign: 'right', fontSize: 13 }}>{cnt}</Text>
          </div>
        );
      })}
    </Card>
  );
}
