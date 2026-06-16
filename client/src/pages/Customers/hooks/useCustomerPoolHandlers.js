import { message } from 'antd';
import request from '../../../utils/request';
import dayjs from 'dayjs';
import { parseExtData, DEFAULT_BUSINESS_CATEGORY } from '../../../config/customerFields';

export function chunkFields(fields, size = 3) {
  const result = [];
  for (let i = 0; i < fields.length; i += size) {
    result.push(fields.slice(i, i + size));
  }
  return result;
}

export function useCustomerPoolHandlers({
  form, editingId, fetchList,
  setPage, setSelectedRowKeys, setSelectAll,
  setKeyword, setFilterFollowStatus,
  setCreateDateRange, setUpdateDateRange, setDynamicFilters,
  setEditingId, setModalVisible, setCurrentRecord, setDetailVisible,
  setLogsLoading, setLogs,
  setEditingStatusId,
  pendingFilesRef,
}) {
  const handleSearch = () => {
    setPage(1);
    setSelectedRowKeys([]);
    setSelectAll(false);
    fetchList();
  };

  const handleReset = () => {
    setKeyword('');
    setFilterFollowStatus([]);
    setCreateDateRange(null);
    setUpdateDateRange(null);
    setDynamicFilters({});
    setPage(1);
    setSelectedRowKeys([]);
    setSelectAll(false);
    setTimeout(() => fetchList(), 100);
  };

  const fetchLogs = async (customerId) => {
    setLogsLoading(true);
    try {
      const res = await request.get(`/customers/${customerId}/logs`);
      const data = res.data || res;
      setLogs(data.data || data || []);
    } catch (err) {
      message.error('获取跟进记录失败');
    } finally {
      setLogsLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ follow_status: '未跟进', business_category: DEFAULT_BUSINESS_CATEGORY });
    if (pendingFilesRef) pendingFilesRef.current = [];
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    form.resetFields();
    const formValues = parseExtData(record);
    delete formValues.ext_data;
    formValues.create_date = record.created_at ? dayjs(record.created_at) : null;
    form.setFieldsValue(formValues);
    if (pendingFilesRef) pendingFilesRef.current = [];
    setModalVisible(true);
  };

  const handleView = (record) => {
    const enriched = parseExtData(record);
    setCurrentRecord(enriched);
    setDetailVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/customers/${id}`);
      message.success('删除成功');
      fetchList();
    } catch (err) {
      message.error('删除失败');
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const files = pendingFilesRef?.current || [];

      let customerId = editingId;
      if (editingId) {
        await request.put(`/customers/${editingId}`, values);
      } else {
        const res = await request.post('/customers', values);
        customerId = res.data?.id;
        if (!customerId) { message.error('创建客户失败'); return; }
      }

      if (files.length > 0 && customerId) {
        for (const item of files) {
          const fd = new FormData();
          fd.append('file', item.file?.originFileObj || item.file || item);
          fd.append('remark', item.remark || '');
          await request.post(`/customers/${customerId}/attachments`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      message.success(editingId ? '更新成功' : '新增成功');
      setModalVisible(false);
      fetchList();
    } catch (err) {
      if (err.errorFields) return;
      message.error('操作失败');
    }
  };

  const handleQuickStatusChange = async (recordId, newStatus) => {
    try {
      await request.put(`/customers/${recordId}`, { follow_status: newStatus });
      setEditingStatusId(null);
      message.success('跟进状态已更新');
      fetchList();
    } catch (err) {
      setEditingStatusId(null);
      message.error(err?.message || '状态更新失败');
    }
  };

  return {
    handleSearch, handleReset, fetchLogs,
    handleAdd, handleEdit, handleView, handleDelete,
    handleModalOk, handleQuickStatusChange,
  };
}
