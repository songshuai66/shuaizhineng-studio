import { useNavigate } from 'react-router-dom';
import { Card, Table, Typography, Button } from 'antd';
import { RightOutlined } from '@ant-design/icons';

const { Text } = Typography;

export default function TopProjectsTable({ projects, cardStyle }) {
  const navigate = useNavigate();
  return (
    <Card title="项目排名 · 合同金额 TOP5" size="small" data-dev="项目排名 | dashboard:top5" style={{ ...cardStyle }}
      extra={<Button type="link" size="small" onClick={() => navigate('/projects/list')}>查看全部 <RightOutlined /></Button>} styles={{ body: { padding: 0 } }}>
      {projects.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无数据</div> : (
        <Table dataSource={projects} rowKey="id" size="small" pagination={false} showHeader={false}
          columns={[
            { key: 'rank', width: 40, align: 'center', render: (_, __, i) => <Text strong style={{ color: i < 3 ? ['#faad14', '#999', '#cd7f32'][i] : '#999' }}>#{i + 1}</Text> },
            { title: '名称', dataIndex: 'name', ellipsis: true },
            { title: '金额', dataIndex: 'contract_price', width: 110, align: 'right', render: v => <Text strong>¥{Number(v || 0).toLocaleString()}</Text> },
          ]} />
      )}
    </Card>
  );
}
