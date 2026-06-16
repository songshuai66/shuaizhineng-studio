import React, { useState } from 'react';
import { Card, Select, Space, Button, Tabs, Badge, Table, Form } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { useExpenseData } from './hooks/useExpenseData';
import { useExpenseHandlers } from './hooks/useExpenseHandlers';
import useExpenseColumns from './hooks/useExpenseColumns';
import ExpenseFormModal from './components/ExpenseFormModal';
import ExpenseSummary from './components/ExpenseSummary';
import ExpenseDetailDrawer from './components/ExpenseDetailDrawer';

export default function ProjectExpenses() {
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [filterProject, setFilterProject] = useState(null);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterApproval, setFilterApproval] = useState(null);
  const [form] = Form.useForm();
  const [ocrResult, setOcrResult] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [tabKey, setTabKey] = useState('all');

  const { data, projects, nodes, loading, summary, totals, fetchData, fetchProjects, fetchNodes } = useExpenseData(filterProject, filterCategory, filterApproval, tabKey);
  const { handleOCR, handleSubmit, handleApprove, handleWithdraw, fetchDetail, handleDelete, openEdit } = useExpenseHandlers({
    form, fetchData, setModalOpen, setOcrResult, setOcrLoading, setEditMode, setEditId, setDetailOpen, setDetailData, fetchNodes,
  });
  const { columns, APPROVAL_COLORS, PAYMENT_COLORS, CATEGORY_COLORS } = useExpenseColumns({ handleApprove, handleWithdraw, handleDelete, openEdit, fetchDetail });

  const pendingCount = data.filter(e => e.approval_status === '待审批').length;

  return (
    <div>
      <ExpenseSummary totals={totals} summary={summary} data={data} CATEGORY_COLORS={CATEGORY_COLORS} />

      <Card size="small" style={{ marginBottom: 16 }} data-dev="项目支出 > 筛选区域 | expenses:filters">
        <Space wrap>
          <Select value={filterProject} onChange={v => { setFilterProject(v); fetchNodes(v); }} allowClear
            style={{ width: 260 }} options={projects.map(p => ({ label: p.name, value: p.id }))}
            placeholder="筛选项目" showSearch optionFilterProp="label" data-dev="项目支出 > 筛选 > 项目 | filter-project" />
          <Select value={filterCategory} onChange={v => setFilterCategory(v)} allowClear style={{ width: 120 }}
            options={['人工费', '材料费', '设备采购', '运输费', '外包费', '差旅费', '其他'].map(t => ({ label: t, value: t }))}
            placeholder="支出类别" data-dev="项目支出 > 筛选 > 类别 | filter-category" />
          <Select value={filterApproval} onChange={v => setFilterApproval(v)} allowClear style={{ width: 120 }}
            options={['待审批', '已通过', '已驳回', '已撤回'].map(t => ({ label: t, value: t }))}
            placeholder="审批状态" data-dev="项目支出 > 筛选 > 审批状态 | filter-approval" />
          <Button icon={<SearchOutlined />} onClick={() => fetchData()} data-dev="项目支出 > 筛选 > 查询 | btn-search">查询</Button>
          <Button icon={<ReloadOutlined />} onClick={() => { setFilterProject(null); setFilterCategory(null); setFilterApproval(null); fetchData(); }} data-dev="项目支出 > 筛选 > 重置 | btn-reset">重置</Button>
          <Button type="primary" icon={<PlusOutlined />} data-dev="项目支出 > 添加支出按钮 | btn-add" onClick={() => {
            setEditMode(false); setEditId(null); setOcrResult(null); form.resetFields();
            if (filterProject) form.setFieldsValue({ project_id: filterProject });
            setModalOpen(true);
          }}>添加支出</Button>
        </Space>
      </Card>

      <Tabs activeKey={tabKey} onChange={k => {
        setTabKey(k);
        if (k === 'pending') fetchData({ approval_status: '待审批' });
        else if (k === 'approved') fetchData({ approval_status: '已通过' });
        else if (k === 'rejected') fetchData({ approval_status: '已驳回' });
        else fetchData();
      }}
        items={[
          { key: 'all', label: '全部' },
          { key: 'pending', label: <Badge count={pendingCount} offset={[6, -2]}>待审批</Badge> },
          { key: 'approved', label: '已通过' },
          { key: 'rejected', label: '已驳回' },
        ]}
      />

      <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
        pagination={{ pageSize: 20, showSizeChanger: true, showTotal: t => `共 ${t} 条` }}
        size="small" scroll={{ x: 1300 }} data-dev="项目支出 > 数据表格 | expenses:table" />

      <ExpenseFormModal
        modalOpen={modalOpen}
        editMode={editMode} editId={editId}
        handleSubmit={handleSubmit}
        setModalOpen={setModalOpen}
        form={form} setOcrResult={setOcrResult} setEditMode={setEditMode}
        ocrResult={ocrResult} ocrLoading={ocrLoading} handleOCR={handleOCR}
        projects={projects} nodes={nodes} fetchNodes={fetchNodes}
      />

      <ExpenseDetailDrawer
        detailOpen={detailOpen} setDetailOpen={setDetailOpen}
        detailData={detailData} fetchDetail={fetchDetail}
        APPROVAL_COLORS={APPROVAL_COLORS} PAYMENT_COLORS={PAYMENT_COLORS}
        handleApprove={handleApprove} handleWithdraw={handleWithdraw}
      />
    </div>
  );
}
