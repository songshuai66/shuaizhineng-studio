import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layout, Menu, Typography } from 'antd';
import { ProfileOutlined, FileSearchOutlined, AuditOutlined, TeamOutlined } from '@ant-design/icons';
import ConstructionTemplates from './ConstructionTemplates';
import TemplateManager from './TemplateManager';
import TeamPerformance from './TeamPerformance';

const { Sider, Content } = Layout;
const { Title } = Typography;

const SIDEBAR_ITEMS = [
  { key: 'construction', icon: <ProfileOutlined />, label: '项目类别', component: ConstructionTemplates },
  { key: 'inspection', icon: <FileSearchOutlined />, label: '巡检模板', component: () => <TemplateManager type="inspection" /> },
  { key: 'acceptance', icon: <AuditOutlined />, label: '验收模板', component: () => <TemplateManager type="acceptance" /> },
  { key: 'team', icon: <TeamOutlined />, label: '团队绩效', component: TeamPerformance },
];

export default function ProjectSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'construction';
  const current = SIDEBAR_ITEMS.find(t => t.key === tab) || SIDEBAR_ITEMS[0];
  const CurrentComponent = current.component;

  return (
    <Layout style={{ minHeight: 'calc(100vh - 200px)', background: '#fff' }}>
      <Sider width={180} style={{ background: '#fff', borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '16px 16px 8px' }}>
          <Title level={5} style={{ margin: 0 }}>项目设置</Title>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[tab]}
          onClick={({ key }) => setSearchParams({ tab: key })}
          items={SIDEBAR_ITEMS.map(t => ({ key: t.key, icon: t.icon, label: t.label }))}
          style={{ borderInlineEnd: 'none' }}
        />
      </Sider>
      <Content style={{ padding: 20 }}>
        <CurrentComponent />
      </Content>
    </Layout>
  );
}
