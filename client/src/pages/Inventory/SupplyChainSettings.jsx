import { useSearchParams } from 'react-router-dom';
import { Layout, Menu, Typography } from 'antd';
import { ContainerOutlined, TeamOutlined } from '@ant-design/icons';
import WarehouseList from './WarehouseList';
import SupplierList from './SupplierList';

const { Sider, Content } = Layout;
const { Title } = Typography;

const ITEMS = [
  { key: 'warehouses', icon: <ContainerOutlined />, label: '仓库管理', component: WarehouseList },
  { key: 'suppliers', icon: <TeamOutlined />, label: '供应商管理', component: SupplierList },
];

export default function SupplyChainSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'warehouses';
  const current = ITEMS.find(t => t.key === tab) || ITEMS[0];
  const Comp = current.component;

  return (
    <Layout style={{ minHeight: 'calc(100vh - 200px)', background: '#fff' }}>
      <Sider width={180} style={{ background: '#fff', borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '16px 16px 8px' }}>
          <Title level={5} style={{ margin: 0 }}>供应链设置</Title>
        </div>
        <Menu mode="inline" selectedKeys={[tab]} onClick={({ key }) => setSearchParams({ tab: key })}
          items={ITEMS.map(t => ({ key: t.key, icon: t.icon, label: t.label }))}
          style={{ borderInlineEnd: 'none' }} />
      </Sider>
      <Content style={{ padding: 20 }}>
        <Comp />
      </Content>
    </Layout>
  );
}
