import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Table, Button, Space, Card, Tabs, Row, Col, Dropdown, message, Form, Typography, Statistic, Segmented, Modal, Input, Select, Tooltip,
} from 'antd';
import {
  PlusOutlined, ExportOutlined, DownOutlined, TeamOutlined, CheckCircleOutlined, ExclamationCircleOutlined, PaperClipOutlined,
} from '@ant-design/icons';
import request from '../../utils/request';
import { getDisplayConfig, applyDisplayOrder, parseExtData, isFieldSearchable } from '../../config/customerFields';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';

import { useCustomerSettings } from '../../hooks/useCustomerSettings';
import { usePermissionContext } from '../../contexts/PermissionContext';
import { formatDetailValue } from './hooks/useFieldHelpers';

import { useCustomerFieldConfig } from './hooks/useCustomerFieldConfig';
import { useMyCustomersHandlers } from './hooks/useMyCustomersHandlers';
import { useAttachmentColumn } from './hooks/useAttachmentColumn';
import { useMyCustomersColumns } from './hooks/useMyCustomersColumns';
import { useFollowUp } from './hooks/useFollowUp';
import { CustomerSearchBar } from './components/CustomerSearchBar';
import { CustomerFormModal } from './components/CustomerFormModal';
import { MyCustomerDetailModal } from './components/MyCustomerDetailModal';
import AttachmentsModal from './components/AttachmentsModal';
import AttachmentPreview from '../../components/AttachmentPreview';
import { FollowUpModal } from './components/FollowUpModal';

const { Text } = Typography;

