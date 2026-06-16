import { useState, useEffect } from 'react';
import { Card, InputNumber, Button, Space, message, Typography, Divider } from 'antd';
import request from '../../../utils/request';

const { Title, Text } = Typography;

export default function TimeoutSettingsPanel() {
  const [config, setConfig] = useState({ timeout_days: 7, auto_return_days: 14, max_overdue_limit: 10 });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    request.get('/customers/settings/timeout')
      .then(res => {
        const d = res.data?.data || res.data;
        if (d && d.timeout_days !== undefined) setConfig(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await request.put('/customers/settings/timeout', config);
      message.success('保存成功');
    } catch { message.error('保存失败'); }
    setSaving(false);
  };

  return (
    <Card title="超时策略设置" loading={loading} data-dev="客户设置 > 超时策略 | timeout_settings">
      <Title level={5} style={{ fontSize: 15 }}>跟进超时</Title>
      <Text type="secondary">客户保持「跟进中」状态，超过 N 天无跟进记录自动转为「跟进超时」</Text>
      <div style={{ marginTop: 12 }}>
        <Space>
          <Text>超时天数：</Text>
          <InputNumber min={1} max={365} value={config.timeout_days}
            onChange={v => setConfig({ ...config, timeout_days: v || 7 })} />
          <Text>天</Text>
        </Space>
      </div>

      <Divider />
      <Title level={5} style={{ fontSize: 15 }}>自动回池</Title>
      <Text type="secondary">超时后超过 M 天仍未跟进，自动取消分配回到客户池</Text>
      <div style={{ marginTop: 12 }}>
        <Space>
          <Text>回池天数：</Text>
          <InputNumber min={1} max={365} value={config.auto_return_days}
            onChange={v => setConfig({ ...config, auto_return_days: v || 14 })} />
          <Text>天</Text>
        </Space>
      </div>

      <Divider />
      <Title level={5} style={{ fontSize: 15 }}>分配限制</Title>
      <Text type="secondary">某顾问超时客户超过 Y 个时，暂停分配新客户</Text>
      <div style={{ marginTop: 12 }}>
        <Space>
          <Text>暂停阈值：</Text>
          <InputNumber min={1} max={100} value={config.max_overdue_limit}
            onChange={v => setConfig({ ...config, max_overdue_limit: v || 10 })} />
          <Text>个</Text>
        </Space>
      </div>

      <div style={{ marginTop: 24 }}>
        <Button type="primary" onClick={handleSave} loading={saving}>保存设置</Button>
      </div>
    </Card>
  );
}
