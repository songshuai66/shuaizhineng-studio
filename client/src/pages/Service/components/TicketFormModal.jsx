import { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Space, Divider, message } from 'antd';
import request from '../../../utils/request';
import { SERVICE_TYPES, PRIORITY_OPTIONS, STATUS_OPTIONS, CATEGORY_OPTIONS, FEE_DECISIONS } from '../constants';
import WarrantyCheckPanel from './WarrantyCheckPanel';
import FeeCalculator from './FeeCalculator';

export default function TicketFormModal({ open, editItem, onClose, onSuccess }) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [serviceType, setServiceType] = useState('debugging');
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [customerId, setCustomerId] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);

  useEffect(() => {
    if (open) {
      if (editItem) {
        form.setFieldsValue(editItem);
        setServiceType(editItem.service_type || 'debugging');
        setCustomerId(editItem.customer_id);
        setSelectedProductId(editItem.replacement_product_id);
      } else {
        form.resetFields();
        setServiceType('debugging');
        setCustomerId(null);
        setSelectedProductId(null);
      }
      request.get('/customers', { params: { pageSize: 9999 } })
        .then(res => setCustomers((res.data?.list || []).map(c => ({ label: `${c.name} (${c.phone || '无电话'})`, value: c.id }))))
        .catch(() => {});
    }
  }, [open, editItem]);

  useEffect(() => {
    if (customerId) {
      request.get('/projects', { params: { customer_id: customerId, pageSize: 9999 } })
        .then(res => setProjects((res.data?.list || []).map(p => ({ label: p.name, value: p.id }))))
        .catch(() => setProjects([]));
    } else {
      setProjects([]);
    }
  }, [customerId]);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      if (editItem) {
        await request.put(`/service-tickets/${editItem.id}`, values);
        message.success('更新成功');
      } else {
        await request.post('/service-tickets', values);
        message.success('创建成功');
      }
      onSuccess?.();
      onClose();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  const isUnderWarranty = form.getFieldValue('is_under_warranty');
  const freeVisitsUsed = form.getFieldValue('free_visit_used');

  return (
    <Modal title={editItem ? '编辑工单' : '创建工单'} open={open} onOk={handleSubmit} onCancel={onClose}
      width={680} destroyOnHidden confirmLoading={loading}>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="工单标题" rules={[{ required: true, message: '请输入标题' }]}>
          <Input placeholder="简要描述问题" data-dev="售后 > 创建工单 > 标题 | title" />
        </Form.Item>
        <Form.Item name="customer_id" label="关联客户">
          <Select showSearch placeholder="选择客户" options={customers} allowClear
            filterOption={(input, option) => (option?.label || '').includes(input)}
            onChange={v => { setCustomerId(v); form.setFieldValue('project_id', null); }}
            data-dev="售后 > 创建工单 > 关联客户 | customer_id" />
        </Form.Item>
        <Form.Item name="project_id" label="关联项目">
          <Select showSearch placeholder="先选客户后选项目" options={projects} allowClear disabled={!customerId}
            data-dev="售后 > 创建工单 > 关联项目 | project_id" />
        </Form.Item>
        <Space wrap>
          <Form.Item name="service_type" label="服务类型" initialValue="debugging" style={{ minWidth: 140 }}>
            <Select options={SERVICE_TYPES} onChange={v => setServiceType(v)} data-dev="售后 > 创建工单 > 服务类型 | service_type" />
          </Form.Item>
          <Form.Item name="category" label="分类" style={{ minWidth: 140 }}>
            <Select options={CATEGORY_OPTIONS.map(t => ({ label: t, value: t }))} allowClear data-dev="售后 > 创建工单 > 分类 | category" />
          </Form.Item>
          <Form.Item name="priority" label="优先级" initialValue="普通" style={{ minWidth: 120 }}>
            <Select options={PRIORITY_OPTIONS.map(t => ({ label: t, value: t }))} data-dev="售后 > 创建工单 > 优先级 | priority" />
          </Form.Item>
        </Space>
        <Form.Item name="description" label="问题描述">
          <Input.TextArea rows={4} placeholder="详细描述问题现象和处理要求" data-dev="售后 > 创建工单 > 问题描述 | description" />
        </Form.Item>

        {serviceType === 'hardware' && (
          <>
            <Divider plain>硬件质保查询</Divider>
            <Form.Item name="replacement_product_id" label="故障产品">
              <Select showSearch placeholder="搜索产品" allowClear onChange={v => setSelectedProductId(v)}
                data-dev="售后 > 创建工单 > 故障产品 | replacement_product_id" />
            </Form.Item>
            <WarrantyCheckPanel productId={selectedProductId} projectId={form.getFieldValue('project_id')} />
            <Form.Item name="supplier_id" label="关联供应商" style={{ marginTop: 8 }}>
              <Select showSearch placeholder="如需要找指定供应商" allowClear data-dev="售后 > 创建工单 > 关联供应商 | supplier_id" />
            </Form.Item>
          </>
        )}

        {serviceType === 'renovation' && (
          <Form.Item name="fee_decision" label="费用判定" required>
            <Select options={FEE_DECISIONS} data-dev="售后 > 创建工单 > 费用判定 | fee_decision" />
          </Form.Item>
        )}

        {serviceType === 'return' && (
          <Form.Item name="tracking_number" label="物流单号">
            <Input placeholder="退换货物流单号" data-dev="售后 > 创建工单 > 物流单号 | tracking_number" />
          </Form.Item>
        )}

        {serviceType === 'installation' && (
          <Form.Item name="has_installation" label="含安装">
            <Select options={[{ label: '是（安装部分按服务项目另收费）', value: 1 }, { label: '否（仅调试）', value: 0 }]}
              data-dev="售后 > 创建工单 > 含安装 | has_installation" />
          </Form.Item>
        )}

        <Divider plain>费用预估</Divider>
        <FeeCalculator serviceType={serviceType} isUnderWarranty={isUnderWarranty}
          hasInstallation={form.getFieldValue('has_installation')} freeVisitsUsed={freeVisitsUsed} />

        <Divider plain>其他信息</Divider>
        <Space wrap>
          <Form.Item name="business_line" label="业务线" initialValue="智能整装" style={{ minWidth: 140 }}>
            <Select allowClear data-dev="售后 > 创建工单 > 业务线 | business_line" />
          </Form.Item>
          <Form.Item name="assigned_to" label="处理人" style={{ minWidth: 140 }}>
            <Select showSearch placeholder="指派处理人" allowClear data-dev="售后 > 创建工单 > 处理人 | assigned_to" />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}
