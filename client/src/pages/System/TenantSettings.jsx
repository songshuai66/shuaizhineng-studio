import React, { useState, useEffect, useMemo } from 'react';
import { Card, Descriptions, Tag, Typography, Row, Col, Badge, Switch, message } from 'antd';
import { CheckCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import request from '../../utils/request';

const { Title, Text } = Typography;

const MODULE_LABELS = {
  dashboard: '工作台', customers: '客户管理', designs: '方案设计', projects: '项目管理',
  products: '产品管理', inventory: '库存管理', purchasing: '采购管理', service: '售后管理',
  contracts: '电子合同', finance: '财务管理', statistics: '数据统计', system: '系统管理',
  'finance:ar_ap': '应收应付', 'finance:invoice': '发票管理', 'finance:report': '财务报表', 'finance:budget': '预算管理',
};

const TIER_LABELS = { personal: '单人版', team: '团队版', enterprise: '企业版' };
const TIER_COLORS = { personal: 'default', team: 'blue', enterprise: 'purple' };

function parseJWT(token) {
  try {
    const payload = token.split('.')[1];
    return JSON.parse(atob(payload));
  } catch { return {}; }
}

const TenantSettings = () => {
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [jwt] = useState(() => parseJWT(localStorage.getItem('token') || ''));
  const [localFlags, setLocalFlags] = useState({});

  const isSuperAdmin = Array.isArray(jwt.permissions) && jwt.permissions.includes('*');

  useEffect(() => {
    (async () => {
      try {
        const res = await request.get('/subscriptions');
        if (res.code === 200) {
          const mySub = res.data.find(s => s.tenant_id === jwt.tenant_slug) || res.data[0];
          setSub(mySub);
        }
      } catch { message.error('加载租户信息失败'); }
      setLoading(false);
    })();
  }, []);

  const flags = useMemo(() => jwt.feature_flags || {}, [jwt.feature_flags]);
  // 优先从 localStorage 读 overrides（实时），JWT 兜底（首次登录）
  const overrides = useMemo(() => {
    const stored = JSON.parse(localStorage.getItem('user') || '{}');
    return stored.tenant_overrides || jwt.tenant_overrides || {};
  }, [jwt.tenant_overrides]);

  // 本地覆盖状态初始化
  useEffect(() => {
    if (isSuperAdmin && Object.keys(localFlags).length === 0) {
      const initial = {};
      Object.entries(flags).forEach(([key, val]) => { initial[key] = val; });
      // 已隐藏的模块也反映到初始状态
      Object.entries(overrides).forEach(([key, val]) => { initial[key] = val; });
      setLocalFlags(initial);
    }
  }, [isSuperAdmin]); // eslint-disable-line

  const handleToggle = async (key, enabled) => {
    const next = { ...localFlags, [key]: enabled };
    setLocalFlags(next);
    setSaving(true);
    try {
      await request.put('/feature-flags', { flags: { [key]: enabled } });
      // 同步更新 localStorage — 侧边栏和分类立即生效
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      userData.feature_flags = { ...(userData.feature_flags || {}), [key]: enabled };
      userData.tenant_overrides = { ...(userData.tenant_overrides || {}), [key]: enabled };
      localStorage.setItem('user', JSON.stringify(userData));
      // 通知 MainLayout 侧边栏立即刷新，无需重新登录
      window.dispatchEvent(new CustomEvent('feature-flags-changed'));
      message.success(`已${enabled ? '显示' : '隐藏'}「${MODULE_LABELS[key] || key}」`);
    } catch (err) {
      message.error('保存失败，请重试');
      setLocalFlags(Object.fromEntries(
        Object.entries(flags).map(([k, v]) => [k, v])
      ));
    }
    setSaving(false);
  };

  // 分类逻辑：用 JWT 的 flags 判断是否在套餐内，用 localFlags 跟踪隐藏状态
  const allModuleKeys = [...new Set([...Object.keys(flags), ...Object.keys(overrides)])];
  const inPlanModules = allModuleKeys.filter(k => flags[k] === true || overrides[k] === false);
  const outOfPlanModules = allModuleKeys.filter(k => flags[k] === false && overrides[k] !== false);
  const visibleModules = inPlanModules.filter(k => localFlags[k] !== false);
  const hiddenModules = inPlanModules.filter(k => localFlags[k] === false);

  const renderModuleCard = (key, isOn, showSwitch) => (
    <Col span={8} key={key}>
      <div style={{
        padding: '10px 14px', borderRadius: 8,
        background: !isOn ? '#fff7e6' : '#f6ffed',
        border: !isOn ? '1px solid #ffd591' : '1px solid #b7eb8f',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        {isOn
          ? <CheckCircleFilled style={{ color: '#52c41a', fontSize: 14 }} />
          : <Tag color="orange" style={{ margin: 0, fontSize: 11, lineHeight: '16px' }}>已隐藏</Tag>
        }
        <Text style={{ flex: 1 }}>{MODULE_LABELS[key] || key}</Text>
        {showSwitch && (
          <Switch size="small" checked={isOn} loading={saving} onChange={(v) => handleToggle(key, v)} />
        )}
      </div>
    </Col>
  );

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>租户设置</Title>
        {isSuperAdmin && <Tag color="blue">管理员模式</Tag>}
      </div>

      {/* 套餐信息 */}
      <Card title="当前套餐" style={{ marginBottom: 16 }} loading={loading}>
        <Descriptions column={2} size="small">
          <Descriptions.Item label="套餐">
            <Tag color={TIER_COLORS[jwt.tier] || 'default'}>{TIER_LABELS[jwt.tier] || jwt.tier || '—'}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Badge status={sub?.status === 'active' ? 'success' : 'default'} text={sub?.status === 'active' ? '运行中' : '已停用'} />
          </Descriptions.Item>
          <Descriptions.Item label="租户标识">{jwt.tenant_slug || '—'}</Descriptions.Item>
          <Descriptions.Item label="用户上限">{sub?.max_users || '—'} 人</Descriptions.Item>
          {sub?.started_at && (
            <Descriptions.Item label="开通时间">{new Date(sub.started_at).toLocaleDateString('zh-CN')}</Descriptions.Item>
          )}
          {sub?.expires_at && (
            <Descriptions.Item label="到期时间">{new Date(sub.expires_at).toLocaleDateString('zh-CN')}</Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {/* 已开通模块 */}
      <Card
        title={`已开通模块（${visibleModules.length}）`}
        style={{ marginBottom: 16 }}
        extra={isSuperAdmin ? <Text type="secondary" style={{ fontSize: 12 }}>关闭开关可隐藏模块，重新登录后生效</Text> : null}
      >
        <Row gutter={[12, 12]}>
          {visibleModules.map((key) => renderModuleCard(key, true, isSuperAdmin))}
        </Row>
      </Card>

      {/* 已隐藏模块 — 仅超管可见 */}
      {isSuperAdmin && hiddenModules.length > 0 && (
        <Card
          title={`已隐藏模块（${hiddenModules.length}）`}
          style={{ marginBottom: 16 }}
          extra={<Text type="secondary" style={{ fontSize: 12 }}>这些模块已开通但被隐藏，对租户下所有用户生效</Text>}
        >
          <Row gutter={[12, 12]}>
            {hiddenModules.map((key) => renderModuleCard(key, false, true))}
          </Row>
        </Card>
      )}

      {/* 未开通模块 */}
      {outOfPlanModules.length > 0 && (
        <Card title={`未开通模块（${outOfPlanModules.length}）`} extra={<Text type="secondary" style={{ fontSize: 12 }}>需联系管理员升级套餐</Text>}>
          <Row gutter={[12, 12]}>
            {outOfPlanModules.map((key) => (
              <Col span={8} key={key}>
                <div style={{
                  padding: '10px 14px', borderRadius: 8, background: '#fafafa',
                  border: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <CloseCircleFilled style={{ color: '#d9d9d9', fontSize: 14 }} />
                  <Text type="secondary">{MODULE_LABELS[key] || key}</Text>
                </div>
              </Col>
            ))}
          </Row>
        </Card>
      )}
    </div>
  );
};

export default TenantSettings;
