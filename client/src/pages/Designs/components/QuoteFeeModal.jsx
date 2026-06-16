import React from 'react';
import { Modal, Form, Input, InputNumber, Select } from 'antd';

export default function QuoteFeeModal({ visible, onCancel, onOk, fees, setFees }) {
  const [form] = Form.useForm();

  const handleAdd = async () => {
    try {
      const values = await form.validateFields();
      setFees([...fees, { ...values, key: Date.now() }]);
      form.resetFields();
    } catch {}
  };

  const handleRemove = (key) => {
    setFees(fees.filter(f => f.key !== key));
  };

  return (
    <Modal title="服务费用" open={visible} onCancel={onCancel} onOk={onOk} okText="确认" cancelText="取消" width={500} data-dev="智能报价 > 服务费用弹窗 | quote_fee_modal">
      <div style={{ marginBottom: 16 }}>
        {fees.map(f => (
          <div key={f.key} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{f.fee_name}</span>
            <span style={{ color: '#86868b' }}>
              {f.fee_type === 'fixed' ? `¥${f.fee_value}` : `${f.fee_value}%`}
            </span>
            <a onClick={() => handleRemove(f.key)} style={{ color: '#ff4d4f' }}>删除</a>
          </div>
        ))}
      </div>
      <Form form={form} layout="inline">
        <Form.Item name="fee_name" rules={[{ required: true, message: '请输入费用名称' }]}>
          <Input placeholder="如：安装费" style={{ width: 140 }} />
        </Form.Item>
        <Form.Item name="fee_type" initialValue="fixed">
          <Select style={{ width: 80 }} options={[
            { label: '固定', value: 'fixed' },
            { label: '比例%', value: 'percent' },
          ]} />
        </Form.Item>
        <Form.Item name="fee_value" rules={[{ required: true, message: '请输入值' }]}>
          <InputNumber placeholder={0} min={0} style={{ width: 100 }} />
        </Form.Item>
        <a onClick={handleAdd}>+ 添加</a>
      </Form>
    </Modal>
  );
}
