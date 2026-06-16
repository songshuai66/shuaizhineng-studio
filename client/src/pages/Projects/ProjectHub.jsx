import { useSearchParams } from 'react-router-dom';
import { Tabs, Row, Col, Card, Statistic, Button, message } from 'antd';
import { UnorderedListOutlined, AppstoreOutlined, FileTextOutlined } from '@ant-design/icons';
import { useState, useEffect } from 'react';
import request from '../../utils/request';
import ProjectList from './ProjectList';
import ProjectKanban from './ProjectKanban';

export default function ProjectHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('view') || 'list';
  const [stats, setStats] = useState({ total: 0, active: 0, total_contract: 0 });

  useEffect(() => {
    (async () => {
      try {
        const res = await request.get('/projects/stats');
        if (res.code === 200) setStats(res.data || {});
      } catch { message.error('加载统计数据失败'); }
    })();
  }, []);

  const statItems = [
    { label: '项目总数', val: stats.total, color: '#1677ff' },
    { label: '进行中', val: stats.active, color: '#fa8c16' },
    { label: '合同总额', val: (stats.total_contract || 0).toLocaleString(), color: '#722ed1', prefix: '¥' },
  ];

  const handleCreateFromDesign = async () => {
    try {
      const res = await request.get('/designs', { params: { limit: 100, status: '初稿' } });
      const designs = res.data?.list || [];
      if (designs.length === 0) { message.info('暂无可用方案'); return; }
      message.info('请从方案设计页创建项目，或在下方手动创建');
    } catch { message.error('加载方案列表失败'); }
  };

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }} data-dev="项目管理 > 统计卡片 | hub:stats">
        {statItems.map(item => (
          <Col xs={12} sm={8} md={4} key={item.label}>
            <Card size="small" style={{ borderTop: `3px solid ${item.color}` }}>
              <Statistic title={item.label} value={item.val} prefix={item.prefix}
                styles={{ content: { color: item.color, fontWeight: 700, fontSize: 20 } }} />
            </Card>
          </Col>
        ))}
        <Col flex="auto" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <Button icon={<FileTextOutlined />} onClick={handleCreateFromDesign} data-dev="hub:btn-from-design">从方案创建</Button>
        </Col>
      </Row>

      <Tabs activeKey={activeTab} onChange={key => setSearchParams({ view: key }, { replace: true })}
        items={[
          { key: 'list', label: <span><UnorderedListOutlined /> 列表视图</span>, children: <ProjectList key="list" /> },
          { key: 'kanban', label: <span><AppstoreOutlined /> 看板视图</span>, children: <ProjectKanban key="kanban" /> },
        ]}
        data-dev="项目管理 > 视图切换 | hub:tabs"
      />
    </div>
  );
}
