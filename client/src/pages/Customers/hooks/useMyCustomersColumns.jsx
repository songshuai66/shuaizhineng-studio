import { buildCustomerColumns } from './buildCustomerColumns';

/**
 * 我的客户表格列 — 由 customer_field_configs 配置驱动。
 * 列标题/顺序/显隐以「设置 > 字段显示 > 我的客户」的配置为准。
 */
export function useMyCustomersColumns({
  fieldConfigs,
  page, pageSize, sortBy, sortDir,
  followStatusColorMap,
  handleView, onFollowUpClick,
  activeTab,
  fetchLogs, logs, logsLoading, showAllLogs, setShowAllLogs,
  dataScope = 'self',
}) {
  return buildCustomerColumns({
    fieldConfigs,
    context: {
      sortBy, sortDir,
      followStatusColorMap,
      fetchLogs, setShowAllLogs,
      logs, logsLoading, showAllLogs,
      onFollowUpClick,
      handleView,
      activeTab,
      dataScope,
    },
    page: 'mine',
    pageNum: page,
    pageSize,
  });
}
