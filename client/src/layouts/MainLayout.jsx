import React, { useState, useEffect } from 'react';
import { Layout, Menu, Button, Dropdown, Avatar, Typography, Space, theme } from 'antd';
import {
  DashboardOutlined,
  ProjectOutlined,
  BlockOutlined,
  FileTextOutlined,
  ShoppingOutlined,
  ToolOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined,
  HomeOutlined,
  SettingOutlined,
  SearchOutlined,
  PhoneOutlined,
  CalendarOutlined,
  FieldBinaryOutlined,
  DatabaseOutlined,
  ShoppingCartOutlined,
  FileSearchOutlined,
  DollarOutlined,
  ControlOutlined,
  ProfileOutlined,

  CheckCircleOutlined,
  BarChartOutlined,
  SafetyOutlined,
  ReconciliationOutlined,
  SwapOutlined,
  ContainerOutlined,
  ThunderboltOutlined,
  CheckSquareOutlined,
  BugOutlined,
  ApartmentOutlined,
  UnorderedListOutlined,
  GlobalOutlined,
  PictureOutlined,
  SnippetsOutlined,
  ShopOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDebug } from '../contexts/DebugContext';
import ErrorBoundary from '../components/ErrorBoundary';
import { getTierTheme } from '../config/tierTheme';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '工作台',
  },
  {
    key: 'customers',
    icon: <TeamOutlined />,
    label: '客户管理',
    children: [
      { key: '/customers/list', icon: <TeamOutlined />, label: '客户列表' },
      { key: '/customers/settings', icon: <SettingOutlined />, label: '客户设置' },
    ],
  },
  {
    key: 'designs',
    icon: <BlockOutlined />,
    label: '方案管理',
    children: [
      { key: '/designs/ai-quote', icon: <DollarOutlined />, label: '智能报价' },
      { key: '/designs/canvas', icon: <BlockOutlined />, label: '设计方案' },
      { key: '/designs/my', icon: <ProfileOutlined />, label: '我的方案' },
      { key: '/designs/settings', icon: <SettingOutlined />, label: '方案设置' },
    ],
  },
  {
    key: 'renovation',
    icon: <HomeOutlined />,
    label: '装修管理',
    children: [
      { key: '/renovation/quotes', icon: <DollarOutlined />, label: '装修报价' },
      { key: '/renovation/plans', icon: <PictureOutlined />, label: '装修方案' },
      { key: '/renovation/templates', icon: <SnippetsOutlined />, label: '施工模板' },
      { key: '/renovation/packages', icon: <BlockOutlined />, label: '套餐模板' },
      { key: '/renovation/materials', icon: <DatabaseOutlined />, label: '材料价格库' },
      { key: '/renovation/settings', icon: <SettingOutlined />, label: '装修设置' },
    ],
  },
  {
    key: 'projects',
    icon: <ProjectOutlined />,
    label: '项目管理',
    children: [
      { key: '/projects/dashboard', icon: <DashboardOutlined />, label: '管理驾驶舱' },
      { key: '/projects/list', icon: <UnorderedListOutlined />, label: '项目管理' },
      { key: '/projects/schedule', icon: <CalendarOutlined />, label: '施工进度' },
      { key: '/projects/expenses', icon: <DollarOutlined />, label: '成本支出' },
      { key: '/projects/settings', icon: <SettingOutlined />, label: '项目设置' },
    ],
  },
  {
    key: 'products',
    icon: <ShoppingOutlined />,
    label: '产品管理',
    children: [
      { key: '/products/list', icon: <ShoppingOutlined />, label: '产品列表' },
      { key: '/products/images', icon: <PictureOutlined />, label: '产品图片' },
      { key: '/products/settings', icon: <SettingOutlined />, label: '产品设置' },
    ],
  },
  {
    key: 'supply-chain',
    icon: <ShoppingCartOutlined />,
    label: '供应链管理',
    children: [
      { key: '/supply-chain/my-stock', icon: <DatabaseOutlined />, label: '我的库存' },
      { key: '/supply-chain/project-purchasing', icon: <ShoppingOutlined />, label: '项目采购' },
      { key: '/supply-chain/purchase-orders', icon: <ShoppingCartOutlined />, label: '采购单' },
      { key: '/supply-chain/supplier-quotes', icon: <DollarOutlined />, label: '供应商报价' },
      { key: '/supply-chain/movements', icon: <SwapOutlined />, label: '出入库记录' },
      { key: '/supply-chain/settings', icon: <SettingOutlined />, label: '供应链设置' },
    ],
  },
  {
    key: 'service',
    icon: <ToolOutlined />,
    label: '售后管理',
    children: [
      { key: '/service/tickets', icon: <ToolOutlined />, label: '工单中心' },
      { key: '/service/items', icon: <ProfileOutlined />, label: '服务项目' },
      { key: '/service/warranty', icon: <SafetyOutlined />, label: '质保管理' },
      { key: '/service/flow', icon: <ApartmentOutlined />, label: '服务流程' },
      { key: '/service/settings', icon: <SettingOutlined />, label: '售后设置' },
    ],
  },
  {
    key: 'contracts',
    icon: <FileSearchOutlined />,
    label: '电子合同',
    children: [
      { key: '/contracts/list', icon: <FileSearchOutlined />, label: '合同列表' },
      { key: '/contracts/seals', icon: <SafetyOutlined />, label: '电子印章' },
      { key: '/contracts/templates', icon: <ProfileOutlined />, label: '合同模板' },
      { key: '/contracts/settings', icon: <SettingOutlined />, label: '合同设置' },
    ],
  },
  {
    key: 'finance',
    icon: <DollarOutlined />,
    label: '财务管理',
    children: [
      { key: '/finance/project', icon: <ProjectOutlined />, label: '项目收支' },
      { key: '/finance/daily', icon: <DollarOutlined />, label: '日常收支' },
      { key: '/finance/flow', icon: <ReconciliationOutlined />, label: '资金流水' },
      { key: '/finance/accounts', icon: <DatabaseOutlined />, label: '账户管理' },
      { key: '/finance/ar-ap', icon: <FileTextOutlined />, label: '应收应付' },
      { key: '/finance/invoices', icon: <ProfileOutlined />, label: '发票管理' },
      { key: '/finance/reports', icon: <BarChartOutlined />, label: '财务报表' },
    ],
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '统一设置',
  },
];

