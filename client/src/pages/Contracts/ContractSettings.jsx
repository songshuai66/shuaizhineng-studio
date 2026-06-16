import { useState, useEffect } from 'react';
import { Card, Input, Button, List, Space, message, Layout, Menu } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { CONTRACT_TYPES } from './constants';

const { Sider, Content } = Layout;

function FieldDisplayPanel() {
  return (
    <Card title="字段显示配置" style={{ borderRadius: 14 }}>
      <div style={{ padding: 16, background: '#f5f5f7', borderRadius: 8 }}>
        <p>🔒 系统锁定：合同编号、合同名称、创建时间</p>
        <p>📌 模块预设：客户、项目、合同类型、状态、金额</p>
        <p>✏️ 自定义：业务线、签署日期、到期日期、签章、备注</p>
      </div>
    </Card>
  );
}

function ContractTypePanel({ settings, onSave }) {
  const types = Array.isArray(settings.contract_types) ? [...settings.contract_types] : [...CONTRACT_TYPES];
  const [cats, setCats] = useState(types);
  const [newType, setNewType] = useState('');

  useEffect(() => {
    const fromSettings = Array.isArray(settings.contract_types) ? [...settings.contract_types] : [...CONTRACT_TYPES];
    setCats(fromSettings);
  }, [settings.contract_types]);

  const addType = () => {
    if (!newType.trim()) return;
    if (cats.includes(newType.trim())) { message.warning('已存在'); return; }
    const updated = [...cats, newType.trim()];
    setCats(updated);
    setNewType('');
    onSave('contract_types', updated);
  };

  const removeType = (t) => {
    if (CONTRACT_TYPES.includes(t)) { message.warning('默认类型不可删除'); return; }
    const updated = cats.filter(c => c !== t);
    setCats(updated);
    onSave('contract_types', updated);
  };

  return (
    <Card title="合同类型管理" style={{ borderRadius: 14 }}>
      <Space style={{ marginBottom: 16 }}>
        <Input value={newType} onChange={e => setNewType(e.target.value)} placeholder="新合同类型名称" style={{ width: 200 }} onPressEnter={addType} />
        <Button type="primary" icon={<PlusOutlined />} onClick={addType}>添加</Button>
      </Space>
      <List bordered dataSource={cats} renderItem={t => (
        <List.Item actions={CONTRACT_TYPES.includes(t) ? [] : [
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeType(t)} />
        ]}>
          {t} {CONTRACT_TYPES.includes(t) && <span style={{ color: '#86868b', fontSize: 12, marginLeft: 8 }}>默认</span>}
        </List.Item>
      )} />
    </Card>
  );
}

export default function ContractSettings() {
  const [menuKey, setMenuKey] = useState('fields');
  const [settings, setSettings] = useState({});

  useEffect(() => {
    request.get('/contract-settings').then(res => setSettings(res.data || {}));
  }, []);

  const handleSave = async (key, value) => {
    try {
      await request.put('/contract-settings', { [key]: value });
      setSettings(prev => ({ ...prev, [key]: value }));
      message.success('已保存');
    } catch (e) { message.error('保存失败'); }
  };

  return (
    <Layout style={{ background: 'transparent', minHeight: 400 }}>
      <Sider width={180} style={{ background: 'transparent', marginRight: 16 }}>
        <Menu mode="inline" selectedKeys={[menuKey]} onClick={({ key }) => setMenuKey(key)}
          items={[{ key: 'fields', label: '字段显示' }, { key: 'types', label: '合同类型' }]}
          style={{ borderRadius: 14, border: '1px solid #f0f0f0' }} />
      </Sider>
      <Content>
        {menuKey === 'fields' ? <FieldDisplayPanel /> : <ContractTypePanel settings={settings} onSave={handleSave} />}
      </Content>
    </Layout>
  );
}
