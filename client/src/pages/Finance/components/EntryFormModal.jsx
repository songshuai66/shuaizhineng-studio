import React from 'react';
import { Modal, Form, Input, InputNumber, Select, DatePicker, message } from 'antd';
import dayjs from 'dayjs';

const CATEGORY_OPTIONS = ['合同收款', '项目收款', '采购付款', '服务收入', '装修收款', '退款', '报销', '工资', '房租', '水电', '差旅', '转账', '其他']
  .map(v => ({ label: v, value: v }));

export default function EntryFormModal({ open, onOk, onCancel, accounts = [], projects = [], editItem }) {
  const [form] = Form.useForm();

  React.useEffect(() => {
    if (open) {
      if (editItem) {
        form.setFieldsValue({
          ...editItem,
          transaction_on: editItem.transaction_on ? dayjs(editItem.transaction_on) : null,
          type: editItem.type || (editItem.direction === '收入' ? 'income' : 'expense'),
        });
      } else {
        form.resetFields();
      }
    }
  }, [open, editItem, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (values.transaction_on) values.transaction_on = values.transaction_on.format('YYYY-MM-DD');
      await onOk(values);
      form.resetFields();
    } catch {}
  };

  return (
    <Modal title={editItem ? '编辑记录' : '新增收支记录'} open={open} onOk={handleOk} onCancel={onCancel} destroyOnHidden width={520}>
      <Form form={form} layout="vertical">
        <Form.Item name="transaction_on" label="日期" rules={[{ required: true }]} data-dev="记账弹窗 > 表单 | 日期">
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="type" label="方向" rules={[{ required: true }]} data-dev="记账弹窗 > 表单 | 方向">
          <Select options={[{ label: '收入', value: 'income' }, { label: '支出', value: 'expense' }]} />
        </Form.Item>
        <Form.Item name="category" label="类别" rules={[{ required: true }]} data-dev="记账弹窗 > 表单 | 类别">
          <Select options={CATEGORY_OPTIONS} showSearch />
        </Form.Item>
        <Form.Item name="amount" label="金额" rules={[{ required: true }]} data-dev="记账弹窗 > 表单 | 金额">
          <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
        </Form.Item>
        <Form.Item name="account_id" label="账户" data-dev="记账弹窗 > 表单 | 账户">
          <Select allowClear placeholder="选择账户" options={accounts.map(a => ({ label: `${a.name} (¥${Number(a.balance || 0).toLocaleString()})`, value: a.id }))} showSearch optionFilterProp="label" />
        </Form.Item>
        <Form.Item name="project_id" label="关联项目" data-dev="记账弹窗 > 表单 | 关联项目">
          <Select allowClear placeholder="选择关联项目" options={projects.map(p => ({ label: p.name, value: p.id }))} showSearch optionFilterProp="label" />
        </Form.Item>
        <Form.Item name="counterparty" label="对方" data-dev="记账弹窗 > 表单 | 对方">
          <Input placeholder="客户/供应商名称" />
        </Form.Item>
        <Form.Item name="summary" label="摘要" data-dev="记账弹窗 > 表单 | 摘要">
          <Input placeholder="简要描述" />
        </Form.Item>
        <Form.Item name="remark" label="备注" data-dev="记账弹窗 > 表单 | 备注">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
