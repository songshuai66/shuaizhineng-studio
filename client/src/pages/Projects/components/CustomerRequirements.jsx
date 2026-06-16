import { useState, useEffect, useCallback } from 'react';
import { Card, Input, Button, Select, Typography, Tag, List, message, Popconfirm, Space } from 'antd';
import { PlusOutlined, CheckOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

const { Text } = Typography;

export default function CustomerRequirements({ projectId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');
  const [raisedBy, setRaisedBy] = useState('业主');

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await request.get('/project-requirements', { params: { project_id: projectId } });
      setItems(res.data?.list || []);
    } catch { message.error('加载需求失败'); }
    setLoading(false);
  }, [projectId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!content.trim()) return;
    try {
      await request.post('/project-requirements', { project_id: projectId, content: content.trim(), raised_by: raisedBy });
      setContent('');
      message.success('需求已记录');
      fetchData();
    } catch { message.error('添加失败'); }
  };

  const handleResolve = async (id) => {
    try {
      await request.put(`/project-requirements/${id}`, { status: 'resolved' });
      fetchData();
    } catch { message.error('操作失败'); }
  };

  return (
    <Card size="small" title="业主需求" loading={loading} data-dev="施工进度 > 业主需求 | schedule:requirements"
      extra={<Text type="secondary" style={{ fontSize: 12 }}>{items.length} 条</Text>}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Input placeholder="输入业主需求..." value={content} onChange={e => setContent(e.target.value)} onPressEnter={handleAdd} style={{ flex: 1 }} size="small" data-dev="requirements:input" />
        <Select value={raisedBy} onChange={setRaisedBy} size="small" style={{ width: 80 }} options={['业主', '项目经理', '工长'].map(v => ({ label: v, value: v }))} data-dev="requirements:raised-by" />
        <Button size="small" type="primary" icon={<PlusOutlined />} onClick={handleAdd} data-dev="requirements:btn-add">添加</Button>
      </div>
      {items.length === 0 ? <Text type="secondary" style={{ fontSize: 12 }}>暂无需求记录</Text> : (
        <List size="small" dataSource={items} renderItem={item => (
          <List.Item actions={item.status === 'pending' ? [
            <Popconfirm key="resolve" title="确认已处理？" onConfirm={() => handleResolve(item.id)}><Button type="text" size="small" icon={<CheckOutlined style={{ color: '#52c41a' }} />} /></Popconfirm>
          ] : []} data-dev={`requirement:${item.id}`}>
            <List.Item.Meta
              title={<span style={{ textDecoration: item.status === 'resolved' ? 'line-through' : 'none', color: item.status === 'resolved' ? '#999' : undefined }}>{item.content}</span>}
              description={<Space size={4}><Tag>{item.raised_by}</Tag><Text type="secondary" style={{ fontSize: 11 }}>{item.created_at?.slice(0, 10)}</Text>{item.status === 'resolved' && <Tag color="green">已处理</Tag>}</Space>}
            />
          </List.Item>
        )} />
      )}
    </Card>
  );
}
