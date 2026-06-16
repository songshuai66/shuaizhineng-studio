import { useState } from 'react';
import { Modal, Form, Input, InputNumber, Select, DatePicker, Space, Upload, Button, message } from 'antd';
import { CameraOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

export default function ExpenseQuickModal({ open, expenseProject, form, onOk, onCancel }) {
  const [ocrLoading, setOcrLoading] = useState(false);

  const handleOCR = async (file) => {
    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await request.post('/ocr/receipt', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.code === 200 && res.data) {
        const { amount, date, merchant, category } = res.data;
        if (amount) form.setFieldsValue({ unit_price: Number(amount) });
        if (date) form.setFieldsValue({ expense_on: date });
        if (merchant) form.setFieldsValue({ expense_name: merchant });
        if (category) form.setFieldsValue({ expense_category: category });
        message.success('识别成功，请核对后确认');
      } else {
        message.warning('未能识别，请手动填写');
      }
    } catch { message.error('识别失败'); }
    setOcrLoading(false);
  };
  return (
    <Modal
      title={`添加支出 - ${expenseProject?.name || ''}`}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      destroyOnHidden
      data-dev="项目列表 > 快捷 > 支出弹窗 | expense"
    >
      <Form form={form} layout="vertical">
        <Form.Item name="expense_category" label="支出类别" rules={[{ required: true }]}>
          <Select options={['人工费', '材料费', '设备采购', '运输费', '外包费', '差旅费', '其他'].map(t => ({ label: t, value: t }))} />
        </Form.Item>
        <Form.Item name="expense_name" label="支出名称" rules={[{ required: true }]}><Input placeholder="例如: 木工人工" /></Form.Item>
        <Space>
          <Form.Item name="unit_price" label="单价" rules={[{ required: true }]}><InputNumber min={0} precision={2} style={{ width: 150 }} /></Form.Item>
          <Form.Item name="quantity" label="数量" initialValue={1}><InputNumber min={1} style={{ width: 100 }} /></Form.Item>
        </Space>
        <Upload beforeUpload={(file) => { handleOCR(file); return false; }} showUploadList={false} accept="image/*">
          <Button icon={<CameraOutlined />} loading={ocrLoading} size="small" style={{ marginBottom: 16 }} data-dev="expense:ocr-upload">拍照识别</Button>
        </Upload>
        <Form.Item name="expense_on" label="发生日期"><DatePicker style={{ width: '100%' }} /></Form.Item>
        <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
      </Form>
    </Modal>
  );
}
