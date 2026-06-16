// client/src/pages/System/SubscriptionManage.jsx
import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Modal, Form, Select, InputNumber, Tag, Space, message, Popconfirm } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const TIER_LABELS = { personal: '单人版', team: '团队版', enterprise: '企业版' };
const TIER_COLORS = { personal: 'default', team: 'blue', enterprise: 'orange' };

const SubscriptionManage = () => {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [generatedKey, setGeneratedKey] = useState(null);
  const [form] = Form.useForm();

  const loadKeys = async () => {
    setLoading(true);
    try {
      const res = await request.get('/license/list');
      if (res.code === 200) setKeys(res.data);
    } catch (err) { message.error('加载失败'); }
    setLoading(false);
  };

  useEffect(() => { loadKeys(); }, []);

  const handleGenerate = async (values) => {
    try {
      const res = await request.post('/license/generate', values);
      if (res.code === 200) {
        setGeneratedKey(res.data.license_key);
        setModalOpen(true);
        form.resetFields();
        loadKeys();
      }
    } catch (err) { message.error('生成失败'); }
  };

  const handleRevoke = async (id) => {
    try {
      await request.post('/license/revoke', { id });
      message.success('已吊销');
      loadKeys();
    } catch (err) { message.error('操作失败'); }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: '套餐', dataIndex: 'tier', render: t => <Tag color={TIER_COLORS[t]}>{TIER_LABELS[t] || t}</Tag>, width: 100 },
    { title: '最大人数', dataIndex: 'max_users', width: 80 },
    { title: '有效期(天)', dataIndex: 'duration_days', width: 80 },
    { title: '状态', dataIndex: 'status', render: s => {
      const m = { unused: { color: 'green', text: '未使用' }, activated: { color: 'blue', text: '已激活' }, revoked: { color: 'red', text: '已吊销' } };
      const info = m[s] || { color: 'default', text: s };
      return <Tag color={info.color}>{info.text}</Tag>;
    }, width: 90 },
    { title: '激活者', dataIndex: 'activated_by', width: 120 },
    { title: '激活时间', dataIndex: 'activated_at', render: v => v ? new Date(v).toLocaleDateString('zh-CN') : '-', width: 110 },
    { title: '创建时间', dataIndex: 'created_at', render: v => v ? new Date(v).toLocaleDateString('zh-CN') : '-', width: 110 },
    {
      title: '操作', width: 80,
      render: (_, record) => record.status === 'unused' ? (
        <Popconfirm title="确认吊销该 License Key？" onConfirm={() => handleRevoke(record.id)}>
          <Button size="small" danger>吊销</Button>
        </Popconfirm>
      ) : null,
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card title="License Key 管理" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>生成新 Key</Button>}>
        <Table dataSource={keys} columns={columns} rowKey="id" loading={loading} size="small" />
      </Card>

      <Modal title="生成 License Key" open={modalOpen && !generatedKey} onCancel={() => { setModalOpen(false); setGeneratedKey(null); }} footer={null}>
        <Form form={form} layout="vertical" onFinish={handleGenerate}>
          <Form.Item name="tier" label="套餐" rules={[{ required: true }]}>
            <Select options={[
              { label: '单人版 (¥99/月)', value: 'personal' },
              { label: '团队版 (¥299/月)', value: 'team' },
              { label: '企业版 (¥599/月)', value: 'enterprise' },
            ]} />
          </Form.Item>
          <Form.Item name="max_users" label="最大用户数" initialValue={5}>
            <InputNumber min={1} max={1000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="duration_days" label="有效天数" initialValue={365}>
            <InputNumber min={1} max={36500} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" block>生成</Button></Form.Item>
        </Form>
      </Modal>

      <Modal title="License Key 已生成" open={!!generatedKey} onCancel={() => { setModalOpen(false); setGeneratedKey(null); }} footer={<Button onClick={() => { setModalOpen(false); setGeneratedKey(null); }}>关闭</Button>}>
        <Card style={{ background: '#f6ffed', border: '1px solid #b7eb8f', marginBottom: 16 }}>
          <div style={{ fontFamily: 'monospace', fontSize: 18, textAlign: 'center', padding: 16, wordBreak: 'break-all' }}>
            {generatedKey}
          </div>
        </Card>
        <p style={{ color: '#ff4d4f', fontSize: 13 }}>请立即复制并保存！关闭后无法再次查看。</p>
      </Modal>
    </div>
  );
};

export default SubscriptionManage;
