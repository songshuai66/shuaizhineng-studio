import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Statistic, Button, Space, Modal, Form, Input, InputNumber, Select, Switch, message } from 'antd';
import { PlusOutlined, SwapOutlined } from '@ant-design/icons';
import useFinanceHandlers from './hooks/useFinanceHandlers';
import AccountCard from './components/AccountCard';
import TransferModal from './components/TransferModal';
import request from '../../utils/request';

const ACCOUNT_TYPES = ['银行账户', '微信', '支付宝', '现金', '其他'].map(t => ({ label: t, value: t }));

export default function FinanceAccounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form] = Form.useForm();

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/finance-accounts');
      setAccounts(res.data?.list || []);
    } catch {} finally { setLoading(false); }
  }, []);

  const { handleCreate, handleUpdate } = useFinanceHandlers('/finance-accounts', fetchAccounts);

  useEffect(() => { fetchAccounts(); }, []);

  const stats = React.useMemo(() => ({
    totalBalance: accounts.reduce((s, a) => s + (a.balance || 0), 0),
    activeCount: accounts.filter(a => a.status === 1).length,
    totalCount: accounts.length,
  }), [accounts]);

  const handleAdd = useCallback(() => {
    setEditingAccount(null);
    form.resetFields();
    setModalOpen(true);
  }, [form]);

  const handleEdit = useCallback((account) => {
    setEditingAccount(account);
    form.setFieldsValue(account);
    setModalOpen(true);
  }, [form]);

  const handleDisable = useCallback(async (account) => {
    Modal.confirm({
      title: account.status === 0 ? '确认启用该账户？' : '确认禁用该账户？',
      onOk: async () => {
        try {
          await request.put(`/finance-accounts/${account.id}`, { status: account.status === 0 ? 1 : 0 });
          message.success(account.status === 0 ? '已启用' : '已禁用');
          fetchAccounts();
        } catch { message.error('操作失败'); }
      },
    });
  }, [fetchAccounts]);

  const handleModalOk = useCallback(async () => {
    try {
      const values = await form.validateFields();
      const ok = editingAccount
        ? await handleUpdate(editingAccount.id, values)
        : await handleCreate(values);
      if (ok) { setModalOpen(false); form.resetFields(); }
    } catch {}
  }, [editingAccount, form, handleCreate, handleUpdate]);

  const handleTransferOk = useCallback(async (values) => {
    try {
      await request.post('/finance-accounts/transfer', values);
      message.success('转账成功');
      setTransferOpen(false);
      fetchAccounts();
    } catch { message.error('转账失败'); }
  }, [fetchAccounts]);

  return (
    <div data-dev="账户管理 | finance_accounts">
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card size="small" data-dev="账户管理 > 统计 | 总余额"><Statistic title="账户总余额" value={stats.totalBalance} prefix="¥" precision={0} styles={{ content: { color: '#1677ff' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="账户管理 > 统计 | 活跃账户"><Statistic title="活跃账户" value={stats.activeCount} suffix={`/ ${stats.totalCount}`} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="账户管理 > 统计 | 账户总数"><Statistic title="账户总数" value={stats.totalCount} styles={{ content: { color: '#722ed1' } }} /></Card></Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}
        title={<span data-dev="账户管理 | 账户列表">账户管理</span>}
        extra={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}
              data-dev="账户管理 > 工具栏 | 新增账户">新增账户</Button>
            <Button icon={<SwapOutlined />} onClick={() => setTransferOpen(true)}
              data-dev="账户管理 > 工具栏 | 转账">转账</Button>
          </Space>
        }>
        <Row gutter={[16, 16]}>
          {accounts.map(account => (
            <Col key={account.id} xs={24} sm={12} md={8} lg={6}>
              <AccountCard account={account} onEdit={handleEdit} onDisable={handleDisable} />
            </Col>
          ))}
          {!loading && accounts.length === 0 && (
            <Col span={24} style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无账户，点击上方按钮添加</Col>
          )}
        </Row>
      </Card>

      <Modal title={editingAccount ? '编辑账户' : '新增账户'} open={modalOpen}
        onOk={handleModalOk} onCancel={() => { setModalOpen(false); form.resetFields(); }} destroyOnHidden>
        <Form form={form} layout="vertical" initialValues={{ status: 1 }}>
          <Form.Item name="name" label="账户名称" rules={[{ required: true }]} data-dev="账户弹窗 > 表单 | 账户名称">
            <Input placeholder="如：公司对公账户、微信商户号" />
          </Form.Item>
          <Form.Item name="type" label="账户类型" rules={[{ required: true }]} data-dev="账户弹窗 > 表单 | 账户类型">
            <Select options={ACCOUNT_TYPES} placeholder="选择账户类型" />
          </Form.Item>
          <Form.Item name="account_no" label="账号" data-dev="账户弹窗 > 表单 | 账号">
            <Input placeholder="银行卡号/商户号" />
          </Form.Item>
          <Form.Item name="balance" label="当前余额" data-dev="账户弹窗 > 表单 | 余额">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="remark" label="备注" data-dev="账户弹窗 > 表单 | 备注">
            <Input.TextArea rows={2} />
          </Form.Item>
          {editingAccount && (
            <Form.Item name="status" label="状态" valuePropName="checked" getValueFromEvent={v => v ? 1 : 0} data-dev="账户弹窗 > 表单 | 状态">
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <TransferModal open={transferOpen} onOk={handleTransferOk}
        onCancel={() => setTransferOpen(false)} accounts={accounts} />
    </div>
  );
}
