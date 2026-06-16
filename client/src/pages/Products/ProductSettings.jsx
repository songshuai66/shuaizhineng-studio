import React, { useState } from 'react';
import { Layout, Menu } from 'antd';
import {
  AppstoreOutlined, SafetyOutlined, CodepenOutlined,
  SettingOutlined, ApiOutlined, LinkOutlined,
} from '@ant-design/icons';
import ProductCategories from './ProductCategories';
import ProductBrands from './ProductBrands';
import ProductIcons from './ProductIcons';
import ProductPlatforms from './ProductPlatforms';
import AIConfig from './AIConfig';

const { Sider, Content } = Layout;

const MENU_ITEMS = [
  { key: 'categories', icon: <AppstoreOutlined />, label: '产品分类' },
  { key: 'brands', icon: <SafetyOutlined />, label: '品牌库' },
  { key: 'platforms', icon: <LinkOutlined />, label: '平台管理' },
  { key: 'icons', icon: <CodepenOutlined />, label: '图标库' },
  { key: 'ai-config', icon: <ApiOutlined />, label: 'AI配置' },
];

const PANELS = {
  categories: ProductCategories,
  brands: ProductBrands,
  platforms: ProductPlatforms,
  icons: ProductIcons,
  'ai-config': AIConfig,
};

export default function ProductSettings() {
  const [selectedKey, setSelectedKey] = useState('categories');

  const Panel = PANELS[selectedKey];

  return (
    <Layout style={{ minHeight: '100%', background: '#fff', borderRadius: 14, overflow: 'hidden' }}>
      <Sider width={220} theme="light" style={{ borderRight: '1px solid #f0f0f0', background: '#fafafa' }}>
        <div style={{ padding: '20px 20px 12px', fontWeight: 600, fontSize: 15 }}>
          <SettingOutlined style={{ marginRight: 8 }} />产品设置
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          onClick={({ key }) => setSelectedKey(key)}
          items={MENU_ITEMS}
          style={{ borderRight: 0, background: 'transparent' }}
          data-dev="产品设置 > 侧边菜单 | settings_menu"
        />
      </Sider>
      <Content style={{ padding: 24, minHeight: 400, background: '#fff' }}>
        <Panel />
      </Content>
    </Layout>
  );
}
