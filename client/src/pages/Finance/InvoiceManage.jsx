import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Table, Select, DatePicker, Card, Statistic, Row, Col, Space, Button, Tabs, Input, message, Modal } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useInvoiceColumns from './columns/useInvoiceColumns';
import InvoiceFormModal from './components/InvoiceFormModal';

const STATUS_OPTS = ['draft', 'issued', 'mailed', 'signed', 'voided', 'pending', 'verified'].map(v => ({
  label: { draft: '草稿', issued: '已开票', mailed: '已邮寄', signed: '已签收', voided: '已作废', pending: '待认证', verified: '已认证' }[v], value: v }));
const TYPE_OPTS = [{ label: '开票(销售)', value: 'sales' }, { label: '收票(采购)', value: 'purchase' }];

export default function InvoiceManage() {
  const [activeTab, setActiveTab] = useState('sales');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [projects, setProjects] = useState([]);

  // Filters
  const [fKeyword, setFKeyword] = useState('');
  const [fStatus, setFStatus] = useState(null);
  const [fDateRange, setFDateRange] = useState(null);
  const [fType, setFType] = useState(null);

  // Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const isSales = activeTab === 'sales';
  const isPool = activeTab === 'pool';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (!isPool) params.invoice_type = isSales ? 'sales' : 'purchase';
      if (isPool && fType) params.invoice_type = fType;
      if (fStatus) params.status = fStatus;
      if (fDateRange?.[0]) params.start_date = fDateRange[0].format('YYYY-MM-DD');
      if (fDateRange?.[1]) params.end_date = fDateRange[1].format('YYYY-MM-DD');
      if (fKeyword && isPool) params.keyword = fKeyword;
      const res = await request.get('/finance-invoices', { params });
      setData(res.data?.list || res.data || []);
    } catch (e) {
      message.error(e?.message || '加载失败');
    } finally { setLoading(false); }
  }, [isSales, isPool, fType, fStatus, fDateRange, fKeyword]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    request.get('/customers', { params: { limit: 999 } }).then(r => setCustomers(r.data?.list || r.data || [])).catch(() => {});
    request.get('/suppliers', { params: { limit: 999 } }).then(r => setSuppliers(r.data?.list || r.data || [])).catch(() => {});
    request.get('/projects', { params: { limit: 999 } }).then(r => setProjects(r.data?.list || r.data || [])).catch(() => {});
  }, []);

  const resetFilters = useCallback(() => {
    setFKeyword(''); setFStatus(null); setFDateRange(null); setFType(null);
  }, []);

  const handleTabChange = useCallback((key) => { setActiveTab(key); resetFilters(); }, [resetFilters]);

  const stats = useMemo(() => {
    const total = data.reduce((s, r) => s + (r.total_amount || 0), 0);
    const amount = data.reduce((s, r) => s + (r.amount || 0), 0);
    const now = new Date();
    const thisMonth = data.filter(r => {
      if (!r.invoice_date) return false;
      const d = new Date(r.invoice_date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, r) => s + (r.total_amount || 0), 0);
    const unpaid = data.filter(r => r.status === 'issued' || r.status === 'mailed').reduce((s, r) => s + (r.total_amount || 0), 0);
    const pending = data.filter(r => r.status === 'draft' || r.status === 'pending').reduce((s, r) => s + (r.total_amount || 0), 0);
    const verified = data.filter(r => r.status === 'verified').reduce((s, r) => s + (r.total_amount || 0), 0);
    return { total, amount, thisMonth, unpaid, pending, verified };
  }, [data]);

  const handleAdd = useCallback(() => { setEditItem(null); setFormOpen(true); }, []);
  const handleEdit = useCallback((record) => { setEditItem(record); setFormOpen(true); }, []);

  const handleFormOk = useCallback(async (values) => {
    try {
      if (editItem) {
        await request.put(`/finance-invoices/${editItem.id}`, values);
        message.success('更新成功');
      } else {
        if (!values.invoice_type) values.invoice_type = isSales ? 'sales' : 'purchase';
        await request.post('/finance-invoices', values);
        message.success('创建成功');
      }
      setFormOpen(false); fetchData();
    } catch (e) { message.error(e?.message || (editItem ? '更新失败' : '创建失败')); }
  }, [editItem, isSales, fetchData]);

  const handleVoid = useCallback((record) => {
    Modal.confirm({
      title: '确认作废', content: `确定要作废发票 ${record.invoice_no || record.id} 吗？`,
      onOk: async () => {
        try { await request.put(`/finance-invoices/${record.id}`, { ...record, status: 'voided' }); message.success('已作废'); fetchData(); }
        catch (e) { message.error(e?.message || '操作失败'); }
      },
    });
  }, [fetchData]);

  const handleVerify = useCallback((record) => {
    Modal.confirm({
      title: '确认认证', content: `确定认证发票 ${record.invoice_no || record.id} 吗？`,
      onOk: async () => {
        try { await request.put(`/finance-invoices/${record.id}`, { ...record, status: 'verified' }); message.success('已认证'); fetchData(); }
        catch (e) { message.error(e?.message || '操作失败'); }
      },
    });
  }, [fetchData]);

  const { salesColumns, purchaseColumns, poolColumns } = useInvoiceColumns({ onEdit: handleEdit, onVoid: handleVoid, onVerify: handleVerify });

  const currentColumns = isPool ? poolColumns : (isSales ? salesColumns : purchaseColumns);

  return (
    <div data-dev="发票管理 | finance_invoice">
      <Tabs activeKey={activeTab} onChange={handleTabChange}
        items={[{ key: 'sales', label: '开票管理' }, { key: 'purchase', label: '收票管理' }, { key: 'pool', label: '发票池' }]}
        style={{ marginBottom: 0 }} data-dev="发票管理 > 标签页 | tab" />

      {!isPool && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col flex={1}><Card size="small" data-dev="发票管理 > 统计 | 本月{isSales ? '开票' : '收票'}金额"><Statistic title={`本月${isSales ? '开票' : '收票'}金额`} value={stats.thisMonth} prefix="¥" precision={0} styles={{ content: { color: '#1677ff' } }} /></Card></Col>
          {isSales ? (
            <Col flex={1}><Card size="small" data-dev="发票管理 > 统计 | 已开票未收款"><Statistic title="已开票未收款" value={stats.unpaid} prefix="¥" precision={0} styles={{ content: { color: '#faad14' } }} /></Card></Col>
          ) : (
            <Col flex={1}><Card size="small" data-dev="发票管理 > 统计 | 待认证专票"><Statistic title="待认证专票" value={stats.pending} prefix="¥" precision={0} styles={{ content: { color: '#faad14' } }} /></Card></Col>
          )}
          <Col flex={1}><Card size="small" data-dev="发票管理 > 统计 | {isSales ? '待开票金额' : '已认证专票'}"><Statistic title={isSales ? '待开票金额' : '已认证专票'} value={isSales ? stats.pending : stats.verified} prefix="¥" precision={0} valueStyle={{ color: isSales ? '#ff4d4f' : '#52c41a' }} /></Card></Col>
        </Row>
      )}

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          {isPool && (
            <Input allowClear style={{ width: 220 }} value={fKeyword}
              onChange={e => setFKeyword(e.target.value)}
              placeholder="搜索发票号/客户/供应商" data-dev="发票管理 > 筛选 | 关键词" />
          )}
          {isPool && (
            <Select allowClear style={{ width: 130 }} value={fType} onChange={setFType}
              options={TYPE_OPTS} placeholder="发票类型" data-dev="发票管理 > 筛选 | 类型" />
          )}
          <Select allowClear style={{ width: 120 }} value={fStatus} onChange={setFStatus}
            options={STATUS_OPTS} placeholder="状态" data-dev="发票管理 > 筛选 | 状态" />
          <DatePicker.RangePicker value={fDateRange} onChange={setFDateRange} data-dev="发票管理 > 筛选 | 日期范围" />
        </Space>
      </Card>

      <Card size="small"
        title={<span data-dev="发票管理 | 列表">{isPool ? '全部发票' : isSales ? '开票列表' : '收票列表'}</span>}
        extra={
          !isPool && (
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}
              data-dev="发票管理 > 工具栏 | 新增">{isSales ? '新增开票' : '新增收票'}</Button>
          )
        }>
        <Table dataSource={data} columns={currentColumns} rowKey="id"
          loading={loading} size="small" scroll={{ x: 1400 }}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} />
      </Card>

      <InvoiceFormModal open={formOpen} onOk={handleFormOk}
        onCancel={() => setFormOpen(false)} customers={customers}
        suppliers={suppliers} projects={projects} editItem={editItem} />
    </div>
  );
}
