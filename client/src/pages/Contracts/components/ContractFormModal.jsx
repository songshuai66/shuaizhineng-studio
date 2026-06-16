import { useState, useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Select, DatePicker, Space, Divider, Tag, message } from 'antd';
import dayjs from 'dayjs';
import request from '../../../utils/request';
import { CONTRACT_TYPES, CONTRACT_TYPE_PROJECT_MAP, TEMPLATE_VARIABLES } from '../constants';
import { useBusinessLineOptions } from '../../../hooks/useBusinessLine';

export default function ContractFormModal({ open, editItem, onClose, onSuccess }) {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [customerId, setCustomerId] = useState(null);
  const [projectId, setProjectId] = useState(null);
  const [templatePreview, setTemplatePreview] = useState('');

  useEffect(() => {
    if (open) {
      if (editItem) {
        form.setFieldsValue({
          ...editItem,
          sign_date: editItem.sign_date ? dayjs(editItem.sign_date) : null,
          expire_date: editItem.expire_date ? dayjs(editItem.expire_date) : null,
        });
        setCustomerId(editItem.customer_id);
        setProjectId(editItem.project_id);
      } else {
        form.resetFields();
        setCustomerId(null);
        setProjectId(null);
        setTemplatePreview('');
      }
      request.get('/customers', { params: { pageSize: 9999 } })
        .then(res => setCustomers((res.data?.list || []).map(c => ({ label: `${c.name} (${c.phone || ''})`, value: c.id }))))
        .catch(() => {});
      request.get('/contract-templates').then(res => {
        const d = res.data || [];
        setTemplates(Array.isArray(d) ? d.map(t => ({ label: t.name, value: t.id, type: t.type })) : []);
      }).catch(() => {});
    }
  }, [open, editItem]);

  useEffect(() => {
    if (customerId) {
      request.get('/projects', { params: { customer_id: customerId, pageSize: 9999 } })
        .then(res => setProjects((res.data?.list || []).map(p => ({ label: `${p.name} (${p.business_line || ''})`, value: p.id, business_line: p.business_line }))))
        .catch(() => setProjects([]));
    } else { setProjects([]); }
  }, [customerId]);

  useEffect(() => {
    if (projectId) {
      const project = projects.find(p => p.value === projectId);
      if (project?.business_line && CONTRACT_TYPE_PROJECT_MAP[project.business_line]) {
        form.setFieldValue('contract_type', CONTRACT_TYPE_PROJECT_MAP[project.business_line]);
      }
    }
  }, [projectId]);

  const handleTemplateChange = async (tplId) => {
    if (!tplId) { setTemplatePreview(''); return; }
    try {
      const res = await request.get('/contracts/preview', { params: { template_id: tplId, project_id: projectId, customer_id: customerId } });
      setTemplatePreview(res.data?.content || '');
    } catch { setTemplatePreview(''); }
  };

  const insertVariable = (variable) => {
    const content = form.getFieldValue('content') || '';
    form.setFieldValue('content', content + variable);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const values = await form.validateFields();
      if (values.sign_date) values.sign_date = values.sign_date.format('YYYY-MM-DD');
      if (values.expire_date) values.expire_date = values.expire_date.format('YYYY-MM-DD');
      if (editItem) { await request.put(`/contracts/${editItem.id}`, values); }
      else { await request.post('/contracts', values); }
      message.success(editItem ? '更新成功' : '创建成功');
      onSuccess?.(); onClose();
    } catch (e) { if (e?.errorFields) return; message.error(e?.message || '操作失败'); }
    finally { setLoading(false); }
  };

  return (
    <Modal title={editItem ? '编辑合同' : '创建合同'} open={open} onOk={handleSubmit} onCancel={onClose}
      width={700} destroyOnHidden confirmLoading={loading}>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="合同名称" rules={[{ required: true }]}>
          <Input placeholder="输入合同名称" data-dev="合同 > 表单 > 名称 | title" />
        </Form.Item>
        <Space wrap>
          <Form.Item name="customer_id" label="关联客户" style={{ minWidth: 200 }}>
            <Select showSearch placeholder="选择客户" options={customers} allowClear
              onChange={v => { setCustomerId(v); form.setFieldValue('project_id', null); }}
              filterOption={(input, option) => (option?.label || '').includes(input)}
              data-dev="合同 > 表单 > 客户 | customer_id" />
          </Form.Item>
          <Form.Item name="project_id" label="关联项目" style={{ minWidth: 200 }}>
            <Select showSearch placeholder="先选客户" options={projects} allowClear disabled={!customerId}
              onChange={v => setProjectId(v)} data-dev="合同 > 表单 > 项目 | project_id" />
          </Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="contract_type" label="合同类型" style={{ minWidth: 160 }}>
            <Select options={CONTRACT_TYPES.map(t => ({ label: t, value: t }))} placeholder="选项目后自动匹配"
              data-dev="合同 > 表单 > 合同类型 | contract_type" />
          </Form.Item>
          <Form.Item name="amount" label="合同金额" style={{ minWidth: 160 }}>
            <InputNumber min={0} precision={2} style={{ width: 180 }} prefix="¥" />
          </Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="sign_date" label="签署日期"><DatePicker /></Form.Item>
          <Form.Item name="expire_date" label="到期日期"><DatePicker /></Form.Item>
        </Space>
        <Divider plain>模板与内容</Divider>
        <Form.Item name="template_id" label="合同模板">
          <Select options={templates} allowClear placeholder="选择模板（可选）" onChange={handleTemplateChange}
            data-dev="合同 > 表单 > 模板 | template_id" />
        </Form.Item>
        <div style={{ marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: '#86868b', marginRight: 8 }}>可用变量：</span>
          {TEMPLATE_VARIABLES.map(v => (
            <Tag key={v.key} style={{ cursor: 'pointer' }} onClick={() => insertVariable(v.key)}>{v.label}</Tag>
          ))}
        </div>
        <Form.Item name="content" label="合同内容">
          <Input.TextArea rows={8} placeholder="合同正文，可使用上方变量" data-dev="合同 > 表单 > 合同内容 | content" />
        </Form.Item>
        {templatePreview && (
          <div style={{ background: '#f5f5f7', padding: 12, borderRadius: 8, marginBottom: 16, maxHeight: 200, overflow: 'auto', whiteSpace: 'pre-wrap', fontSize: 13 }}>
            {templatePreview}
          </div>
        )}
        <Divider plain>其他信息</Divider>
        <Space wrap>
          <Form.Item name="business_line" label="业务线" initialValue="智能整装" style={{ minWidth: 140 }}>
            <Select options={businessLineOptions} />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="草稿">
            <Select options={['草稿','待签署','已签署','已作废'].map(s => ({ label: s, value: s }))} />
          </Form.Item>
        </Space>
        <Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item>
      </Form>
    </Modal>
  );
}
