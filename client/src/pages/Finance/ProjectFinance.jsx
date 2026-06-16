import React, { useState, useEffect, useCallback } from 'react';
import { Table, Select, Card, Statistic, Row, Col, DatePicker, Space, Button, Tag } from 'antd';
import { PlusCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';
import useFinanceData from './hooks/useFinanceData';
import useFinanceHandlers from './hooks/useFinanceHandlers';
import useProjectFinanceColumns from './columns/useProjectFinanceColumns';
import EntryFormModal from './components/EntryFormModal';
import { useBusinessLineOptions } from '../../hooks/useBusinessLine';
import request from '../../utils/request';

export default function ProjectFinance() {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const { data, loading, fetchData } = useFinanceData('/finance/project');
  const { handleCreate } = useFinanceHandlers('/finance/daily', fetchData);
  const [projects, setProjects] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [filterProject, setFilterProject] = useState(null);
  const [filterBusinessLine, setFilterBusinessLine] = useState(undefined);
  const [filterStatus, setFilterStatus] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('income');
  const [currentProject, setCurrentProject] = useState(null);
  const [flowCache, setFlowCache] = useState({});

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    request.get('/projects').then(r => setProjects(r.data?.list || [])).catch(() => {});
    request.get('/finance-accounts').then(r => setAccounts(r.data?.list || [])).catch(() => {});
  }, []);

  const doFilter = useCallback(() => {
    const params = {};
    if (filterProject) params.project_id = filterProject;
    if (filterBusinessLine) params.business_line = filterBusinessLine;
    if (filterStatus) params.status = filterStatus;
    if (dateRange?.[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
    if (dateRange?.[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
    fetchData(params);
  }, [filterProject, filterBusinessLine, filterStatus, dateRange, fetchData]);

  useEffect(() => { doFilter(); }, [doFilter]);

  const stats = React.useMemo(() => ({
    totalProjects: data.length,
    totalContract: data.reduce((s, r) => s + (r.contract_price || 0), 0),
    totalIncome: data.reduce((s, r) => s + (r.income || 0), 0),
    totalExpense: data.reduce((s, r) => s + (r.expense || 0), 0),
    receivableBalance: data.reduce((s, r) => s + Math.max((r.contract_price || 0) - (r.income || 0), 0), 0),
  }), [data]);

  const fetchFlowByProject = useCallback(async (projectId) => {
    if (flowCache[projectId]) return;
    try {
      const res = await request.get('/finance/flow', { params: { project_id: projectId, limit: 10 } });
      const flow = res.data?.list || res.data || [];
      setFlowCache(prev => ({ ...prev, [projectId]: flow }));
    } catch {}
  }, [flowCache]);

  const expandedRowRender = useCallback((record) => {
    const flow = flowCache[record.id];
    if (!flow) {
      fetchFlowByProject(record.id);
      return <div style={{ padding: 16, textAlign: 'center', color: '#999' }}>加载中...</div>;
    }
    if (flow.length === 0) return <div style={{ padding: 16, textAlign: 'center', color: '#999' }}>暂无流水记录</div>;
    const flowCols = [
      { title: '日期', dataIndex: 'transaction_on', width: 110 },
      { title: '方向', dataIndex: 'direction', width: 70, render: v => <Tag color={v === '收入' ? 'green' : 'red'}>{v}</Tag> },
      { title: '类别', dataIndex: 'category', width: 100 },
      { title: '金额', dataIndex: 'amount', width: 110, render: (v, r) => <span style={{ color: r.direction === '收入' ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>{r.direction === '收入' ? '+' : '-'}¥{Number(v || 0).toLocaleString()}</span> },
      { title: '摘要', dataIndex: 'summary', ellipsis: true },
    ];
    return <Table dataSource={flow} columns={flowCols} rowKey="id" size="small" pagination={false} scroll={{ x: 500 }} />;
  }, [flowCache, fetchFlowByProject]);

  const openIncomeModal = useCallback((project) => {
    setCurrentProject(project);
    setModalType('income');
    setModalOpen(true);
  }, []);
  const openExpenseModal = useCallback((project) => {
    setCurrentProject(project);
    setModalType('expense');
    setModalOpen(true);
  }, []);

  const handleModalOk = useCallback(async (values) => {
    const ok = await handleCreate({ ...values, type: modalType, project_id: currentProject?.id });
    if (ok) {
      setModalOpen(false);
      if (currentProject?.id) setFlowCache(prev => { const n = { ...prev }; delete n[currentProject.id]; return n; });
    }
  }, [modalType, currentProject, handleCreate]);

  const columns = useProjectFinanceColumns({
    onViewFlow: () => {},
    onRecordIncome: openIncomeModal,
    onRecordExpense: openExpenseModal,
  });

  return (
    <div data-dev="项目财务 | project_finance">
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card size="small" data-dev="项目财务 > 统计 | 项目数"><Statistic title="项目数" value={stats.totalProjects} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="项目财务 > 统计 | 合同总额"><Statistic title="合同总额" value={stats.totalContract} precision={0} prefix="¥" styles={{ content: { color: '#1677ff' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="项目财务 > 统计 | 总收款"><Statistic title="总收款" value={stats.totalIncome} precision={0} prefix="¥" styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="项目财务 > 统计 | 总支出"><Statistic title="总支出" value={stats.totalExpense} precision={0} prefix="¥" styles={{ content: { color: '#ff4d4f' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="项目财务 > 统计 | 应收余额"><Statistic title="应收余额" value={stats.receivableBalance} precision={0} prefix="¥" styles={{ content: { color: '#faad14' } }} /></Card></Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select allowClear showSearch optionFilterProp="label" style={{ width: 220 }}
            value={filterProject} onChange={setFilterProject}
            options={projects.map(p => ({ label: p.name, value: p.id }))}
            placeholder="筛选项目" data-dev="项目财务 > 筛选 | 项目" />
          <Select allowClear style={{ width: 140 }}
            value={filterBusinessLine} onChange={setFilterBusinessLine}
            options={businessLineOptions} placeholder="业务线" data-dev="项目财务 > 筛选 | 业务线" />
          <Select allowClear style={{ width: 120 }}
            value={filterStatus} onChange={setFilterStatus}
            options={['进行中', '已结算', '已暂停', '已取消'].map(s => ({ label: s, value: s }))}
            placeholder="状态" data-dev="项目财务 > 筛选 | 状态" />
          <DatePicker.RangePicker value={dateRange} onChange={setDateRange} data-dev="项目财务 > 筛选 | 日期范围" />
        </Space>
      </Card>

      <Card size="small"
        title={<span data-dev="项目财务 | 项目列表">项目财务</span>}
        extra={
          <Space>
            <Button type="primary" ghost icon={<PlusCircleOutlined />}
              onClick={() => { setCurrentProject(null); setModalType('income'); setModalOpen(true); }}
              data-dev="项目财务 > 工具栏 | 记录收款">记录收款</Button>
            <Button danger ghost icon={<MinusCircleOutlined />}
              onClick={() => { setCurrentProject(null); setModalType('expense'); setModalOpen(true); }}
              data-dev="项目财务 > 工具栏 | 记录支出">记录支出</Button>
          </Space>
        }>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
          size="small" scroll={{ x: 1300 }}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }}
          expandable={{ expandedRowRender, rowExpandable: () => true }} />
      </Card>

      <EntryFormModal open={modalOpen} onOk={handleModalOk}
        onCancel={() => setModalOpen(false)} accounts={accounts} projects={projects} />
    </div>
  );
}
