import { message } from 'antd';
import request from '../../../utils/request';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

export function useCustomerPoolExport({
  list, selectedRowKeys, selectAll, setSelectedRowKeys, setSelectAll, setLoading,
  keyword, filterFollowStatus, createDateRange, updateDateRange, dynamicFilters,
}) {
  const handleExport = async (visibleColumns) => {
    let targetData;

    if (selectAll) {
      setLoading(true);
      try {
        const params = { page: 1, limit: 99999 };
        if (keyword) params.keyword = keyword;
        if (filterFollowStatus.length > 0) params.follow_status = filterFollowStatus.join(',');
        if (createDateRange && createDateRange[0]) {
          params.create_start = createDateRange[0].format('YYYY-MM-DD');
          params.create_end = createDateRange[1].format('YYYY-MM-DD');
        }
        if (updateDateRange && updateDateRange[0]) {
          params.update_start = updateDateRange[0].format('YYYY-MM-DD');
          params.update_end = updateDateRange[1].format('YYYY-MM-DD');
        }
        if (Object.keys(dynamicFilters).length > 0) params.ext_filters = JSON.stringify(dynamicFilters);
        const res = await request.get('/customers', { params });
        const data = res.data || res;
        const rawList = data.list || data.rows || [];
        targetData = rawList.map(record => {
          if (record.ext_data) {
            try { return { ...record, ...JSON.parse(record.ext_data) }; } catch { return record; }
          }
          return record;
        });
      } catch { message.error('获取全部数据失败'); setLoading(false); return; }
      setLoading(false);
    } else if (selectedRowKeys.length > 0) {
      targetData = list.filter(r => selectedRowKeys.includes(r.id));
    } else {
      message.warning('请先勾选要导出的行，或点击表头全选框导出全部数据');
      return;
    }

    if (!targetData || targetData.length === 0) { message.warning('没有可导出的数据'); return; }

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
    XLSX.utils.book_append_sheet(wb, ws, '客户池');
    XLSX.writeFile(wb, `客户池_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`);
    message.success(`已导出 ${exportRecords.length} 条记录`);
    setSelectedRowKeys([]);
    setSelectAll(false);
  };

  return { handleExport };
}
