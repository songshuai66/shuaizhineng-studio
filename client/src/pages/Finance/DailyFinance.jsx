import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Select, DatePicker, Space, Input, Card, Statistic, Row, Col } from 'antd';
import { PlusOutlined, ExportOutlined, ImportOutlined } from '@ant-design/icons';
import useFinanceData from './hooks/useFinanceData';
import useFinanceHandlers from './hooks/useFinanceHandlers';
import useDailyFinanceColumns from './columns/useDailyFinanceColumns';
import EntryFormModal from './components/EntryFormModal';
import BatchImportModal from './components/BatchImportModal';
import request from '../../utils/request';

const CATEGORY_OPTIONS = ['合同收款', '项目收款', '采购付款', '服务收入', '装修收款', '退款', '报销', '工资', '房租', '水电', '差旅', '转账', '其他']
  .map(v => ({ label: v, value: v }));

export default function DailyFinance() {
  const { data, loading, fetchData } = useFinanceData('/finance/daily');
  const { handleCreate, handleUpdate, handleDelete } = useFinanceHandlers('/finance/daily', fetchData);
  const [accounts, setAccounts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [filterDirection, setFilterDirection] = useState(null);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterAccount, setFilterAccount] = useState(null);
  const [filterDate, setFilterDate] = useState(null);
  const [filterKeyword, setFilterKeyword] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    request.get('/finance-accounts').then(r => setAccounts(r.data?.list || [])).catch(() => {});
    request.get('/projects').then(r => setProjects(r.data?.list || [])).catch(() => {});
  }, []);

  const doFilter = useCallback(() => {
    const params = {};
    if (filterDirection) params.direction = filterDirection;
    if (filterCategory) params.category = filterCategory;
    if (filterAccount) params.account_id = filterAccount;
    if (filterDate) params.date = filterDate.format('YYYY-MM-DD');
    if (filterKeyword) params.keyword = filterKeyword;
    fetchData(params);
  }, [filterDirection, filterCategory, filterAccount, filterDate, filterKeyword, fetchData]);

  useEffect(() => { doFilter(); }, [doFilter]);

  const stats = React.useMemo(() => {
    const isIncome = (r) => r.direction === '收入' || r.direction === 'income' || r.type === 'income';
    const income = data.filter(isIncome).reduce((s, r) => s + (r.amount || 0), 0);
    const expense = data.filter(r => !isIncome(r)).reduce((s, r) => s + (r.amount || 0), 0);
    return { income, expense, net: income - expense };
  }, [data]);

  const handleAdd = useCallback(() => { setEditingItem(null); setModalOpen(true); }, []);
  const handleEdit = useCallback((record) => { setEditingItem(record); setModalOpen(true); }, []);

  const handleModalOk = useCallback(async (values) => {
    const ok = editingItem
      ? await handleUpdate(editingItem.id, values)
      : await handleCreate(values);
    if (ok) setModalOpen(false);
  }, [editingItem, handleCreate, handleUpdate]);

  const handleBatchImport = useCallback(async (records) => {
    try {
      await request.post('/finance/daily/batch', { records });
      fetchData(); setImportOpen(false);
    } catch {}
  }, [fetchData]);

  const handleExport = useCallback(() => {
    const csv = [['日期', '方向', '类别', '金额', '摘要', '账户', '关联项目', '关联客户'].join(',')]
      .concat(data.map(r => [r.transaction_on, r.direction, r.category, r.amount, r.summary, r.account_name, r.project_name, r.customer_name].join(',')))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = '日常流水导出.csv'; a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const columns = useDailyFinanceColumns({ onEdit: handleEdit, onDelete: handleDelete });

  return (
    <div data-dev="日常流水 | daily_finance">
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card size="small" data-dev="日常流水 > 统计 | 本月收入"><Statistic title="本月收入" value={stats.income} prefix="¥" precision={0} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="日常流水 > 统计 | 本月支出"><Statistic title="本月支出" value={stats.expense} prefix="¥" precision={0} styles={{ content: { color: '#ff4d4f' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="日常流水 > 统计 | 净额"><Statistic title="净额" value={stats.net} prefix="¥" precision={0} valueStyle={{ color: stats.net >= 0 ? '#52c41a' : '#ff4d4f' }} /></Card></Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select allowClear style={{ width: 110 }}
            value={filterDirection} onChange={setFilterDirection}
            options={[{ label: '收入', value: '收入' }, { label: '支出', value: '支出' }]}
            placeholder="收支方向" data-dev="日常流水 > 筛选 | 方向" />
          <Select allowClear showSearch style={{ width: 130 }}
            value={filterCategory} onChange={setFilterCategory}
            options={CATEGORY_OPTIONS} placeholder="类别" data-dev="日常流水 > 筛选 | 类别" />
          <Select allowClear showSearch optionFilterProp="label" style={{ width: 150 }}
            value={filterAccount} onChange={setFilterAccount}
            options={accounts.map(a => ({ label: a.name, value: a.id }))}
            placeholder="账户" data-dev="日常流水 > 筛选 | 账户" />
          <DatePicker value={filterDate} onChange={setFilterDate} placeholder="筛选日期" data-dev="日常流水 > 筛选 | 日期" />
          <Input.Search allowClear style={{ width: 200 }} value={filterKeyword}
            onChange={e => setFilterKeyword(e.target.value)} onSearch={() => doFilter()}
            placeholder="搜索摘要/对方" data-dev="日常流水 > 筛选 | 关键词" />
        </Space>
      </Card>

      <Card size="small"
        title={<span data-dev="日常流水 | 记录列表">日常流水</span>}
        extra={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}
              data-dev="日常流水 > 工具栏 | 新增记录">新增记录</Button>
            <Button icon={<ImportOutlined />} onClick={() => setImportOpen(true)}
              data-dev="日常流水 > 工具栏 | 批量导入">批量导入</Button>
            <Button icon={<ExportOutlined />} onClick={handleExport}
              data-dev="日常流水 > 工具栏 | 导出Excel">导出Excel</Button>
          </Space>
        }>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
          size="small" scroll={{ x: 1200 }}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }} />
      </Card>

      <EntryFormModal open={modalOpen} onOk={handleModalOk}
        onCancel={() => { setModalOpen(false); setEditingItem(null); }}
        accounts={accounts} projects={projects} editItem={editingItem} />
      <BatchImportModal open={importOpen} onOk={handleBatchImport}
        onCancel={() => setImportOpen(false)} />
    </div>
  );
}
