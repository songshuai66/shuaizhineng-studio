// client/src/pages/System/FeatureFlagsManage.jsx
import React, { useState, useEffect } from 'react';
import { Card, Table, Select, Tag, Switch, message, Input, Button } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const MODULE_LABELS = {
  dashboard: '工作台', customers: '客户管理', designs: '方案设计', projects: '项目管理',
  products: '产品管理', inventory: '库存管理', purchasing: '采购管理', service: '售后管理',
  contracts: '电子合同', finance: '财务管理', statistics: '数据统计', system: '系统管理',
};

const FeatureFlagsManage = () => {
  const [subs, setSubs] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [flags, setFlags] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    request.get('/subscriptions').then(res => {
      if (res.code === 200) setSubs(res.data);
    });
  }, []);

  const loadFlags = async (tenantId) => {
    setSelectedTenant(tenantId);
    setLoading(true);
    try {
      const res = await request.get(`/api/feature-flags/${tenantId}`);
      if (res.code === 200) setFlags(res.data.flags || {});
    } catch (err) { message.error('加载失败'); }
    setLoading(false);
  };

  const handleToggle = async (moduleKey, enabled) => {
    const newFlags = { ...flags, [moduleKey]: { ...flags[moduleKey], enabled } };
    setFlags(newFlags);
    setSaving(true);
    try {
      const flagBody = {};
      Object.entries(newFlags).forEach(([k, v]) => { flagBody[k] = v.enabled; });
      await request.put(`/api/feature-flags/${selectedTenant}`, { flags: flagBody });
    } catch (err) { message.error('保存失败'); loadFlags(selectedTenant); }
    setSaving(false);
  };

  const columns = [
    { title: '模块', dataIndex: 'module_key', render: k => MODULE_LABELS[k] || k, width: 120 },
    { title: '状态', dataIndex: 'enabled', render: (v, record) => (
        <Switch checked={v} loading={saving} onChange={(val) => handleToggle(record.module_key, val)} />
      ), width: 80 },
    { title: '来源', dataIndex: 'source', render: s => (
        <Tag color={s === 'tier_default' ? 'blue' : 'orange'}>{s === 'tier_default' ? '套餐默认' : '平台覆盖'}</Tag>
      ), width: 100 },
  ];

  const flagList = Object.entries(flags).map(([k, v]) => ({ module_key: k, enabled: v.enabled, source: v.source }));

  return (
    <div style={{ padding: 24 }}>
      <Card title="Feature Flag 管理">
        <div style={{ marginBottom: 16 }}>
          <Select
            showSearch
            placeholder="选择租户"
            style={{ width: 300 }}
            filterOption={(input, option) => option.label.toLowerCase().includes(input.toLowerCase())}
            options={subs.map(s => ({ label: `${s.tenant_id} (${s.tier})`, value: s.tenant_id }))}
            onChange={loadFlags}
          />
        </div>
        {selectedTenant && (
          <Table dataSource={flagList} columns={columns} rowKey="module_key" loading={loading} pagination={false} size="small" />
        )}
      </Card>
    </div>
  );
};

export default FeatureFlagsManage;
