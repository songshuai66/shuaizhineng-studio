import { useState, useMemo } from 'react';
import { Card, Table, Button, Input, Select, Space, Tag, message, Popconfirm, Tooltip, Modal, Form, InputNumber } from 'antd';
import { PlusOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';
import usePlanData from './hooks/usePlanData';
import { PLAN_STATUS } from './constants';

export default function RenovationPlanList() {
  const navigate = useNavigate();
  const { list, loading, total, page, pageSize, setPage, setPageSize, filters, setFilter, refresh } = usePlanData();
  const [modalOpen, setModalOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const handleDelete = async (id) => {
    try {
      await request.delete(`/renovation-plans/${id}`);
      message.success('删除成功'); refresh();
    } catch (e) { message.error('删除失败'); }
  };

  const openCreate = async () => {
    form.resetFields();
    try {
      const [pRes, qRes] = await Promise.all([
        request.get('/projects', { params: { pageSize: 1000 } }),
        request.get('/renovation-quotes', { params: { pageSize: 1000 } }),
      ]);
      setProjects(pRes.data?.list || []);
      setQuotes(qRes.data?.list || []);
    } catch (e) { message.error('加载关联数据失败'); }
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      await request.post('/renovation-plans', values);
      message.success('创建成功');
      setModalOpen(false); form.resetFields(); refresh();
    } catch (e) {
      if (e?.message) message.error(e.message);
      else message.error('保存失败');
    } finally { setSaving(false); }
  };

  const columns = useMemo(() => [
    { title: '方案ID', dataIndex: 'id', width: 70, align: 'center',
      render: v => `RP${String(v).padStart(4, '0')}` },
    { title: <span data-dev="装修 > 方案 > 字段 | project">关联项目</span>, dataIndex: 'project_name', className: 'col-left' },
    { title: <span data-dev="装修 > 方案 > 字段 | area">户型面积</span>, dataIndex: 'area', width: 80, align: 'center',
      render: v => v ? `${v}㎡` : '-' },
    { title: '图纸数', dataIndex: 'drawing_count', width: 70, align: 'center' },
    { title: <span data-dev="装修 > 方案 > 字段 | status">状态</span>, dataIndex: 'status', width: 80, align: 'center',
      render: v => <Tag color={v === '已确认' ? 'green' : v === '已归档' ? 'default' : 'processing'}>{v}</Tag> },
    { title: <span data-dev="装修 > 方案 > 字段 | created_at">创建时间</span>, dataIndex: 'created_at', width: 150, align: 'center' },
    { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="查看">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/renovation/plans/${r.id}`)}
              data-dev="装修 > 方案 > 操作 > 查看 | view" />
          </Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 方案 > 操作 > 删除 | delete" />
            </Tooltip>
          </Popconfirm>
        </Space>
      )},
  ], [navigate]);

  return (
    <div>
      <Card style={{ borderRadius: 14, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search placeholder="搜索项目/方案" allowClear style={{ width: 240 }}
            value={filters.keyword} onChange={e => setFilter('keyword', e.target.value)} onSearch={() => refresh()} data-dev="装修 > 方案 > 筛选 > 关键词 | keyword" />
          <Select placeholder="状态" allowClear style={{ width: 100 }} value={filters.status || undefined}
            onChange={v => setFilter('status', v || '')} options={PLAN_STATUS.map(s => ({ label: s, value: s }))} data-dev="装修 > 方案 > 筛选 > 状态 | status" />
        </Space>
      </Card>

      <Card title={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} data-dev="装修 > 方案 > 新增 | add">创建方案</Button>
      } extra={<span>共 {total} 条</span>} style={{ borderRadius: 14 }}>
        <Table dataSource={list} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, pageSize, total, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <Modal title="创建装修方案" open={modalOpen} onOk={handleSubmit} confirmLoading={saving}
        onCancel={() => { setModalOpen(false); form.resetFields(); }} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="project_id" label="关联项目" rules={[{ required: true, message: '请选择项目' }]}>
            <Select showSearch placeholder="选择项目" optionFilterProp="label"
              options={projects.map(p => ({ label: p.name, value: p.id }))} data-dev="装修 > 方案 > 表单 > 项目 | project" />
          </Form.Item>
          <Form.Item name="quote_id" label="关联报价单">
            <Select showSearch allowClear placeholder="选择报价单" optionFilterProp="label"
              options={quotes.map(q => ({ label: `${q.name || 'RQ' + q.id} (${q.mode})`, value: q.id }))} data-dev="装修 > 方案 > 表单 > 报价单 | quote" />
          </Form.Item>
          <Form.Item name="area" label="户型面积（㎡）"><InputNumber min={0} style={{ width: '100%' }} data-dev="装修 > 方案 > 表单 > 面积 | area" /></Form.Item>
          <Form.Item name="status" label="状态" initialValue="设计中">
            <Select options={PLAN_STATUS.map(s => ({ label: s, value: s }))} data-dev="装修 > 方案 > 表单 > 状态 | status" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