const MainLayout = () => {
 const [collapsed, setCollapsed] = useState(false);
 const navigate = useNavigate();
 const location = useLocation();
 const isFullscreen = location.pathname.startsWith('/designs/canvas') || location.pathname.startsWith('/designs/ai-quote') || location.pathname.startsWith('/designs/export-preview');

 // 进入全屏页面时自动折叠侧边栏，离开时恢复
 useEffect(() => {
   if (isFullscreen) {
     setCollapsed(true);
   } else {
     setCollapsed(false);
   }
 }, [isFullscreen]);
 const { token: themeToken } = theme.useToken();
 const { debugMode, toggleDebug } = useDebug();
 const tierTheme = getTierTheme();

 const userInfo = (() => {
 try {
 return JSON.parse(localStorage.getItem('user') || '{}');
 } catch {
 return {};
 }
 })();

const visibleMenuItems = menuItems;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

 const getSelectedKeys = () => {
 const path = location.pathname + location.search;
 for (const item of visibleMenuItems) {
 if (item.key === path) return [path];
 if (item.children) {
 for (const child of item.children) {
 if (child.key === path) return [path];
 if (child.children) {
 const nested = child.children.find(nc => path.startsWith(nc.key));
 if (nested) return [nested.key];
 }
 }
 const sortedChildren = [...item.children].sort((a, b) => b.key.length - a.key.length);
 const child = sortedChildren.find(c => path.startsWith(c.key));
 if (child) return [child.key];
 }
 }
 return [path];
 };

 const getOpenKeys = () => {
 const path = location.pathname + location.search;
 const openKeys = [];
 for (const item of visibleMenuItems) {
 if (item.children) {
 for (const child of item.children) {
 if (child.children) {
 const nested = child.children.find(nc => path.startsWith(nc.key) || nc.key.startsWith(path));
 if (nested) { openKeys.push(item.key, child.key); break; }
 }
 if (path.startsWith(child.key) || child.key.startsWith(path)) { openKeys.push(item.key); break; }
 }
 }
 }
 return openKeys;
 };

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={220}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
          background: tierTheme.sidebarBg,
          borderRight: `1px solid ${tierTheme.sidebarBorder}`,
        }}
        theme={tierTheme.sidebarBg === '#1a1a2e' ? 'dark' : 'light'}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : '0 20px',
            gap: 10,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            cursor: 'pointer',
          }}
          onClick={() => setCollapsed(!collapsed)}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: tierTheme.logoBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ThunderboltOutlined style={{ fontSize: 20, color: '#fff' }} />
          </div>
          {!collapsed && (
            <Text strong style={{ color: tierTheme.textColor, fontSize: 15, whiteSpace: 'nowrap' }}>
              智能整装 | 树艾智能
            </Text>
          )}
        </div>

        <Menu
          theme={tierTheme.sidebarBg === '#1a1a2e' ? 'dark' : 'light'}
          mode="inline"
          selectedKeys={getSelectedKeys()}
          defaultOpenKeys={getOpenKeys()}
          items={visibleMenuItems}
          onClick={({ key }) => navigate(key)}
          style={{ marginTop: 8, background: 'transparent' }}
        />
      </Sider>

      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: 'rgba(255,255,255,0.72)',
            backdropFilter: 'saturate(180%) blur(20px)',
            WebkitBackdropFilter: 'saturate(180%) blur(20px)',
            display: isFullscreen ? 'none' : 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            borderBottom: '1px solid rgba(0,0,0,0.06)',
            position: 'sticky',
            top: 0,
            zIndex: 99,
            ...(tierTheme.sidebarBg === '#1a1a2e' ? {
              background: 'rgba(26,26,46,0.92)',
              color: '#fff',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
            } : {}),
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 48, height: 48 }}
          />

          <Space size={16}>
            <Button type="link" icon={<PhoneOutlined />}>
              新手教学
            </Button>
            <Button
              type={debugMode ? 'primary' : 'text'}
              size="small"
              icon={<BugOutlined />}
              onClick={toggleDebug}
              style={{
                color: debugMode ? undefined : '#999',
                borderColor: debugMode ? undefined : 'transparent',
              }}
            >
              {debugMode ? '调试 ON' : '调试'}
            </Button>
            <Dropdown
              menu={{ items: userMenuItems }}
              placement="bottomRight"
              trigger={['click']}
            >
              <Space style={{ cursor: 'pointer', padding: '4px 8px', borderRadius: 6 }}>
                <Avatar
                  icon={<UserOutlined />}
                  style={{
                    background: 'linear-gradient(135deg, #007AFF 0%, #5856d6 100%)',
                  }}
                />
                <Text>{userInfo.display_name || userInfo.username || '管理员'}</Text>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content
          style={{
            margin: isFullscreen ? 0 : '24px',
            minHeight: 280,
          }}
        >
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
