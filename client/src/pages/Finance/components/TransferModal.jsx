import React from 'react';
import { Modal, Form, Select, InputNumber, Input } from 'antd';

export default function TransferModal({ open, onOk, onCancel, accounts = [] }) {
  const [form] = Form.useForm();

  React.useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await onOk(values);
      form.resetFields();
    } catch {}
  };

  return (
    <Modal title="账户转账" open={open} onOk={handleOk} onCancel={onCancel} destroyOnHidden width={420}>
      <Form form={form} layout="vertical">
        <Form.Item name="from_account_id" label="转出账户" rules={[{ required: true }]} data-dev="转账弹窗 > 表单 | 转出账户">
          <Select options={accounts.filter(a => a.status === 1).map(a => ({ label: `${a.name} (¥${Number(a.balance || 0).toLocaleString()})`, value: a.id }))} showSearch optionFilterProp="label" placeholder="选择转出账户" />
        </Form.Item>
        <Form.Item name="to_account_id" label="转入账户" rules={[{ required: true }]} data-dev="转账弹窗 > 表单 | 转入账户">
          <Select options={accounts.filter(a => a.status === 1).map(a => ({ label: a.name, value: a.id }))} showSearch optionFilterProp="label" placeholder="选择转入账户" />
        </Form.Item>
        <Form.Item name="amount" label="转账金额" rules={[{ required: true }]} data-dev="转账弹窗 > 表单 | 转账金额">
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} prefix="¥" />
        </Form.Item>
        <Form.Item name="remark" label="备注" data-dev="转账弹窗 > 表单 | 备注">
          <Input placeholder="转账说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
