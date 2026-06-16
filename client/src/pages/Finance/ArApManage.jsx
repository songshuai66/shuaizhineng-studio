import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Table, Select, DatePicker, Card, Statistic, Row, Col, Space, Button, Tabs, message, Modal, Form, InputNumber, Input } from 'antd';
import { PlusOutlined, FileDoneOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useArApColumns from './columns/useArApColumns';
import ArApWriteOffModal from './components/ArApWriteOffModal';

const AR_STATUS = ['pending', 'partial', 'paid', 'overdue'].map(v => ({ label: { pending: '待收款', partial: '部分收款', paid: '已收款', overdue: '已逾期' }[v], value: v }));
const AP_STATUS = ['pending', 'partial', 'paid', 'overdue'].map(v => ({ label: { pending: '待付款', partial: '部分付款', paid: '已付款', overdue: '已逾期' }[v], value: v }));
const AGING_OPTS = [{ label: '0-30天', value: '0-30' }, { label: '31-60天', value: '31-60' }, { label: '61-90天', value: '61-90' }, { label: '90天以上', value: '90+' }];

export default function ArApManage() {
  const [activeTab, setActiveTab] = useState('ar');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [projects, setProjects] = useState([]);

  // Filters
  const [fCustomer, setFCustomer] = useState(null);
  const [fStatus, setFStatus] = useState(null);
  const [fAging, setFAging] = useState(null);
  const [fDateRange, setFDateRange] = useState(null);
  const [fSupplier, setFSupplier] = useState(null);

  // Modals
  const [woOpen, setWoOpen] = useState(false);
  const [woRecord, setWoRecord] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [editForm] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { type: activeTab };
      if (activeTab === 'ar') {
        if (fCustomer) params.customer_id = fCustomer;
        if (fStatus) params.status = fStatus;
        if (fDateRange?.[0]) params.start_date = fDateRange[0].format('YYYY-MM-DD');
        if (fDateRange?.[1]) params.end_date = fDateRange[1].format('YYYY-MM-DD');
      } else {
        if (fSupplier) params.supplier_id = fSupplier;
        if (fStatus) params.status = fStatus;
        if (fDateRange?.[0]) params.start_date = fDateRange[0].format('YYYY-MM-DD');
        if (fDateRange?.[1]) params.end_date = fDateRange[1].format('YYYY-MM-DD');
      }
      const res = await request.get('/finance-ar-ap', { params });
      setData(res.data?.list || res.data || []);
    } catch (e) {
      message.error(e?.message || '加载失败');
    } finally { setLoading(false); }
  }, [activeTab, fCustomer, fStatus, fAging, fDateRange, fSupplier]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    request.get('/customers', { params: { limit: 999 } }).then(r => setCustomers(r.data?.list || r.data || [])).catch(() => {});
    request.get('/suppliers', { params: { limit: 999 } }).then(r => setSuppliers(r.data?.list || r.data || [])).catch(() => {});
    request.get('/finance-accounts').then(r => setAccounts(r.data?.list || [])).catch(() => {});
    request.get('/projects', { params: { limit: 999 } }).then(r => setProjects(r.data?.list || r.data || [])).catch(() => {});
  }, []);

  const resetFilters = useCallback(() => {
    setFCustomer(null); setFStatus(null); setFAging(null); setFDateRange(null);
    setFSupplier(null);
  }, []);

  const handleTabChange = useCallback((key) => {
    setActiveTab(key); resetFilters();
  }, [resetFilters]);

  const stats = useMemo(() => {
    const total = data.reduce((s, r) => s + (r.total_amount || 0), 0);
    const paid = data.reduce((s, r) => s + (r.paid_amount || 0), 0);
    const overdue = data.filter(r => r.status === 'overdue').reduce((s, r) => s + ((r.total_amount || 0) - (r.paid_amount || 0)), 0);
    const isAr = activeTab === 'ar';
    const thisMonthMove = data.filter(r => {
      const d = new Date(r.last_payment_date);
      if (!r.last_payment_date) return false;
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, r) => s + (r.paid_amount || 0), 0);
    const thisMonthDue = data.filter(r => {
      if (!r.due_date) return false;
      const d = new Date(r.due_date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, r) => s + ((r.total_amount || 0) - (r.paid_amount || 0)), 0);
    return { total, paid, balance: total - paid, overdue, thisMonthMove, thisMonthDue, isAr };
  }, [data, activeTab]);

  const handleWriteOff = useCallback((record) => {
    setWoRecord(record); setWoOpen(true);
  }, []);

  const handleEdit = useCallback((record) => {
    setEditRecord(record);
    editForm.setFieldsValue({
      total_amount: record.total_amount,
      paid_amount: record.paid_amount,
      due_date: record.due_date ? record.due_date.substring(0, 10) : undefined,
      remark: record.remark || '',
    });
    setEditOpen(true);
  }, [editForm]);

  const handleWriteOffOk = useCallback(async (values) => {
    try {
      await request.post(`/finance-ar-ap/${woRecord.id}/write-off`, { ...values, type: activeTab });
      message.success('核销成功');
      setWoOpen(false); fetchData();
    } catch (e) { message.error(e?.message || '核销失败'); }
  }, [woRecord, activeTab, fetchData]);

  const handleEditOk = useCallback(async () => {
    try {
      const values = await editForm.validateFields();
      await request.put(`/finance-ar-ap/${editRecord.id}`, values);
      message.success('更新成功');
      setEditOpen(false); fetchData();
    } catch {}
  }, [editRecord, editForm, fetchData]);

  const handleCreate = useCallback(() => {
    setEditRecord(null);
    editForm.resetFields();
    setEditOpen(true);
  }, [editForm]);

  const handleCreateOk = useCallback(async () => {
    try {
      const values = await editForm.validateFields();
      const payload = { ...values, type: activeTab };
      if (activeTab === 'ar') {
        payload.customer_id = values.customer_id;
        payload.supplier_id = null;
      } else {
        payload.supplier_id = values.supplier_id;
        payload.customer_id = null;
      }
      await request.post('/finance-ar-ap', payload);
      message.success('创建成功');
      setEditOpen(false); fetchData();
    } catch {}
  }, [activeTab, editForm, fetchData]);

  const { arColumns, apColumns } = useArApColumns({ onWriteOff: handleWriteOff, onEdit: handleEdit });

  const isAr = activeTab === 'ar';

  return (
    <div data-dev="应收应付管理 | finance_ar_ap">
      <Tabs activeKey={activeTab} onChange={handleTabChange}
        items={[{ key: 'ar', label: '应收管理' }, { key: 'ap', label: '应付管理' }]}
        style={{ marginBottom: 0 }} data-dev="应收应付 > 标签页 | tab" />

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card size="small" data-dev="应收应付 > 统计 | {activeTab === 'ar' ? '应收' : '应付'}总额"><Statistic title={isAr ? '应收总额' : '应付总额'} value={stats.total} prefix="¥" precision={0} styles={{ content: { color: '#1677ff' } }} /></Card></Col>
        {isAr ? (
          <Col flex={1}><Card size="small" data-dev="应收应付 > 统计 | 已逾期金额"><Statistic title="已逾期金额" value={stats.overdue} prefix="¥" precision={0} styles={{ content: { color: '#ff4d4f' } }} /></Card></Col>
        ) : (
          <Col flex={1}><Card size="small" data-dev="应收应付 > 统计 | 本月到期"><Statistic title="本月到期" value={stats.thisMonthDue} prefix="¥" precision={0} styles={{ content: { color: '#faad14' } }} /></Card></Col>
        )}
        <Col flex={1}><Card size="small" data-dev="应收应付 > 统计 | 本月{isAr ? '回款' : '付款'}"><Statistic title={isAr ? '本月回款' : '本月付款'} value={stats.thisMonthMove} prefix="¥" precision={0} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="应收应付 > 统计 | {isAr ? '应收' : '应付'}余额"><Statistic title={isAr ? '应收余额' : '应付余额'} value={stats.balance} prefix="¥" precision={0} valueStyle={{ color: stats.balance > 0 ? '#faad14' : '#52c41a' }} /></Card></Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          {isAr ? (
            <Select allowClear showSearch optionFilterProp="label" style={{ width: 200 }}
              value={fCustomer} onChange={setFCustomer}
              options={customers.map(c => ({ label: c.name || c.full_name, value: c.id }))}
              placeholder="选择客户" data-dev="应收应付 > 筛选 | 客户" />
          ) : (
            <Select allowClear showSearch optionFilterProp="label" style={{ width: 200 }}
              value={fSupplier} onChange={setFSupplier}
              options={suppliers.map(s => ({ label: s.name, value: s.id }))}
              placeholder="选择供应商" data-dev="应收应付 > 筛选 | 供应商" />
          )}
          <Select allowClear style={{ width: 130 }} value={fStatus} onChange={setFStatus}
            options={isAr ? AR_STATUS : AP_STATUS} placeholder="状态" data-dev="应收应付 > 筛选 | 状态" />
          {isAr && <Select allowClear style={{ width: 130 }} value={fAging} onChange={setFAging}
            options={AGING_OPTS} placeholder="账龄" data-dev="应收应付 > 筛选 | 账龄" />}
          <DatePicker.RangePicker value={fDateRange} onChange={setFDateRange} data-dev="应收应付 > 筛选 | 日期范围" />
        </Space>
      </Card>

      <Card size="small" title={<span data-dev="应收应付 | 列表">{isAr ? '应收列表' : '应付列表'}</span>}
        extra={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}
              data-dev="应收应付 > 工具栏 | 新增">{isAr ? '新增应收' : '新增应付'}</Button>
            <Button icon={<FileDoneOutlined />} onClick={() => { setWoRecord(null); setWoOpen(true); }}
              data-dev="应收应付 > 工具栏 | 记录">{isAr ? '记录收款' : '记录付款'}</Button>
          </Space>
        }>
        <Table dataSource={data} columns={isAr ? arColumns : apColumns} rowKey="id"
          loading={loading} size="small" scroll={{ x: 1400 }}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} />
      </Card>

      <ArApWriteOffModal open={woOpen} onOk={handleWriteOffOk}
        onCancel={() => setWoOpen(false)} accounts={accounts} type={activeTab} record={woRecord} />

      <Modal title={editRecord ? (isAr ? '编辑应收' : '编辑应付') : (isAr ? '新增应收' : '新增应付')}
        open={editOpen} onOk={editRecord ? handleEditOk : handleCreateOk}
        onCancel={() => setEditOpen(false)} destroyOnHidden width={480}
        data-dev="应收应付 > 编辑弹窗 | ar_ap_form">
        <Form form={editForm} layout="vertical">
          {!editRecord && (
            <>
              <Form.Item name="project_id" label="关联项目" rules={[{ required: true }]}
                data-dev="应收应付 > 编辑 > 项目">
                <Select allowClear showSearch optionFilterProp="label"
                  options={projects.map(p => ({ label: p.name, value: p.id }))} placeholder="选择项目" />
              </Form.Item>
              {isAr ? (
                <Form.Item name="customer_id" label="客户" rules={[{ required: true }]}
                  data-dev="应收应付 > 编辑 > 客户">
                  <Select allowClear showSearch optionFilterProp="label"
                    options={customers.map(c => ({ label: c.name || c.full_name, value: c.id }))} placeholder="选择客户" />
                </Form.Item>
              ) : (
                <Form.Item name="supplier_id" label="供应商" rules={[{ required: true }]}
                  data-dev="应收应付 > 编辑 > 供应商">
                  <Select allowClear showSearch optionFilterProp="label"
                    options={suppliers.map(s => ({ label: s.name, value: s.id }))} placeholder="选择供应商" />
                </Form.Item>
              )}
            </>
          )}
          <Form.Item name="total_amount" label="金额" rules={[{ required: true }]}
            data-dev="应收应付 > 编辑 > 金额">
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="paid_amount" label="已收/已付金额"
            data-dev="应收应付 > 编辑 > 已收已付金额">
            <InputNumber min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
          </Form.Item>
          <Form.Item name="due_date" label="到期日"
            data-dev="应收应付 > 编辑 > 到期日">
            <DatePicker style={{ width: '100%' }} placeholder="选择到期日" />
          </Form.Item>
          <Form.Item name="remark" label="备注"
            data-dev="应收应付 > 编辑 > 备注">
            <Input placeholder="备注说明" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
