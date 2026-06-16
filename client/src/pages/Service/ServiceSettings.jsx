import { useState, useEffect } from 'react';
import { Card, Form, InputNumber, Select, Button, message, Space, Layout, Menu } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { LOGISTICS_PAYERS } from './constants';

const { Sider, Content } = Layout;

function FieldDisplayPanel() {
  return (
    <Card title="字段显示配置" style={{ borderRadius: 14 }}>
      <p style={{ color: '#86868b', fontSize: 13 }}>配置工单列表中各字段的显示/隐藏。</p>
      <div style={{ padding: 16, background: '#f5f5f7', borderRadius: 8 }}>
        <p>🔒 系统锁定：工单编号、标题、创建时间</p>
        <p>📌 模块预设：客户、项目、服务类型、状态、优先级</p>
        <p>✏️ 自定义：业务线、质保标记、费用、处理人、完成时间</p>
      </div>
    </Card>
  );
}

function FeeConfigPanel() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    request.get('/service-fee-config').then(res => {
      const data = res.data || {};
      form.setFieldsValue({
        visit_fee: Number(data.visit_fee) || 100,
        service_fee_per_hour: Number(data.service_fee_per_hour) || 200,
        free_installation_visits: Number(data.free_installation_visits) || 2,
        free_debugging_months: Number(data.free_debugging_months) || 12,
        logistics_payer: data.logistics_payer || 'platform',
        warranty_system_months: Number(data.warranty_system_months) || 12,
        warranty_lighting_months: Number(data.warranty_lighting_months) || 24,
        warranty_hardware_months: Number(data.warranty_hardware_months) || 12,
        warranty_motor_months: Number(data.warranty_motor_months) || 120,
      });
    }).catch(() => {});
  }, [form]);

  const handleSave = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      const configs = {};
      Object.entries(values).forEach(([k, v]) => { configs[k] = String(v); });
      await request.put('/service-fee-config', { configs });
      message.success('费用配置保存成功');
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '保存失败');
    } finally { setLoading(false); }
  };

  return (
    <Card title="费用配置" extra={<Button type="primary" icon={<SaveOutlined />} onClick={handleSave} loading={loading}>保存</Button>} style={{ borderRadius: 14 }}>
      <Form form={form} layout="vertical">
        <Card size="small" title="上门与服务费" style={{ marginBottom: 16 }}>
          <Space wrap size={24}>
            <Form.Item name="visit_fee" label="上门费（每次/¥）"><InputNumber min={0} style={{ width: 120 }} prefix="¥" /></Form.Item>
            <Form.Item name="service_fee_per_hour" label="服务费（每小时/¥）"><InputNumber min={0} style={{ width: 120 }} prefix="¥" /></Form.Item>
          </Space>
        </Card>
        <Card size="small" title="免费额度" style={{ marginBottom: 16 }}>
          <Space wrap size={24}>
            <Form.Item name="free_installation_visits" label="新增安装免费次数"><InputNumber min={0} style={{ width: 80 }} suffix="次" /></Form.Item>
            <Form.Item name="free_debugging_months" label="系统调试免费期限"><InputNumber min={0} style={{ width: 80 }} suffix="个月" /></Form.Item>
          </Space>
        </Card>
        <Card size="small" title="退换货" style={{ marginBottom: 16 }}>
          <Form.Item name="logistics_payer" label="物流费承担方"><Select options={LOGISTICS_PAYERS} style={{ width: 160 }} /></Form.Item>
        </Card>
        <Card size="small" title="我方质保期限">
          <Space wrap size={24}>
            <Form.Item name="warranty_system_months" label="全屋智能系统"><InputNumber min={0} style={{ width: 80 }} suffix="个月" /></Form.Item>
            <Form.Item name="warranty_lighting_months" label="灯具"><InputNumber min={0} style={{ width: 80 }} suffix="个月" /></Form.Item>
            <Form.Item name="warranty_hardware_months" label="智能硬件"><InputNumber min={0} style={{ width: 80 }} suffix="个月" /></Form.Item>
            <Form.Item name="warranty_motor_months" label="窗帘电机"><InputNumber min={0} style={{ width: 80 }} suffix="个月" /></Form.Item>
          </Space>
        </Card>
      </Form>
    </Card>
  );
}

function TimeoutPolicyPanel() {
  return (
    <Card title="超时策略" style={{ borderRadius: 14 }}>
      <Space wrap size={24}>
        <span>工单处理超时天数：</span>
        <InputNumber min={1} max={90} defaultValue={7} style={{ width: 80 }} suffix="天" />
      </Space>
      <p style={{ color: '#86868b', marginTop: 8, fontSize: 13 }}>超时工单行高亮红色背景，提醒处理人及时处理</p>
    </Card>
  );
}

export default function ServiceSettings() {
  const [menuKey, setMenuKey] = useState('fields');

  const menuItems = [
    { key: 'fields', label: '字段显示' },
    { key: 'fees', label: '费用配置' },
    { key: 'timeout', label: '超时策略' },
  ];

  const renderContent = () => {
    switch (menuKey) {
      case 'fields': return <FieldDisplayPanel />;
      case 'fees': return <FeeConfigPanel />;
      case 'timeout': return <TimeoutPolicyPanel />;
      default: return null;
    }
  };

  return (
    <Layout style={{ background: 'transparent', minHeight: 400 }}>
      <Sider width={180} style={{ background: 'transparent', marginRight: 16 }}>
        <Menu mode="inline" selectedKeys={[menuKey]} onClick={({ key }) => setMenuKey(key)}
          items={menuItems} style={{ borderRadius: 14, border: '1px solid #f0f0f0' }} />
      </Sider>
      <Content>{renderContent()}</Content>
    </Layout>
  );
}
