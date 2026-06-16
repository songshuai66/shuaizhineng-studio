import { buildCustomerColumns } from './buildCustomerColumns';

/**
 * 客户池表格列 — 由 customer_field_configs 配置驱动。
 * 列标题/顺序/显隐以「设置 > 字段显示 > 客户池」的配置为准。
 */
export function useCustomerPoolColumns({
  fieldConfigs,
  sortBy, sortDir,
  followStatusColorMap,
  fetchLogs, setShowAllLogs,
  logs, logsLoading, showAllLogs,
  onFollowUpClick,
  handleView, handleEdit, handleDelete,
  onManagerHistoryClick,
}) {
  return buildCustomerColumns({
    fieldConfigs,
    context: {
      sortBy, sortDir,
      followStatusColorMap,
      fetchLogs, setShowAllLogs,
      logs, logsLoading, showAllLogs,
      onFollowUpClick,
      handleView, handleEdit, handleDelete,
      onManagerHistoryClick,
    },
    page: 'pool',
  });
}
