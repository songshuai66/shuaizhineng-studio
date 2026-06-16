import { useState, useEffect, useRef } from 'react';
import {
  Table, Button, Space, Card, Form, message, Badge, Dropdown, Statistic, Row, Col, Tooltip, Typography,
} from 'antd';
const { Text } = Typography;
import {
  PlusOutlined, ExportOutlined, ImportOutlined, DownOutlined, TeamOutlined, ClockCircleOutlined, ArrowUpOutlined, PaperClipOutlined, DeleteOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import { getDisplayConfig, applyDisplayOrder, parseExtData, isFieldSearchable } from '../../config/customerFields';

import { useCustomerSettings } from '../../hooks/useCustomerSettings';
import { usePermissionContext } from '../../contexts/PermissionContext';
import { useCustomerFieldConfig } from './hooks/useCustomerFieldConfig';
import { useFieldConfigSync } from './hooks/useFieldConfigSync';
import { useCustomerPoolExport } from './hooks/useCustomerPoolExport';
import { useCustomerPoolImport } from './hooks/useCustomerPoolImport';
import { CustomerFormModal } from './components/CustomerFormModal';
import { CustomerDetailModal } from './components/CustomerDetailModal';
import { useCustomerPoolColumns } from './hooks/useCustomerPoolColumns';
import { CustomerSearchBar } from './components/CustomerSearchBar';
import { CustomerImportModal } from './components/CustomerImportModal';
import { BatchTransferModal } from './components/BatchTransferModal';
import AttachmentsModal from './components/AttachmentsModal';
import AttachmentPreview from '../../components/AttachmentPreview';
import { FollowUpModal } from './components/FollowUpModal';
import { ManagerHistoryModal } from './components/ManagerHistoryModal';
import { useCustomerPoolHandlers } from './hooks/useCustomerPoolHandlers';
import { useAttachmentColumn } from './hooks/useAttachmentColumn';
import { useFollowUp } from './hooks/useFollowUp';

const CustomerPool = () => {
  useFieldConfigSync(); // 首次使用：同步 localStorage → DB（仅跑一次）
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // 从设置中加载动态选项 + 服务状态模板
  const { optionsMap, statusInfoNodes, categoryConfigs, followStatusColorMap } = useCustomerSettings();

  // 字段权限控制
  const { roles, permissions } = usePermissionContext();
  const isAdmin = permissions.includes('*');
  const canDelete = isAdmin || permissions.includes('customers:delete');

  const {
    apiExtFields, filterableFields, fieldPermissions,
    fieldLabelMap,
    tableFieldConfigs,
    getFilterOptions,
    formDisplayConfig,
    basicVisibleFields, houseVisibleFields, extendVisibleFields,
  } = useCustomerFieldConfig({ pageKey: 'customer_pool', formPageKey: 'add_customer' });

  // 搜索条件
  const [keyword, setKeyword] = useState('');
  const [filterFollowStatus, setFilterFollowStatus] = useState([]);
  const [filterCreator, setFilterCreator] = useState(undefined);
  const [createDateRange, setCreateDateRange] = useState(null);
  const [updateDateRange, setUpdateDateRange] = useState(null);
  const [userOpts, setUserOpts] = useState([]);

  // 选中行 + 导入弹窗
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [transferVisible, setTransferVisible] = useState(false);
  const [stats, setStats] = useState({ total: 0, todayNew: 0, pending: 0 });

  // 弹窗
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('');
  const sortRef = useRef({ by: '', dir: 'DESC' });
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [form] = Form.useForm();
  const pendingFilesRef = useRef([]);
  const { attachmentColumn, fetchAttachmentCounts, attachmentModalProps, previewProps } = useAttachmentColumn();

  // 跟进记录
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showAllLogs, setShowAllLogs] = useState(false);

  // 客户经理历史
  const [managerHistoryVisible, setManagerHistoryVisible] = useState(false);
  const [managerHistoryCustomer, setManagerHistoryCustomer] = useState(null);

  // 动态筛选值
  const [dynamicFilters, setDynamicFilters] = useState({});

  // 显示配置（每次渲染直接从 localStorage 读取，确保设置页修改后立即生效）
  const getDisplayConfigNow = () => getDisplayConfig('customer_pool');

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    fetchList();
  }, [page, pageSize, sortBy, sortDir]);

  useEffect(() => {
    let cancelled = false;
    request.get('/users/all').then(res => {
      if (cancelled) return;
      const users = res.data || [];
      setUserOpts(users.map(u => ({ label: u.display_name || u.username, value: u.id })));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const fetchList = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: pageSize,
        keyword,
        created_by: filterCreator,
      };
      if (filterFollowStatus.length > 0) params.follow_status = filterFollowStatus.join(',');
      if (createDateRange && createDateRange[0]) {
        params.create_start = createDateRange[0].format('YYYY-MM-DD');
        params.create_end = createDateRange[1].format('YYYY-MM-DD');
      }
      if (updateDateRange && updateDateRange[0]) {
        params.update_start = updateDateRange[0].format('YYYY-MM-DD');
        params.update_end = updateDateRange[1].format('YYYY-MM-DD');
      }
      // 动态拓展字段筛选
      const extFilters = { ...dynamicFilters };
      if (Object.keys(extFilters).length > 0) {
        params.ext_filters = JSON.stringify(extFilters);
      }
      if (sortRef.current.by) { params.sort_by = sortRef.current.by; params.sort_dir = sortRef.current.dir; }
      const res = await request.get('/customers', { params });
      if (!mountedRef.current) return;
      const data = res.data || res;
      const rawList = data.list || data.rows || [];
      const parsedList = rawList.map(record => parseExtData(record));
      setList(parsedList);
      setTotal(data.total || 0);
      fetchAttachmentCounts(parsedList.map(r => r.id));
      const totalCount = data.total ?? 0;
      const convCount = data.conversion_count ?? 0;
      const conversionRate = totalCount > 0 ? ((convCount / totalCount) * 100).toFixed(0) + '%' : '--';
      setStats({ total: totalCount, todayNew: data.today_new ?? 0, pending: data.pending_count ?? 0, conversionRate });
    } catch (err) {
      if (!mountedRef.current) return;
      message.error('获取客户列表失败');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const {
    followUpVisible, setFollowUpVisible,
    followUpCustomer, followUpLogs,
    followUpContent, setFollowUpContent,
    followUpStatus, setFollowUpStatus,
    followUpSubmitting,
    handleFollowUp, handleAddFollowUp,
  } = useFollowUp({ fetchList });

  const { importUploading, handleDownloadTemplate, handleImport } = useCustomerPoolImport(fetchList, setImportVisible);
  const { handleExport } = useCustomerPoolExport({
    list, selectedRowKeys, selectAll, setSelectedRowKeys, setSelectAll, setLoading,
    keyword, filterFollowStatus, createDateRange, updateDateRange, dynamicFilters,
  });

  const handleBatchDelete = () => {
    if (selectedRowKeys.length === 0 && !selectAll) { message.warning('请先勾选要删除的客户'); return; }
    if (selectAll) { message.warning('暂不支持全选删除，请逐条勾选后再操作'); return; }
    Modal.confirm({
      title: '确认批量删除',
      icon: <ExclamationCircleOutlined />,
      content: `确定要删除选中的 ${selectedRowKeys.length} 位客户吗？删除后将无法恢复。`,
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          const res = await request.post('/customers/batch-delete', { ids: selectedRowKeys });
          if (res?.code === 200) {
            message.success(res.message || `已删除 ${res.data?.deleted || selectedRowKeys.length} 位客户`);
            setSelectedRowKeys([]);
            setSelectAll(false);
            fetchList();
          }
        } catch {
          message.error('批量删除失败');
        }
      },
    });
  };

  const {
    handleSearch, handleReset, fetchLogs,
    handleAdd, handleEdit, handleView, handleDelete,
    handleModalOk,
  } = useCustomerPoolHandlers({
    form, editingId, fetchList,
    setPage, setSelectedRowKeys, setSelectAll,
    setKeyword, setFilterFollowStatus,
    setCreateDateRange, setUpdateDateRange, setDynamicFilters,
    setEditingId, setModalVisible, setCurrentRecord, setDetailVisible,
    setLogsLoading, setLogs,
    setEditingStatusId: () => {},
    pendingFilesRef,
  });

  const displayConfig = getDisplayConfigNow();
  const editContextFields = apiExtFields.filter(f => f.section === '状态信息' && f.field_key !== 'follow_status');

  // 详情弹窗展示用，不走表单过滤
  const detailBasicFields = apiExtFields.filter(f => (f.section || '基本信息') === '基本信息');
  const detailHouseFields = apiExtFields.filter(f => f.section === '房屋信息');
  const detailExtendFields = apiExtFields.filter(f => (f.section || '拓展信息') === '拓展信息');

  // 从 optionsMap 提取各筛选选项（状态类字段使用 statusInfoNodes 保证与 StatusInfoPanel 同步）

  const columns = useCustomerPoolColumns({
    fieldConfigs: tableFieldConfigs,
    sortBy, sortDir,
    followStatusColorMap,
    fetchLogs, setShowAllLogs,
    logs, logsLoading, showAllLogs,
    onFollowUpClick: handleFollowUp,
    handleView, handleEdit, handleDelete,
    onManagerHistoryClick: (record) => { setManagerHistoryCustomer(record); setManagerHistoryVisible(true); },
  });

  const allColumns = [...columns, attachmentColumn];
  const visibleColumns = (() => {
    const displayConfig = getDisplayConfigNow();
    const result = applyDisplayOrder(
      isAdmin ? allColumns : allColumns.filter(col => {
        const key = col.dataIndex || col.key;
        if (!key) return true;
        const allowedRoles = fieldPermissions[key];
        if (!allowedRoles || allowedRoles.length === 0) return true;
        return roles.some(r => allowedRoles.includes(r));
      }),
      displayConfig, 'customer_pool', { fixedStart: ['index'], fieldLabels: fieldLabelMap }
    );
    return result;
  })();

  const isSearchable = (k) => isFieldSearchable(k, getDisplayConfigNow);

  return (
    <div>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="客户总数" value={stats.total} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="今日新增" value={stats.todayNew} styles={{ content: { color: '#34c759' } }} prefix={<PlusOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="待跟进" value={stats.pending} styles={{ content: { color: '#ff9500' } }} prefix={<ClockCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="转化率" value={stats.conversionRate || '--'} styles={{ content: { color: '#af52de' } }} prefix={<ArrowUpOutlined />} />
          </Card>
        </Col>
      </Row>

      <CustomerSearchBar
        keyword={keyword} setKeyword={setKeyword}
        handleSearch={handleSearch} handleReset={handleReset}
        followStatusOpts={(statusInfoNodes['follow_status'] || []).map(n => ({ label: n.node_name, value: n.node_name }))}
        filterFollowStatus={filterFollowStatus} setFilterFollowStatus={setFilterFollowStatus}
        filterableFields={filterableFields} dynamicFilters={dynamicFilters} setDynamicFilters={setDynamicFilters}
        createDateRange={createDateRange} setCreateDateRange={setCreateDateRange}
        updateDateRange={updateDateRange} setUpdateDateRange={setUpdateDateRange}
        isSearchable={isSearchable} getFilterOptions={getFilterOptions}
        userOpts={userOpts} filterCreator={filterCreator} setFilterCreator={setFilterCreator}
        optionsMap={optionsMap}
      />

      {/* 操作栏 + 表格 */}
      <Card
        title={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} data-dev="客户池 > 操作栏 > 新增客户按钮">新增客户</Button>
            <Dropdown
              menu={{
                items: [
                  { key: 'import', icon: <ImportOutlined />, label: '导入客户', onClick: () => setImportVisible(true) },
                  { key: 'export', icon: <ExportOutlined />, label: '导出客户', onClick: () => handleExport(visibleColumns) },
                  ...(isAdmin ? [{ key: 'transfer', icon: <TeamOutlined />, label: '转入客户经理', onClick: () => {
                    if (selectedRowKeys.length === 0 && !selectAll) { message.warning('请先勾选客户'); return; }
                    setTransferVisible(true);
                  }}] : []),
                  ...(canDelete ? [{ key: 'batchDelete', icon: <DeleteOutlined />, label: '批量删除', danger: true, onClick: handleBatchDelete }] : []),
                ],
              }}
              data-dev="客户池 > 操作栏 > 批量处理按钮"
            >
              <Button icon={<DownOutlined />}>
                批量处理
              </Button>
            </Dropdown>
          </Space>
        }
        extra={
          <span>共 {total} 条</span>
        }
      >
        <div style={{ marginBottom: 12, padding: '8px 12px', background: '#e8f4fd', borderRadius: 8, color: '#007AFF', fontSize: 13 }}>
          客户池展示未分配客户经理的客户，请及时分配。已分配的客户请在「我的客户」中查看。
        </div>
        <Table
          columns={visibleColumns}
          dataSource={list}
          rowKey="id"
          loading={loading}
          onChange={(_pagination, _filters, sorter, extra) => {
            if (extra?.action === 'sort') {
              const by = sorter.order ? (sorter.columnKey || sorter.field || '') : '';
              const dir = sorter.order === 'ascend' ? 'ASC' : 'DESC';
              sortRef.current = { by, dir };
              setSortBy(by);
              setSortDir(dir);
              setPage(1);
            }
          }}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => { setSelectedRowKeys(keys); setSelectAll(false); },
            onSelectAll: (selected) => { setSelectAll(selected); },
          }}
          scroll={{ x: 1500 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条记录`,
            pageSizeOptions: ['10', '20', '50', '100'],
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      <CustomerFormModal
        editingId={editingId}
        modalVisible={modalVisible}
        form={form}
        handleModalOk={handleModalOk}
        setModalVisible={setModalVisible}
        basicVisibleFields={basicVisibleFields}
        houseVisibleFields={houseVisibleFields}
        extendVisibleFields={extendVisibleFields}
        editContextFields={editContextFields}
        optionsMap={optionsMap}
        categoryConfigs={categoryConfigs}
        statusInfoNodes={statusInfoNodes}
        getDisplayConfigNow={getDisplayConfigNow}
        formDisplayConfig={formDisplayConfig}
        pendingFilesRef={pendingFilesRef}
        pagePrefix="客户池"
      />

      <CustomerDetailModal
        detailVisible={detailVisible}
        currentRecord={currentRecord}
        setDetailVisible={setDetailVisible}
        handleEdit={handleEdit}
        basicExtraFields={detailBasicFields}
        houseExtraFields={detailHouseFields}
        extendExtraFields={detailExtendFields}
        optionsMap={optionsMap}
        categoryConfigs={categoryConfigs}
        statusInfoNodes={statusInfoNodes}
        followStatusColorMap={followStatusColorMap}
        getDisplayConfigNow={getDisplayConfigNow}
      />

      <CustomerImportModal
        importVisible={importVisible}
        setImportVisible={setImportVisible}
        importUploading={importUploading}
        handleDownloadTemplate={handleDownloadTemplate}
        handleImport={handleImport}
      />

      <AttachmentsModal {...attachmentModalProps} />
      <AttachmentPreview {...previewProps} />

      <BatchTransferModal
        visible={transferVisible}
        setVisible={setTransferVisible}
        selectedRowKeys={selectedRowKeys}
        selectAll={selectAll}
        list={list}
        keyword={keyword}
        filterFollowStatus={filterFollowStatus}
        createDateRange={createDateRange}
        updateDateRange={updateDateRange}
        dynamicFilters={dynamicFilters}
        fetchList={fetchList}
      />

      <FollowUpModal
        followUpVisible={followUpVisible}
        setFollowUpVisible={setFollowUpVisible}
        followUpCustomer={followUpCustomer}
        followUpLogs={followUpLogs}
        followUpContent={followUpContent}
        setFollowUpContent={setFollowUpContent}
        followUpStatus={followUpStatus}
        setFollowUpStatus={setFollowUpStatus}
        followUpSubmitting={followUpSubmitting}
        followStatusColorMap={followStatusColorMap}
        statusInfoNodes={statusInfoNodes}
        handleAddFollowUp={handleAddFollowUp}
      />

      <ManagerHistoryModal
        visible={managerHistoryVisible}
        customer={managerHistoryCustomer}
        onClose={() => setManagerHistoryVisible(false)}
      />
    </div>
  );
};

export default CustomerPool;