const MyCustomers = () => {
  const { optionsMap, statusInfoNodes, followStatusColorMap } = useCustomerSettings();

  const { roles, permissions } = usePermissionContext();
  const isAdmin = permissions.includes('*');

  const {
    filterableFields, apiExtFields,
    fieldPermissions, allCustomerFields, fieldLabelMap,
    tableFieldConfigs,
    getFilterOptions,
    basicVisibleFields, houseVisibleFields, extendVisibleFields,
    formDisplayConfig,
  } = useCustomerFieldConfig({ optionsMap, pageKey: 'my_customers', formPageKey: 'add_customer' });

  // 列表状态
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total: 0, following: 0, deal: 0, overdue: 0 });

  // 悬停跟进记录
  const [hoverLogs, setHoverLogs] = useState([]);
  const [hoverLogsLoading, setHoverLogsLoading] = useState(false);
  const [hoverShowAll, setHoverShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // 筛选状态
  const [keyword, setKeyword] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [createDateRange, setCreateDateRange] = useState(null);
  const [updateDateRange, setUpdateDateRange] = useState(null);
  const [filterSalesperson, setFilterSalesperson] = useState(undefined);
  const [userOpts, setUserOpts] = useState([]);
  const [dynamicFilters, setDynamicFilters] = useState({});

  // 选中
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);

  // 排序
  const [sortBy, setSortBy] = useState('');
  const [sortDir, setSortDir] = useState('');
  const sortRef = useRef({ by: '', dir: 'DESC' });

  // 部门视图切换
  const [viewScope, setViewScope] = useState('my'); // 'my' | 'department'
  const userInfo = JSON.parse(localStorage.getItem('user') || '{}');
  const dataScope = userInfo.data_scope || 'self';
  const showDeptSwitch = ['department', 'department_and_sub', 'all'].includes(dataScope);

  // 弹窗
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [form] = Form.useForm();
  const [batchFollowVisible, setBatchFollowVisible] = useState(false);
  const [batchStatusVisible, setBatchStatusVisible] = useState(false);
  const [batchFollowContent, setBatchFollowContent] = useState('');
  const [batchNewStatus, setBatchNewStatus] = useState(undefined);
  const [batchSubmitting, setBatchSubmitting] = useState(false);

  const pendingFilesRef = useRef([]);
  const { attachmentColumn, fetchAttachmentCounts, attachmentModalProps, previewProps } = useAttachmentColumn();


  // 显示配置
  const getDisplayConfigNow = () => getDisplayConfig('my_customers');
  const isSearchable = (k) => isFieldSearchable(k, getDisplayConfigNow);

  // 防止组件卸载后 setState（兼容 React StrictMode 双重挂载）
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // fetchList
  const fetchList = async (overrideTab) => {
    try {
      if (!mountedRef.current) return;
      setLoading(true);
      const tab = overrideTab !== undefined ? overrideTab : activeTab;
      const params = { page, pageSize, mine: 'true' };
      if (keyword) params.keyword = keyword;
      if (viewScope === 'department') params.scope = 'department';
      let followStatus;
      if (tab === 'all' || tab === 'following') {
        followStatus = undefined; // 跟进中 = 排除已成交和已丢单，由houduan或qianduan过滤
      } else {
        followStatus = tab;
      }
      if (followStatus) params.follow_status = followStatus;
      if (filterSalesperson) params.salesperson = filterSalesperson;
      if (createDateRange && createDateRange[0]) {
        params.create_start = createDateRange[0].format('YYYY-MM-DD');
        params.create_end = createDateRange[1].format('YYYY-MM-DD');
      }
      if (updateDateRange && updateDateRange[0]) {
        params.update_start = updateDateRange[0].format('YYYY-MM-DD');
        params.update_end = updateDateRange[1].format('YYYY-MM-DD');
      }
      const extFilters = { ...dynamicFilters };
      if (Object.keys(extFilters).length > 0) {
        params.ext_filters = JSON.stringify(extFilters);
      }
      if (sortRef.current.by) {
        params.sort_by = sortRef.current.by;
        params.sort_dir = sortRef.current.dir;
      } else if (tab === 'following') {
        params.sort_by = 'follow_status';
        params.sort_dir = 'ASC';
      }
      if (tab === 'following') params.exclude_statuses = '已成交,已丢单';
      const res = await request.get('/customers', { params });
      if (!mountedRef.current) return;
      const data = res.data || res;
      const rawList = data.list || data.rows || [];
      const parsedList = rawList.map(record => parseExtData(record));
      setList(parsedList);
      setTotal(data.total || 0);
      fetchAttachmentCounts(parsedList.map(r => r.id));
      const following = parsedList.filter(r => !['已成交', '已丢单'].includes(r.follow_status)).length;
      const deal = parsedList.filter(r => r.follow_status === '已成交').length;
      const overdue = parsedList.filter(r => r.follow_status === '跟进超时').length;
      setStats({ total: data.total ?? 0, following, deal, overdue });
    } catch (err) {
      if (!mountedRef.current) return;
      message.error('获取客户列表失败');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const fetchHoverLogs = async (customerId) => {
    if (!mountedRef.current) return;
    setHoverLogsLoading(true);
    try {
      const res = await request.get(`/customers/${customerId}/logs`);
      if (!mountedRef.current) return;
      const data = res.data || res;
      setHoverLogs(data.data || data || []);
    } catch {
      if (mountedRef.current) setHoverLogs([]);
    } finally {
      if (mountedRef.current) setHoverLogsLoading(false);
    }
  };

  const handleBatchOperation = (action) => {
    if (selectedRowKeys.length === 0) { message.warning('请先勾选客户'); return; }
    if (action === 'batchDelete') {
      Modal.confirm({
        title: '批量删除',
        content: `确定要删除选中的 ${selectedRowKeys.length} 个客户吗？`,
        okType: 'danger',
        onOk: async () => {
          try {
            await request.post('/customers/batch-delete', { ids: selectedRowKeys });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            fetchList();
          } catch (e) {
            message.error('批量删除失败');
          }
        },
      });
    } else if (action === 'batchFollow') {
      setBatchFollowContent('');
      setBatchFollowVisible(true);
    } else if (action === 'batchRelease') {
      Modal.confirm({
        title: '放回客户池',
        content: `确定将选中的 ${selectedRowKeys.length} 个客户放回客户池吗？放回后将取消客户经理分配。`,
        onOk: async () => {
          try {
            await request.post('/customers/batch-release', { ids: selectedRowKeys });
            message.success(`已放回 ${selectedRowKeys.length} 位客户`);
            setSelectedRowKeys([]);
            fetchList();
          } catch (e) {
            message.error('操作失败');
          }
        },
      });
    } else if (action === 'batchStatus') {
      setBatchNewStatus(undefined);
      setBatchStatusVisible(true);
    }
  };

  const handleExport = async (visibleColumns) => {
    if (selectedRowKeys.length === 0) { message.warning('请先勾选要导出的客户'); return; }
    const targetData = list.filter(r => selectedRowKeys.includes(r.id));
    if (targetData.length === 0) { message.warning('没有可导出的数据'); return; }
    const exportRecords = targetData.map(record => {
      const row = {};
      visibleColumns.forEach(col => {
        if (!col.dataIndex && !col.key) return;
        const key = col.dataIndex || col.key;
        const title = typeof col.title === 'string' ? col.title : key;
        let val = record[key];
        if (val === null || val === undefined) val = '';
        else if (col.render && typeof col.title === 'string') {
          const rendered = col.render(val, record, 0);
          if (rendered && typeof rendered === 'object' && rendered.props) {
            val = String(rendered.props.children || rendered.props.title || '');
          } else if (typeof rendered === 'string') {
            val = rendered;
          }
        }
        row[title] = val;
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(exportRecords);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '我的客户');
    XLSX.writeFile(wb, `我的客户_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
    message.success(`已导出 ${exportRecords.length} 条记录`);
    setSelectedRowKeys([]);
  };

  useEffect(() => {
    fetchList();
  }, [page, pageSize, activeTab, sortBy, sortDir]);

  useEffect(() => {
    request.get('/users/all').then(res => {
      const users = res.data || [];
      setUserOpts(users.map(u => ({ label: u.display_name || u.username, value: u.id })));
    }).catch(() => {});
  }, []);

  // 处理器
  const {
    handleSearch, handleReset, handleTabChange,
    handleAdd, handleEdit, handleView,
    handleModalOk,
  } = useMyCustomersHandlers({
    form, editingId, fetchList, allCustomerFields,
    setPage, setSelectedRowKeys,
    setKeyword, setActiveTab, setCreateDateRange, setUpdateDateRange, setDynamicFilters,
    setEditingId, setModalVisible, setDetailVisible, setCurrentRecord,
    pendingFilesRef,
    setEditingStatusId: () => {},
  });

  // 跟进
  const {
    followUpVisible, setFollowUpVisible,
    followUpCustomer, followUpLogs,
    followUpContent, setFollowUpContent,
    followUpStatus, setFollowUpStatus,
    followUpSubmitting,
    handleFollowUp, handleAddFollowUp,
  } = useFollowUp({ fetchList });

  // 列
  const columns = useMyCustomersColumns({
    fieldConfigs: tableFieldConfigs,
    page, pageSize, sortBy, sortDir,
    followStatusColorMap,
    handleView, onFollowUpClick: handleFollowUp,
    activeTab,
    fetchLogs: fetchHoverLogs,
    logs: hoverLogs,
    logsLoading: hoverLogsLoading,
    showAllLogs: hoverShowAll,
    setShowAllLogs: setHoverShowAll,
    dataScope,
  });

  // 状态信息字段在编辑时始终显示
  const displayConfig = getDisplayConfigNow();
  const editContextFields = apiExtFields.filter(f => f.section === '状态信息');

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
      displayConfig, 'my_customers', { fixedStart: ['index'], fieldLabels: fieldLabelMap }
    );
    return result;
  })();


  const tabItems = useMemo(() => [
    { key: 'all', label: '全部' },
    { key: 'following', label: '跟进中' },
    { key: '已成交', label: '已成交' },
    { key: '已丢单', label: '已丢单' },
  ], []);

  const renderDetail = (field, record) => formatDetailValue(field, record[field.field_key], optionsMap);

  return (
    <div>
      {showDeptSwitch && (
        <div style={{ marginBottom: 16 }}>
          <Segmented
            options={[
              { label: '我的客户', value: 'my' },
              { label: '部门客户', value: 'department' },
            ]}
            value={viewScope}
            onChange={(val) => { setViewScope(val); setPage(1); }}
          />
        </div>
      )}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title={viewScope === 'department' ? '部门客户' : '我的客户'} value={stats.total} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="跟进中" value={stats.following} styles={{ content: { color: '#007AFF' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="已成交" value={stats.deal} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="超时未跟进" value={stats.overdue} styles={{ content: { color: '#ff3b30' } }} prefix={<ExclamationCircleOutlined />} />
          </Card>
        </Col>
      </Row>

      <CustomerSearchBar
        pagePrefix="我的客户"
        keyword={keyword} setKeyword={setKeyword}
        handleSearch={handleSearch} handleReset={handleReset}
        filterableFields={filterableFields} dynamicFilters={dynamicFilters} setDynamicFilters={setDynamicFilters}
        createDateRange={createDateRange} setCreateDateRange={setCreateDateRange}
        updateDateRange={updateDateRange} setUpdateDateRange={setUpdateDateRange}
        getFilterOptions={getFilterOptions}
        isSearchable={isSearchable}
        userOpts={userOpts} filterSalesperson={filterSalesperson} setFilterSalesperson={setFilterSalesperson}
        optionsMap={optionsMap}
        gutter={[16, 12]}
      />

      <Card style={{ padding: 0 }} styles={{ body: { padding: '0 16px 16px' } }}>
        <Row justify="space-between" align="middle" style={{ borderBottom: '1px solid #f0f0f0', marginBottom: 0 }}>
          <Col>
            <Tabs activeKey={activeTab} onChange={handleTabChange} items={tabItems} style={{ marginBottom: 0 }} />
          </Col>
          <Col>
            <Space style={{ marginBottom: 16 }}>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd} data-dev="我的客户 > 操作栏 > 新增按钮">新增</Button>
              <Button icon={<ExportOutlined />} onClick={() => handleExport(visibleColumns)} data-dev="我的客户 > 操作栏 > 导出按钮">导出</Button>
              <Dropdown menu={{ items: [
                  { key: 'batchFollow', label: '批量跟进', onClick: () => handleBatchOperation('batchFollow') },
                  { key: 'batchStatus', label: '批量改状态', onClick: () => handleBatchOperation('batchStatus') },
                  { key: 'batchRelease', label: '放回客户池', onClick: () => handleBatchOperation('batchRelease') },
                  { key: 'batchDelete', label: '批量删除', onClick: () => handleBatchOperation('batchDelete') },
                ] }}>
                <Button icon={<DownOutlined />} data-dev="我的客户 > 操作栏 > 批量操作按钮">批量操作</Button>
              </Dropdown>
            </Space>
          </Col>
        </Row>

        <Table
          columns={visibleColumns}
          dataSource={list}
          rowKey="id"
          loading={loading}
          rowClassName={(record) => record.follow_status === '跟进超时' ? 'row-overdue' : ''}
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
          scroll={{ x: 1300 }}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          pagination={{
            current: page,
            pageSize,
            total,
            showTotal: (t) => `共 ${t} 条记录`,
            showSizeChanger: true,
            showQuickJumper: true,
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
        basicVisibleFields={editingId
          ? basicVisibleFields.filter(f => { const cfg = displayConfig[f.field_key]; return cfg ? cfg.display !== false : true; })
          : basicVisibleFields}
        houseVisibleFields={editingId
          ? houseVisibleFields.filter(f => { const cfg = displayConfig[f.field_key]; return cfg ? cfg.display !== false : true; })
          : houseVisibleFields}
        extendVisibleFields={editingId
          ? extendVisibleFields.filter(f => { const cfg = displayConfig[f.field_key]; return cfg ? cfg.display !== false : true; })
          : extendVisibleFields}
        editContextFields={editContextFields}
        statusInfoNodes={statusInfoNodes}
        optionsMap={optionsMap}
        formDisplayConfig={editingId ? displayConfig : formDisplayConfig}
        pendingFilesRef={pendingFilesRef}
        pagePrefix="我的客户"
      />

      <MyCustomerDetailModal
        detailVisible={detailVisible}
        currentRecord={currentRecord}
        setDetailVisible={setDetailVisible}
        handleEdit={handleEdit}
        basicVisibleFields={basicVisibleFields}
        houseVisibleFields={houseVisibleFields}
        extendVisibleFields={extendVisibleFields}
        followStatusColorMap={followStatusColorMap}
        renderDetailValue={renderDetail}
        apiExtFields={apiExtFields}
        displayConfig={displayConfig}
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

      <Modal
        title="批量跟进"
        open={batchFollowVisible}
        onOk={async () => {
          if (!batchFollowContent.trim()) { message.warning('请填写跟进内容'); return; }
          setBatchSubmitting(true);
          try {
            const promises = selectedRowKeys.map(id =>
              request.post(`/customers/${id}/logs`, {
                new_status: '跟进中',
                remark: batchFollowContent,
              })
            );
            await Promise.all(promises);
            message.success(`已跟进 ${selectedRowKeys.length} 位客户`);
            setSelectedRowKeys([]);
            setBatchFollowVisible(false);
            setBatchSubmitting(false);
            fetchList();
          } catch (e) {
            setBatchSubmitting(false);
            message.error('批量跟进失败');
          }
        }}
        onCancel={() => setBatchFollowVisible(false)}
        confirmLoading={batchSubmitting}
        okText="提交跟进"
        cancelText="取消"
        destroyOnHidden
      >
        <div style={{ marginBottom: 12 }}>
          将为您选中的 <strong>{selectedRowKeys.length}</strong> 位客户添加跟进记录
        </div>
        <Input.TextArea
          rows={4}
          value={batchFollowContent}
          onChange={e => setBatchFollowContent(e.target.value)}
          placeholder="请输入跟进内容..."
        />
      </Modal>

      <Modal
        title="批量修改跟进状态"
        open={batchStatusVisible}
        onOk={async () => {
          if (!batchNewStatus) { message.warning('请选择跟进状态'); return; }
          setBatchSubmitting(true);
          try {
            await request.post('/customers/batch-update', {
              ids: selectedRowKeys,
              updates: { follow_status: batchNewStatus },
            });
            message.success(`已更新 ${selectedRowKeys.length} 位客户状态`);
            setSelectedRowKeys([]);
            setBatchStatusVisible(false);
            setBatchSubmitting(false);
            fetchList();
          } catch (e) {
            setBatchSubmitting(false);
            message.error('批量状态更新失败');
          }
        }}
        onCancel={() => setBatchStatusVisible(false)}
        confirmLoading={batchSubmitting}
        okText="确认修改"
        cancelText="取消"
        destroyOnHidden
      >
        <div style={{ marginBottom: 12 }}>
          将 <strong>{selectedRowKeys.length}</strong> 位客户的状态修改为：
        </div>
        <Select
          placeholder="请选择跟进状态"
          value={batchNewStatus}
          onChange={setBatchNewStatus}
          style={{ width: '100%' }}
          options={(statusInfoNodes['follow_status'] || []).map(n => ({ label: n.node_name, value: n.node_name }))}
        />
      </Modal>
      <AttachmentsModal {...attachmentModalProps} />
      <AttachmentPreview {...previewProps} />
    </div>
  );
};

export default MyCustomers;

