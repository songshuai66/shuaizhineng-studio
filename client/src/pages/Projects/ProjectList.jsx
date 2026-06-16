import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Table, Button, Input, Select, Form, Row, Col, Tag, Segmented, message, Typography, Card, Statistic } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { useBusinessLines } from '../../hooks/useBusinessLine';
import { statusColors, statuses } from './config/statusConfig';
import { useProjectStatus } from './hooks/useProjectStatus';
import { useProjectListData } from './hooks/useProjectListData';
import { useProjectListHandlers } from './hooks/useProjectListHandlers';
import buildColumns from './columns';
import ProjectModals from './ProjectModals';
import CreateServiceTicketModal from './components/CreateServiceTicketModal';

const { Text } = Typography;

export default function ProjectList({ defaultScope = 'my' }) {
  const { configMap } = useBusinessLines();
  const canViewAll = true;
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } })();

  const [scope, setScope] = useState(defaultScope);
  const [activeTab, setActiveTab] = useState('全部');
  const [searchText, setSearchText] = useState('');
  const [filterBusinessLine, setFilterBusinessLine] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCurrentStage, setFilterCurrentStage] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const [detailItem, setDetailItem] = useState(null);
  const [detailNodes, setDetailNodes] = useState([]);
  const [detailExpenses, setDetailExpenses] = useState([]);
  const [detailInspections, setDetailInspections] = useState([]);
  const [detailAcceptances, setDetailAcceptances] = useState([]);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseProject, setExpenseProject] = useState(null);
  const [expenseForm] = Form.useForm();
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [inspectionProject, setInspectionProject] = useState(null);
  const [inspectionPhotos, setInspectionPhotos] = useState([]);
  const [inspectionForm] = Form.useForm();
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('');
  const [ticketTarget, setTicketTarget] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const prefilledCustomerId = searchParams.get('customer_id');
  const autoAction = searchParams.get('action');

  const { data, stats, customers, setCustomers, users, loading, nodeMap, stageOptions, pagination, setPagination, sortRef, pageSizeRef, fetchData, fetchStats, todoStats } = useProjectListData({ scope, currentUser, activeTab, filterBusinessLine, filterStatus, filterCurrentStage, searchText });
  const { changeProjectStatus } = useProjectStatus(data, fetchData, fetchStats);
  const { handleSearch, handleReset, handleSubmit, handleDelete, openDetail, openExpense, submitExpense, openInspection, submitInspection, openEdit, getSortOrder } = useProjectListHandlers({
    setSearchText, setFilterBusinessLine, setFilterStatus, setFilterCurrentStage,
    setActiveTab, setSortBy, setSortDir, sortRef, pageSizeRef,
    fetchData, fetchStats,
    form, editItem, setModalOpen, setEditItem,
    setDetailItem, setDetailNodes, setDetailExpenses, setDetailInspections, setDetailAcceptances,
    setExpenseModalOpen, setExpenseProject, expenseForm, expenseProject,
    setInspectionModalOpen, setInspectionProject, setInspectionPhotos, inspectionPhotos, inspectionForm, inspectionProject,
    sortBy, sortDir,
  });

  // URL 参数预填: ?customer_id=123&action=create → 自动打开创建弹窗并预填客户信息
  useEffect(() => {
    if (prefilledCustomerId && autoAction === 'create') {
      request.get(`/customers/${prefilledCustomerId}`).then(res => {
        if (res?.code === 200 && res.data) {
          const c = res.data;
          const extData = (typeof c.ext_data === 'string' ? JSON.parse(c.ext_data || '{}') : c.ext_data) || {};
          const community = c.community || extData.community || '';
          const house = c.house_number || extData.house_number || '';
          const bl = c.business_line || '智能整装';
          const pn = [community, house, bl].filter(Boolean).join(' ');
          form.setFieldsValue({
            customer_id: c.id,
            business_line: bl,
            name: pn,
            address: c.address || extData.address || '',
            _cust_name: c.name || '',
            _cust_phone: c.phone || '',
            _cust_community: community,
            _cust_house: house,
            _cust_style: c.decoration_style || extData.decoration_style || '',
            _cust_area: c.house_area || extData.house_area || '',
            description: c.customer_demand || '',
          });
          // 确保客户下拉列表中包含该客户
          setCustomers(prev => {
            if (prev.some(x => x.id === c.id)) return prev;
            return [...prev, { id: c.id, name: c.name, phone: c.phone }];
          });
          setModalOpen(true);
          // 清除 URL 参数，避免刷新重复弹窗
          searchParams.delete('customer_id');
          searchParams.delete('action');
          setSearchParams(searchParams, { replace: true });
        }
      }).catch(() => { message.error('获取客户信息失败'); });
    }
  }, [prefilledCustomerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = buildColumns({
    nodeMap, customers, users, configMap, statusColors, statuses,
    getSortOrder, changeProjectStatus,
    openExpense, openInspection, openDetail, onEdit: openEdit, onDelete: handleDelete, onOpenTicket: setTicketTarget,
  });

  const tabFilters = ['全部', ...Object.keys(configMap)];
  const statItems = [
    { label: '项目总数', val: stats.total, unit: '', color: '#666', dev: 'stat-total' },
    { label: '进行中', val: stats.active, unit: '', color: '#fa8c16', dev: 'stat-active' },
    { label: '合同总额', val: (stats.total_contract || 0).toLocaleString(), unit: '¥', color: '#722ed1', dev: 'stat-contract' },
    { label: '回款金额', val: (stats.total_revenue || 0).toLocaleString(), unit: '¥', color: '#1890ff', dev: 'stat-revenue' },
    { label: '总支出', val: (stats.total_cost || 0).toLocaleString(), unit: '¥', color: '#ff4d4f', dev: 'stat-cost' },
    { label: '当前利润', val: (stats.total_profit || 0).toLocaleString(), unit: '¥', color: (stats.total_profit || 0) >= 0 ? '#52c41a' : '#ff4d4f', dev: 'stat-profit' },
  ];

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {statItems.map((item, i) => (
          <Col xs={12} sm={8} md={4} key={item.label}>
            <Card size="small" style={{ borderTop: `3px solid ${item.color}` }}>
              <Statistic
                title={item.label}
                value={item.unit === '¥' ? item.val : Number(item.val)}
                prefix={item.unit === '¥' ? '¥' : undefined}
                styles={{ content: { color: item.color, fontWeight: 700, fontSize: 20 } }}
              />
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={0} align="top" wrap={false}>
        <Col flex="200px" style={{ paddingRight: 0 }}>
          <div style={{ position: 'sticky', top: 16 }}>
            <div style={{ padding: '12px 16px', marginBottom: 4 }}>
              <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>项目类别</Text>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {tabFilters.map(t => {
                const active = activeTab === t;
                return (
                  <div key={t} onClick={() => { setActiveTab(t); setFilterBusinessLine(''); }}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 16px', cursor: 'pointer', borderRadius: 6, margin: '1px 8px', background: active ? 'rgba(0,122,255,0.08)' : 'transparent', color: active ? '#007AFF' : '#333', fontWeight: active ? 600 : 400, fontSize: 13, transition: 'all 0.15s' }}
                    data-dev={active ? `项目列表 > 侧边栏 > ${t} | active` : `项目列表 > 侧边栏 > ${t} | nav-item`}>
                    <span>{t}</span>
                    {t === '全部' && <span style={{ fontSize: 12, color: active ? '#007AFF' : '#999', fontWeight: 600 }}>{stats.total}</span>}
                  </div>
                );
              })}
            </div>
            <div style={{ margin: '16px 16px 12px', borderTop: '1px solid #f0f0f0' }} />
            <div style={{ padding: '0 16px 12px' }}>
              <Text type="secondary" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 }}>数据概览</Text>
            </div>
            <div style={{ padding: '0 12px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {statItems.map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#fff', borderRadius: 8, borderLeft: `3px solid ${item.color}`, boxShadow: '0 1px 2px rgba(0,0,0,0.06)', transition: 'all 0.2s' }}
                  data-dev={`项目列表 > 侧边栏 > 数据概览 > ${item.label} | ${item.dev}`}>
                  <span style={{ fontSize: 12, color: '#888' }}>{item.label}</span>
                  <span style={{ fontSize: 15, fontWeight: 700, color: item.color }}>{item.unit}{item.val}</span>
                </div>
              ))}
            </div>
          </div>
        </Col>

        <Col flex="auto" style={{ paddingLeft: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Segmented value={scope} onChange={setScope}
              options={[{ label: '我的项目', value: 'my' }, ...(canViewAll ? [{ label: '全部项目', value: 'all' }] : [])]}
              data-dev="项目列表 > 范围切换 | scope" />
            {todoStats.inspections > 0 && <Tag color="orange" style={{ cursor: 'pointer' }}>待巡检 {todoStats.inspections}</Tag>}
            {todoStats.acceptances > 0 && <Tag color="green" style={{ cursor: 'pointer' }}>待验收 {todoStats.acceptances}</Tag>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Select value={filterStatus || undefined} onChange={setFilterStatus} placeholder="全部状态" allowClear style={{ width: 120 }}
              data-dev="项目列表 > 状态筛选 | status" options={statuses.map(s => ({ value: s, label: s }))} />
            <Select value={filterCurrentStage || undefined} onChange={setFilterCurrentStage} placeholder="当前阶段" allowClear showSearch style={{ width: 130 }}
              data-dev="项目列表 > 当前阶段筛选 | current_stage" options={stageOptions.map(s => ({ value: s, label: s }))} />
            <Input placeholder="搜索项目..." prefix={<SearchOutlined style={{ color: '#999' }} />} allowClear
              value={searchText} onChange={e => setSearchText(e.target.value)} onPressEnter={handleSearch}
              style={{ width: 280, borderRadius: 8 }} data-dev="项目列表 > 搜索 | search" />
            <div style={{ flex: 1 }} />
            <Button type="primary" icon={<PlusOutlined />} data-dev="项目列表 > 新建项目 | btn-add"
              onClick={async () => { setEditItem(null); form.resetFields(); try { const res = await request.get('/customers', { params: { pageSize: 200 } }); setCustomers(Array.isArray(res.data) ? res.data : (res.data?.list || [])); } catch (e) { message.error('加载客户列表失败'); } setModalOpen(true); }}>
              新建项目</Button>
          </div>

          <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
            pagination={{ ...pagination, showSizeChanger: true, showQuickJumper: true,
              showTotal: t => `共 ${t} 条`,
              onChange: page => fetchData(page),
              onShowSizeChange: (_, size) => { pageSizeRef.current = size; setPagination(p => ({ ...p, pageSize: size, current: 1 })); fetchData(1); },
            }}
            onChange={(_pagination, _filters, sorter, extra) => {
              if (extra?.action === 'sort') {
                const by = sorter.order ? (sorter.columnKey || sorter.field || '') : '';
                const dir = sorter.order === 'ascend' ? 'ASC' : 'DESC';
                sortRef.current = { by, dir }; setSortBy(by); setSortDir(dir);
                fetchData(1);
              }
            }}
            size="small" scroll={{ x: 1500 }} />
        </Col>
      </Row>

      <ProjectModals
        modalOpen={modalOpen} setModalOpen={setModalOpen} editItem={editItem} setEditItem={setEditItem}
        form={form} handleSubmit={handleSubmit}
        customers={customers} setCustomers={setCustomers} users={users}
        configMap={configMap} statuses={statuses} statusColors={statusColors}
        detailItem={detailItem} setDetailItem={setDetailItem}
        detailNodes={detailNodes} detailExpenses={detailExpenses}
        detailInspections={detailInspections} detailAcceptances={detailAcceptances}
        expenseModalOpen={expenseModalOpen} setExpenseModalOpen={setExpenseModalOpen}
        expenseProject={expenseProject} expenseForm={expenseForm} submitExpense={submitExpense}
        inspectionModalOpen={inspectionModalOpen} setInspectionModalOpen={setInspectionModalOpen}
        inspectionProject={inspectionProject} inspectionPhotos={inspectionPhotos}
        setInspectionPhotos={setInspectionPhotos} inspectionForm={inspectionForm} submitInspection={submitInspection}
      />
      <CreateServiceTicketModal
        open={!!ticketTarget}
        onClose={() => setTicketTarget(null)}
        projectId={ticketTarget?.id}
        customerId={ticketTarget?.customer_id}
        projectName={ticketTarget?.name}
        customerName={ticketTarget ? (customers.find(c => c.id === ticketTarget.customer_id)?.name || '-') : '-'}
      />
    </div>
  );
}
