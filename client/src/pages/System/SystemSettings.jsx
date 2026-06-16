import React, { useState, useEffect, useMemo } from 'react';
import { Card, Typography, Tag, Skeleton } from 'antd';
import {
  TeamOutlined, SettingOutlined, ShopOutlined, UserOutlined,
  SafetyOutlined, ApartmentOutlined, CrownOutlined, AppstoreOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import UnifiedPanel from './UnifiedPanel';
import TenantSettings from './TenantSettings';
import AppStore from './AppStore';

const { Text } = Typography;

const TABS = [
  { key: 'people', label: '用户与权限', icon: <TeamOutlined />, component: UnifiedPanel },
  { key: 'tenant', label: '租户设置', icon: <SettingOutlined />, component: TenantSettings },
  { key: 'store', label: '应用商店', icon: <ShopOutlined />, component: AppStore },
];

const TIER_LABELS = { personal: '单人版', team: '团队版', enterprise: '企业版' };

// 增值模块列表（与应用商店一致）
const STORE_MODULES = ['装修管理', '高级财务', '智能调试', '数据分析', '多仓库', 'API 接入'];

function parseJWT(token) {
  try { return JSON.parse(atob(token.split('.')[1])); } catch { return {}; }
}

const metricStyle = { display: 'flex', alignItems: 'center', gap: 4 };

const Metric = ({ icon, value, label, color }) => (
  <div style={metricStyle}>
    <span style={{ color, fontSize: 13 }}>{icon}</span>
    <Text strong style={{ fontSize: 15, color: '#1a1a1d' }}>{value ?? '—'}</Text>
    <Text type="secondary" style={{ fontSize: 11 }}>{label}</Text>
  </div>
);

const SystemSettings = () => {
  const [activeTab, setActiveTab] = useState('people');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    people: { users: 0, totalUsers: 0, roles: 0, departments: 0 },
    tenant: { plan: '—', users: 0, expires: '—' },
    store: { enabled: 0, total: STORE_MODULES.length },
  });

  const jwt = useMemo(() => parseJWT(localStorage.getItem('token') || ''), []);
  const flags = useMemo(() => jwt.feature_flags || {}, [jwt]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [rolesRes, deptRes, userRes, subRes] = await Promise.all([
          request.get('/roles'),
          request.get('/departments'),
          request.get('/users'),
          request.get('/subscriptions'),
        ]);
        const users = userRes.data || [];
        const subs = subRes.data || [];
        const sub = subs[0] || {};
        const planKey = sub.plan || jwt.tier || 'team';

        setStats({
          people: {
            users: users.filter(u => u.status === 1).length,
            totalUsers: users.length,
            roles: (rolesRes.data || []).length,
            departments: (deptRes.data || []).length,
          },
          tenant: {
            plan: TIER_LABELS[planKey] || planKey,
            users: users.length,
            expires: sub.expires_at ? sub.expires_at.slice(0, 10) : '—',
          },
          store: {
            total: STORE_MODULES.length,
          },
        });
      } catch {
        setStats(prev => ({
          ...prev,
          tenant: { plan: TIER_LABELS[jwt.tier] || '团队版', users: 0, expires: '—' },
        }));
      }
      setLoading(false);
    })();
  }, []); // eslint-disable-line

  const ActiveComponent = TABS.find(t => t.key === activeTab)?.component;

  return (
    <div style={{ padding: '0 0 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 620, letterSpacing: '-0.01em', margin: 0 }}>系统管理</h1>
        <Text type="secondary" style={{ fontSize: 13, marginTop: 2 }}>管理角色、部门、用户、租户和应用商店</Text>
      </div>

      {/* 概览卡片（点击切 Tab） */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          {[1, 2, 3].map(i => <Skeleton key={i} active paragraph={{ rows: 1 }} />)}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
          {/* --- 用户与权限 --- */}
          <Card
            size="small"
            hoverable
            onClick={() => setActiveTab('people')}
            style={{
              borderRadius: 10, cursor: 'pointer',
              borderTop: activeTab === 'people' ? '3px solid #597ef7' : '3px solid transparent',
              boxShadow: activeTab === 'people' ? '0 4px 16px rgba(89,126,247,0.12)' : undefined,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, background: '#eef3ff', color: '#597ef7' }}>
                <TeamOutlined />
              </div>
              <Text strong style={{ fontSize: 13 }}>用户与权限</Text>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Metric icon={<UserOutlined />} value={stats.people.users} label="启用" color="#597ef7" />
              <Metric icon={<SafetyOutlined />} value={stats.people.roles} label="角色" color="#a855f7" />
              <Metric icon={<ApartmentOutlined />} value={stats.people.departments} label="部门" color="#16a34a" />
            </div>
          </Card>

          {/* --- 租户设置 --- */}
          <Card
            size="small"
            hoverable
            onClick={() => setActiveTab('tenant')}
            style={{
              borderRadius: 10, cursor: 'pointer',
              borderTop: activeTab === 'tenant' ? '3px solid #d97706' : '3px solid transparent',
              boxShadow: activeTab === 'tenant' ? '0 4px 16px rgba(217,119,6,0.12)' : undefined,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, background: '#fef3c7', color: '#d97706' }}>
                <SettingOutlined />
              </div>
              <Text strong style={{ fontSize: 13 }}>租户设置</Text>
              <Tag color="orange" style={{ fontSize: 10, lineHeight: '16px', marginLeft: 'auto' }}>{stats.tenant.plan}</Tag>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Metric icon={<CrownOutlined />} value={stats.tenant.users} label="员工" color="#d97706" />
              <span style={{ fontSize: 11, color: '#9ca3af', alignSelf: 'center' }}>
                到期 {stats.tenant.expires}
              </span>
            </div>
          </Card>

          {/* --- 应用商店 --- */}
          <Card
            size="small"
            hoverable
            onClick={() => setActiveTab('store')}
            style={{
              borderRadius: 10, cursor: 'pointer',
              borderTop: activeTab === 'store' ? '3px solid #a855f7' : '3px solid transparent',
              boxShadow: activeTab === 'store' ? '0 4px 16px rgba(168,85,247,0.12)' : undefined,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, background: '#f3e8ff', color: '#a855f7' }}>
                <ShopOutlined />
              </div>
              <Text strong style={{ fontSize: 13 }}>应用商店</Text>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                共 {stats.store.total} 个增值模块
              </Text>
            </div>
          </Card>
        </div>
      )}

      {/* 内容区 */}
      <div style={{
        background: '#fff', borderRadius: 10, padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)', border: '1px solid #e5e7eb',
      }}>
        {ActiveComponent ? <ActiveComponent /> : null}
      </div>
    </div>
  );
};

export default SystemSettings;
