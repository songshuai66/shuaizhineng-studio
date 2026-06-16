import { useState } from 'react';
import { Modal, Form, Input, Select, message } from 'antd';
import request from '../../../utils/request';

const { TextArea } = Input;

export default function CreateServiceTicketModal({ open, onClose, projectId, customerId, projectName, customerName }) {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      await request.post('/service-tickets', {
        project_id: projectId,
        customer_id: customerId,
        title: values.title,
        category: values.category,
        priority: values.priority || '普通',
        description: values.description || '',
        status: '待分配',
      });
      message.success('售后工单创建成功');
      form.resetFields();
      onClose();
    } catch (e) {
      if (!e.errorFields) message.error(e?.message || '创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="创建售后工单"
      open={open}
      onCancel={() => { form.resetFields(); onClose(); }}
      onOk={handleSubmit}
      confirmLoading={submitting}
      okText="创建工单"
      cancelText="取消"
      destroyOnHidden
    >
      <div style={{ marginBottom: 16, padding: '8px 12px', background: '#fafafa', borderRadius: 6, fontSize: 13 }}>
        <div>关联项目：<strong>{projectName || '-'}</strong></div>
        <div>关联客户：<strong>{customerName || '-'}</strong></div>
      </div>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="工单标题" rules={[{ required: true, message: '请输入工单标题' }]}>
          <Input placeholder="如：客厅灯带不亮、开关失灵" data-dev="创建售后工单 > 标题 | title" />
        </Form.Item>
        <Form.Item name="category" label="分类" initialValue="维保维修">
          <Select
            options={[
              { label: '安装调试', value: '安装调试' },
              { label: '维保维修', value: '维保维修' },
              { label: '使用指导', value: '使用指导' },
              { label: '投诉建议', value: '投诉建议' },
            ]}
            data-dev="创建售后工单 > 分类 | category"
          />
        </Form.Item>
        <Form.Item name="priority" label="优先级" initialValue="普通">
          <Select
            options={[
              { label: '紧急', value: '紧急' },
              { label: '高', value: '高' },
              { label: '普通', value: '普通' },
              { label: '低', value: '低' },
            ]}
            data-dev="创建售后工单 > 优先级 | priority"
          />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <TextArea rows={3} placeholder="问题描述..." data-dev="创建售后工单 > 描述 | description" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
