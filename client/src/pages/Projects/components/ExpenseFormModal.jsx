import React, { useState } from 'react';
import { Modal, Form, Input, InputNumber, Select, DatePicker, Row, Col, Button, Card, Descriptions, Tag, Upload, Alert, message } from 'antd';
import { CameraOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

export default function ExpenseFormModal({
  modalOpen, editMode, editId, handleSubmit, setModalOpen, form, setOcrResult, setEditMode,
  ocrResult, ocrLoading, handleOCR, projects, nodes, fetchNodes,
}) {
  const [ocrLoadingLocal, setOcrLoadingLocal] = useState(false);

  const handleOCRLocal = async (file) => {
    setOcrLoadingLocal(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await request.post('/ocr/receipt', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.code === 200 && res.data) {
        const { amount, date, merchant, category } = res.data;
        if (amount) form.setFieldsValue({ amount: Number(amount) });
        if (date) form.setFieldsValue({ expense_date: date });
        if (merchant) form.setFieldsValue({ expense_name: merchant });
        if (category) form.setFieldsValue({ expense_category: category });
        message.success('识别成功，请核对后确认');
      } else {
        message.warning('未能识别，请手动填写');
      }
    } catch { message.error('识别失败'); }
    setOcrLoadingLocal(false);
  };

  const onSubmit = () => handleSubmit(editMode, editId, ocrResult);

  return (
    <Modal title={editMode ? '编辑支出' : '添加支出'} open={modalOpen}
      onOk={onSubmit}
      onCancel={() => { setModalOpen(false); form.resetFields(); setOcrResult(null); setEditMode(false); }}
      width={700} destroyOnHidden okText={editMode ? '保存' : '提交'} data-dev="项目支出 > 弹窗 > 添加/编辑支出 | expenses:modal">
      <Alert type="info" showIcon icon={<CameraOutlined />} message="OCR智能识别"
        description="上传发票/收据图片，自动识别金额、供应商、发票号码等信息"
        style={{ marginBottom: 16 }} />
      <Upload beforeUpload={handleOCR} showUploadList={false} accept="image/*,.pdf">
        <Button icon={<CameraOutlined />} loading={ocrLoading} style={{ marginBottom: 16 }} data-dev="项目支出 > 弹窗 > OCR上传 | btn-ocr">
          {ocrLoading ? '识别中...' : '拍照/上传发票识别'}
        </Button>
      </Upload>
      {ocrResult && (
        <Card size="small" style={{ marginBottom: 16, background: '#f6ffed', borderColor: '#b7eb8f' }} data-dev="项目支出 > 弹窗 > OCR识别结果 | expenses:ocr-result">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <span style={{ fontWeight: 600, color: '#52c41a' }}>✓ 识别成功</span>
            <Tag color={ocrResult.confidence > 0.85 ? 'green' : 'orange'}>
              置信度 {(ocrResult.confidence * 100).toFixed(0)}%
            </Tag>
          </div>
          <Descriptions size="small" column={3}>
            <Descriptions.Item label="类别">{ocrResult.expense_category}</Descriptions.Item>
            <Descriptions.Item label="金额">¥{ocrResult.amount}</Descriptions.Item>
            <Descriptions.Item label="税额">¥{ocrResult.tax_amount}</Descriptions.Item>
            <Descriptions.Item label="供应商">{ocrResult.supplier_name}</Descriptions.Item>
            <Descriptions.Item label="发票号">{ocrResult.invoice_number}</Descriptions.Item>
            <Descriptions.Item label="发票类型">{ocrResult.invoice_type}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="project_id" label="所属项目" rules={[{ required: true, message: '请选择' }]} data-dev="项目支出 > 弹窗 > 所属项目 | project_id">
              <Select options={projects.map(p => ({ label: p.name, value: p.id }))} placeholder="选择项目" onChange={fetchNodes} showSearch optionFilterProp="label" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="node_id" label="关联节点" data-dev="项目支出 > 弹窗 > 关联节点 | node_id">
              <Select allowClear options={[{ label: '项目公共费用', value: null }, ...nodes.map(n => ({ label: n.name, value: n.id }))]} placeholder="选择关联节点" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="expense_category" label="支出类别" rules={[{ required: true }]} data-dev="项目支出 > 弹窗 > 支出类别 | expense_category">
              <Select options={['人工费', '材料费', '设备采购', '运输费', '外包费', '差旅费', '其他'].map(t => ({ label: t, value: t }))} />
            </Form.Item>
          </Col>
          <Col span={16}>
            <Form.Item name="expense_name" label="支出名称" rules={[{ required: true }]} data-dev="项目支出 > 弹窗 > 支出名称 | expense_name">
              <Input placeholder="例如: 木工人工-王师傅" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name="unit_price" label="单价" data-dev="项目支出 > 弹窗 > 单价 | unit_price"><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name="quantity" label="数量" initialValue={1} data-dev="项目支出 > 弹窗 > 数量 | quantity"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="amount" label="金额(自动)" data-dev="项目支出 > 弹窗 > 金额 | amount">
              <InputNumber min={0} precision={2} style={{ width: '100%' }} disabled />
              <Upload beforeUpload={(file) => { handleOCRLocal(file); return false; }} showUploadList={false} accept="image/*">
                <Button icon={<CameraOutlined />} loading={ocrLoadingLocal} size="small" style={{ marginTop: 4 }} data-dev="expense:ocr-upload">拍照识别</Button>
              </Upload>
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name="tax_amount" label="税额" data-dev="项目支出 > 弹窗 > 税额 | tax_amount"><InputNumber min={0} precision={2} style={{ width: '100%' }} /></Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name="payment_status" label="付款状态" data-dev="项目支出 > 弹窗 > 付款状态 | payment_status">
              <Select options={['未付款', '部分付款', '已付款'].map(t => ({ label: t, value: t }))} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="expense_on" label="发生日期" data-dev="项目支出 > 弹窗 > 发生日期 | expense_on"><DatePicker style={{ width: '100%' }} /></Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="invoice_type" label="发票类型" data-dev="项目支出 > 弹窗 > 发票类型 | invoice_type">
              <Select allowClear options={['增值税普通发票', '增值税专用发票', '收据', '其他'].map(t => ({ label: t, value: t }))} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="invoice_number" label="发票号码" data-dev="项目支出 > 弹窗 > 发票号码 | invoice_number"><Input placeholder="OCR自动填充" /></Form.Item>
          </Col>
        </Row>
        <Form.Item name="supplier_name" label="供应商" data-dev="项目支出 > 弹窗 > 供应商 | supplier_name"><Input placeholder="供应商名称" /></Form.Item>
        <Form.Item name="remark" label="备注" data-dev="项目支出 > 弹窗 > 备注 | remark"><Input.TextArea rows={2} /></Form.Item>
      </Form>
    </Modal>
  );
}
