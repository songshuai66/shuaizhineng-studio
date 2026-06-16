import React from 'react';
import { Modal, Form, Select, InputNumber, DatePicker, Input } from 'antd';

export default function ArApWriteOffModal({ open, onOk, onCancel, accounts = [], type = 'ar', record }) {
  const [form] = Form.useForm();
  const isAr = type === 'ar';

  React.useEffect(() => {
    if (open) {
      form.resetFields();
      if (record) {
        const balance = (record.total_amount || 0) - (record.paid_amount || 0);
        form.setFieldsValue({
          amount: balance,
          remark: record.remark || '',
        });
      }
    }
  }, [open, form, record]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await onOk(values);
      form.resetFields();
    } catch {}
  };

  return (
    <Modal
      title={isAr ? '应收核销' : '应付核销'}
      open={open} onOk={handleOk} onCancel={onCancel}
      destroyOnHidden width={420}
      data-dev={isAr ? '应收核销弹窗 | ar_writeoff' : '应付核销弹窗 | ap_writeoff'}
    >
      <Form form={form} layout="vertical">
        {record && (
          <Form.Item label={isAr ? '应收对象' : '应付对象'}>
            <Input disabled value={record.customer_name || record.supplier_name || '-'} />
          </Form.Item>
        )}
        <Form.Item name="amount" label="核销金额" rules={[{ required: true, message: '请输入核销金额' }]}
          data-dev="核销弹窗 > 表单 | 核销金额">
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} prefix="¥" placeholder="输入核销金额" />
        </Form.Item>
        <Form.Item name="account_id" label="核销账户"
          data-dev="核销弹窗 > 表单 | 核销账户">
          <Select allowClear showSearch optionFilterProp="label"
            options={accounts.filter(a => a.status === 1).map(a => ({ label: a.name, value: a.id }))}
            placeholder="选择核销账户" />
        </Form.Item>
        <Form.Item name="transaction_on" label="核销日期"
          data-dev="核销弹窗 > 表单 | 核销日期">
          <DatePicker style={{ width: '100%' }} placeholder="选择日期" />
        </Form.Item>
        <Form.Item name="remark" label="备注"
          data-dev="核销弹窗 > 表单 | 备注">
          <Input placeholder="核销说明" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
