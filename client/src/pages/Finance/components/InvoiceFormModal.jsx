import React from 'react';
import { Modal, Form, Select, Input, InputNumber, DatePicker } from 'antd';

const INVOICE_CATEGORIES = [
  { label: '增值税专用发票', value: '增值税专用发票' },
  { label: '增值税普通发票', value: '增值税普通发票' },
  { label: '电子发票', value: '电子发票' },
  { label: '普通发票', value: '普通发票' },
  { label: '收据', value: '收据' },
];

export default function InvoiceFormModal({ open, onOk, onCancel, customers = [], suppliers = [], projects = [], editItem }) {
  const [form] = Form.useForm();
  const isEdit = !!editItem;

  React.useEffect(() => {
    if (open) {
      if (editItem) {
        form.setFieldsValue({ ...editItem, invoice_date: editItem.invoice_date ? editItem.invoice_date.substring(0, 10) : undefined });
      } else {
        form.resetFields();
      }
    }
  }, [open, editItem, form]);

  const invoiceType = Form.useWatch('invoice_type', form);
  const amount = Form.useWatch('amount', form);
  const taxAmount = Form.useWatch('tax_amount', form);

  React.useEffect(() => {
    const a = Number(amount) || 0;
    const t = Number(taxAmount) || 0;
    form.setFieldsValue({ total_amount: a + t });
  }, [amount, taxAmount, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      await onOk(values);
      form.resetFields();
    } catch {}
  };

  const isSales = invoiceType === 'sales';

  return (
    <Modal title={isEdit ? '编辑发票' : '新增发票'} open={open} onOk={handleOk} onCancel={onCancel}
      destroyOnHidden width={520} data-dev="发票管理 > 发票表单弹窗 | invoice_form">
      <Form form={form} layout="vertical">
        <Form.Item name="invoice_type" label="发票类型" rules={[{ required: true }]}
          data-dev="发票表单 > 发票类型">
          <Select options={[{ label: '开票(销售)', value: 'sales' }, { label: '收票(采购)', value: 'purchase' }]}
            placeholder="选择发票类型" />
        </Form.Item>
        <Form.Item name="invoice_no" label="发票号码"
          data-dev="发票表单 > 发票号码">
          <Input placeholder="输入发票号码" />
        </Form.Item>
        <Form.Item name="invoice_category" label="发票类别"
          data-dev="发票表单 > 发票类别">
          <Select options={INVOICE_CATEGORIES} placeholder="选择发票类别" />
        </Form.Item>
        {invoiceType && (
          isSales ? (
            <Form.Item name="customer_id" label="客户" rules={[{ required: true }]}
              data-dev="发票表单 > 客户">
              <Select allowClear showSearch optionFilterProp="label"
                options={customers.map(c => ({ label: c.name || c.full_name, value: c.id }))}
                placeholder="选择客户" />
            </Form.Item>
          ) : (
            <Form.Item name="supplier_id" label="供应商" rules={[{ required: true }]}
              data-dev="发票表单 > 供应商">
              <Select allowClear showSearch optionFilterProp="label"
                options={suppliers.map(s => ({ label: s.name, value: s.id }))}
                placeholder="选择供应商" />
            </Form.Item>
          )
        )}
        <Form.Item name="project_id" label="关联项目"
          data-dev="发票表单 > 项目">
          <Select allowClear showSearch optionFilterProp="label"
            options={projects.map(p => ({ label: p.name, value: p.id }))}
            placeholder="选择项目" />
        </Form.Item>
        <Form.Item name="amount" label="金额" rules={[{ required: true }]}
          data-dev="发票表单 > 金额">
          <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" placeholder="输入金额" />
        </Form.Item>
        <Form.Item name="tax_amount" label="税额"
          data-dev="发票表单 > 税额">
          <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" placeholder="输入税额" />
        </Form.Item>
        <Form.Item name="total_amount" label="价税合计"
          data-dev="发票表单 > 价税合计">
          <InputNumber disabled style={{ width: '100%' }} prefix="¥" />
        </Form.Item>
        <Form.Item name="invoice_date" label="开票日期"
          data-dev="发票表单 > 开票日期">
          <DatePicker style={{ width: '100%' }} placeholder="选择开票日期" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
