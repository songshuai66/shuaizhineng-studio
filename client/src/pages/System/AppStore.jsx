import { Card, Row, Col, Tag, Button, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { getTierTheme } from '../../config/tierTheme';

const { Title, Text } = Typography;

const ALL_MODULES = [
  { key: 'dashboard',    name: '工作台',   icon: '📊', route: '/dashboard' },
  { key: 'customers',    name: '客户管理', icon: '👥', route: '/customers/pool' },
  { key: 'designs',      name: '方案设计', icon: '📐', route: '/designs/quick-quote' },
  { key: 'projects',     name: '项目管理', icon: '🏗', route: '/projects/list' },
  { key: 'products',     name: '产品管理', icon: '📦', route: '/products/list' },
  { key: 'contracts',    name: '电子合同', icon: '📝', route: '/contracts/list' },
  { key: 'inventory',    name: '库存管理', icon: '🏪', route: '/inventory/warehouses' },
  { key: 'purchasing',   name: '采购管理', icon: '🛒', route: '/purchasing/orders' },
  { key: 'service',      name: '售后管理', icon: '🔧', route: '/service/tickets' },
  { key: 'finance',      name: '财务管理', icon: '💰', route: '/finance/project' },
  { key: 'statistics',   name: '统计报表', icon: '📈', route: '/statistics/customers' },
];

const UPGRADE_TARGET = { personal: 'team', team: 'enterprise', enterprise: null };
const UPGRADE_LABEL = { personal: '升至团队版', team: '升至企业版' };

export default function AppStore() {
  const navigate = useNavigate();
  const tierTheme = getTierTheme();

  const userData = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  })();
  const featureFlags = userData.feature_flags || {};
  const tier = userData.tier || 'personal';
  const target = UPGRADE_TARGET[tier];

  const isUnlocked = (key) => tier === 'enterprise' || featureFlags[key] !== false;

  const handleUpgrade = () => {
    navigate('/system/subscription');
  };

  return (
    <div data-dev="应用商店 | app_store">
      <Title level={4} data-dev="应用商店 > 标题 | title">应用商店</Title>
      <Text type="secondary" style={{ marginBottom: 16, display: 'block' }}>
        当前套餐：<Text strong style={{ color: tierTheme.primaryColor }}>{tierTheme.label}</Text>
        {target && <span> — 升级解锁更多模块</span>}
      </Text>

      <Row gutter={[16, 16]}>
        {ALL_MODULES.map(mod => {
          const unlocked = isUnlocked(mod.key);
          return (
            <Col key={mod.key} xs={24} sm={12} md={8} lg={6}>
              <Card
                hoverable={unlocked}
                size="small"
                style={{
                  opacity: unlocked ? 1 : 0.7,
                  borderColor: unlocked ? '#b7eb8f' : '#e8e8e8',
                  background: unlocked ? '#f6ffed' : '#fafafa',
                  textAlign: 'center',
                }}
                onClick={() => unlocked && navigate(mod.route)}
                data-dev={`应用商店 > 模块卡片 > ${mod.name} | ${unlocked ? 'unlocked' : 'locked'}`}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>{mod.icon}</div>
                <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{mod.name}</div>
                {unlocked ? (
                  <Tag color="success" style={{ margin: 0 }}>✅ 已解锁</Tag>
                ) : (
                  <>
                    <Tag color="warning" style={{ margin: 0, marginBottom: 8 }}>🔒 升级解锁</Tag>
                    <br />
                    <Button
                      type="primary"
                      size="small"
                      onClick={(e) => { e.stopPropagation(); handleUpgrade(); }}
                      data-dev={`应用商店 > 模块卡片 > ${mod.name} > 升级按钮 | upgrade`}
                    >
                      {UPGRADE_LABEL[tier]}
                    </Button>
                  </>
                )}
              </Card>
            </Col>
          );
        })}
      </Row>
    </div>
  );
}
