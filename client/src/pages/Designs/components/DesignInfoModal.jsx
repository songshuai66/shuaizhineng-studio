import React, { useEffect, useState } from 'react';
import { Modal, Form, Input, Select, Switch } from 'antd';
import request from '../../../utils/request';
import { generateDesignTitle } from '../../../utils/designTitle';

export default function DesignInfoModal({ visible, onClose, onSave, initialValues }) {
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState([]);

  useEffect(() => {
    if (visible) {
      request.get('/customers', { params: { mine: 'true', limit: 200 } }).then(res => {
        const list = res?.data?.list || res?.data || [];
        setCustomers(list.map(c => ({
            label: c.name,
            value: c.id,
            customer: c,
          })));
      }).catch(() => {});
      form.setFieldsValue(initialValues || {});
    }
  }, [visible]);

  const handleCustomerChange = (customerId) => {
    const opt = customers.find(c => c.value === customerId);
    if (!opt?.customer) return;
    const moduleType = form.getFieldValue('module_type') || 'design';
    const title = generateDesignTitle(opt.customer, moduleType === 'quote' ? 'quote' : 'design');
    form.setFieldsValue({ title });
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      onSave(values);
      onClose();
    } catch {}
  };

  return (
    <Modal title="方案信息" open={visible} onOk={handleOk} onCancel={onClose}
      okText="确定" cancelText="取消"
      data-dev="设计方案 > 方案信息弹窗 | design_info_modal">
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="方案名称" rules={[{ required: true, message: '请输入方案名称' }]}>
          <Input placeholder="如：万科3-201张府 智能方案设计" />
        </Form.Item>
        <Form.Item name="customer_id" label="关联客户">
          <Select showSearch placeholder="搜索并选择客户"
            filterOption={(input, option) => (option?.label ?? '').includes(input)}
            options={customers} allowClear onChange={handleCustomerChange} />
        </Form.Item>
        <Form.Item name="module_type" label="方案类型" initialValue="design">
          <Select onChange={(val) => {
            const customerId = form.getFieldValue('customer_id');
            if (customerId) {
              const opt = customers.find(c => c.value === customerId);
              if (opt?.customer) form.setFieldsValue({ title: generateDesignTitle(opt.customer, val === 'quote' ? 'quote' : 'design') });
            }
          }} options={[
            { label: '智能方案设计', value: 'design' },
            { label: '智能报价', value: 'quote' },
          ]} />
        </Form.Item>
        <Form.Item name="hide_model" label="导出时隐藏产品型号" valuePropName="checked">
          <Switch />
        </Form.Item>
      </Form>
    </Modal>
  );
}
