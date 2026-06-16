import { useState, useEffect } from 'react';
import { Card, Layout, Menu, Form, Input, Select, Button, List, Space, message, InputNumber } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { CONSTRUCTION_CATEGORIES, EXPORT_GROUP_BY } from './constants';

const { Sider, Content } = Layout;

function FieldDisplayPanel({ settings }) {
  const categories = Array.isArray(settings.default_categories) ? settings.default_categories : CONSTRUCTION_CATEGORIES;
  return (
    <Card title="字段显示配置" style={{ borderRadius: 14 }}>
      <div style={{ padding: 16, background: '#f5f5f7', borderRadius: 8 }}>
        <p>🔒 系统锁定：报价单号、创建时间</p>
        <p>📌 模块预设：报价名称、模式、客户、项目、面积、总价、状态</p>
        <p>✏️ 自定义：施工阶段({categories.length}个)、材料品牌规格、工艺要求、备注</p>
      </div>
    </Card>
  );
}

function CategoryPanel({ settings, onSave }) {
  const categories = Array.isArray(settings.default_categories) ? [...settings.default_categories] : [...CONSTRUCTION_CATEGORIES];
  const [cats, setCats] = useState(categories);
  const [newCat, setNewCat] = useState('');

  useEffect(() => {
    const catsFromSettings = Array.isArray(settings.default_categories) ? [...settings.default_categories] : [...CONSTRUCTION_CATEGORIES];
    setCats(catsFromSettings);
  }, [settings.default_categories]);

  const addCategory = () => {
    if (!newCat.trim()) return;
    if (cats.includes(newCat.trim())) { message.warning('已存在'); return; }
    const updated = [...cats, newCat.trim()];
    setCats(updated);
    setNewCat('');
    onSave('default_categories', updated);
  };

  const removeCategory = (cat) => {
    if (CONSTRUCTION_CATEGORIES.includes(cat)) { message.warning('默认分类不可删除'); return; }
    const updated = cats.filter(c => c !== cat);
    setCats(updated);
    onSave('default_categories', updated);
  };

  return (
    <Card title="施工阶段分类" style={{ borderRadius: 14 }}>
      <Space style={{ marginBottom: 16 }}>
        <Input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="新阶段名称" style={{ width: 200 }} onPressEnter={addCategory} />
        <Button type="primary" icon={<PlusOutlined />} onClick={addCategory}>添加</Button>
      </Space>
      <List bordered dataSource={cats} renderItem={c => (
        <List.Item actions={CONSTRUCTION_CATEGORIES.includes(c) ? [] : [
          <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeCategory(c)} />
        ]}>
          {c} {CONSTRUCTION_CATEGORIES.includes(c) && <span style={{ color: '#86868b', fontSize: 12, marginLeft: 8 }}>默认</span>}
        </List.Item>
      )} />
    </Card>
  );
}

function DefaultFeePanel({ settings, onSave }) {
  const [mgmtRate, setMgmtRate] = useState(settings.default_fee_mgmt_rate || '5');
  const [designRate, setDesignRate] = useState(settings.default_fee_design_rate || '0');
  const [exportGroupBy, setExportGroupBy] = useState(settings.export_group_by || 'category');

  useEffect(() => {
    setMgmtRate(settings.default_fee_mgmt_rate || '5');
    setDesignRate(settings.default_fee_design_rate || '0');
    setExportGroupBy(settings.export_group_by || 'category');
  }, [settings.default_fee_mgmt_rate, settings.default_fee_design_rate, settings.export_group_by]);

  return (
    <Card title="默认费用 & 导出偏好" style={{ borderRadius: 14 }}>
      <Form layout="vertical">
        <Form.Item label="管理费（%）" extra="按施工小计的百分比">
          <InputNumber value={Number(mgmtRate)} min={0} max={100} style={{ width: 120 }}
            onChange={v => { setMgmtRate(String(v || 0)); onSave('default_fee_mgmt_rate', String(v || 0)); }} />
        </Form.Item>
        <Form.Item label="设计费（¥/㎡）" extra="按面积计算的固定费用">
          <InputNumber value={Number(designRate)} min={0} style={{ width: 120 }}
            onChange={v => { setDesignRate(String(v || 0)); onSave('default_fee_design_rate', String(v || 0)); }} />
        </Form.Item>
        <Form.Item label="导出默认分组" extra="报价单导出时默认的分组方式">
          <Select value={exportGroupBy} style={{ width: 150 }}
            onChange={v => { setExportGroupBy(v); onSave('export_group_by', v); }}
            options={EXPORT_GROUP_BY.map(e => ({ label: e.label, value: e.value }))} />
        </Form.Item>
      </Form>
    </Card>
  );
}

export default function RenovationSettings() {
  const [menuKey, setMenuKey] = useState('fields');
  const [settings, setSettings] = useState({});

  useEffect(() => {
    request.get('/renovation-settings').then(res => setSettings(res.data || {}));
  }, []);

  const handleSave = async (key, value) => {
    try {
      await request.put('/renovation-settings', { [key]: value });
      setSettings(prev => ({ ...prev, [key]: value }));
      message.success('已保存');
    } catch (e) { message.error('保存失败'); }
  };

  return (
    <Layout style={{ background: 'transparent', minHeight: 400 }}>
      <Sider width={180} style={{ background: 'transparent', marginRight: 16 }}>
        <Menu mode="inline" selectedKeys={[menuKey]} onClick={({ key }) => setMenuKey(key)}
          items={[{ key: 'fields', label: '字段显示' }, { key: 'categories', label: '施工阶段' }, { key: 'fees', label: '默认费用' }]}
          style={{ borderRadius: 14, border: '1px solid #f0f0f0' }} />
      </Sider>
      <Content>
        {menuKey === 'fields' && <FieldDisplayPanel settings={settings} />}
        {menuKey === 'categories' && <CategoryPanel settings={settings} onSave={handleSave} />}
        {menuKey === 'fees' && <DefaultFeePanel settings={settings} onSave={handleSave} />}
      </Content>
    </Layout>
  );
}
