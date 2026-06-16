import React, { useState } from 'react';
import { Layout, Menu } from 'antd';
import { AppstoreOutlined, ControlOutlined, EyeOutlined, PictureOutlined, SettingOutlined } from '@ant-design/icons';
import DesignTemplates from './DesignTemplates';
import PairingConfig from './PairingConfig';
import ViewConfig from './ViewConfig';
import ExportImageLibrary from './ExportImageLibrary';

const { Sider, Content } = Layout;

const MENU_ITEMS = [
  { key: 'templates', icon: <AppstoreOutlined />, label: '模板管理' },
  { key: 'pairing', icon: <ControlOutlined />, label: '配单配置' },
  { key: 'views', icon: <EyeOutlined />, label: '视图管理' },
  { key: 'images', icon: <PictureOutlined />, label: '素材库' },
];

const PANELS = {
  templates: DesignTemplates,
  pairing: PairingConfig,
  views: ViewConfig,
  images: ExportImageLibrary,
};

export default function DesignSettings() {
  const [selectedKey, setSelectedKey] = useState('templates');
  const Panel = PANELS[selectedKey];

  return (
    <Layout style={{ minHeight: '100%', background: '#fff', borderRadius: 14, overflow: 'hidden' }} data-dev="方案设置 | design_settings">
      <Sider data-dev="方案设置 > 侧边栏 | settings_sider" width={220} theme="light" style={{ borderRight: '1px solid #f0f0f0', background: '#fafafa' }}>
        <div style={{ padding: '20px 20px 12px', fontWeight: 600, fontSize: 15 }}>
          <SettingOutlined style={{ marginRight: 8 }} />方案设置
        </div>
        <Menu mode="inline" selectedKeys={[selectedKey]} onClick={({ key }) => setSelectedKey(key)}
          items={MENU_ITEMS} style={{ borderRight: 0, background: 'transparent' }} />
      </Sider>
      <Content style={{ padding: 24, minHeight: 400, background: '#fff' }}>
        <Panel />
      </Content>
    </Layout>
  );
}
