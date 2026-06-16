import { message } from 'antd';
import request from '../../../utils/request';
import dayjs from 'dayjs';
import { parseExtData, DEFAULT_BUSINESS_CATEGORY } from '../../../config/customerFields';

export function useMyCustomersHandlers({
  form, editingId, fetchList, allCustomerFields,
  setPage, setSelectedRowKeys,
  setKeyword, setActiveTab, setCreateDateRange, setUpdateDateRange, setDynamicFilters,
  setEditingId, setModalVisible, setDetailVisible, setCurrentRecord,
  pendingFilesRef,
  setEditingStatusId,
}) {
  const handleSearch = () => {
    setPage(1);
    setSelectedRowKeys([]);
    fetchList();
  };

  const handleReset = () => {
    setKeyword('');
    setActiveTab('all');
    setCreateDateRange(null);
    setUpdateDateRange(null);
    setDynamicFilters({});
    setPage(1);
    setSelectedRowKeys([]);
    setTimeout(fetchList, 100);
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
    setPage(1);
    setSelectedRowKeys([]);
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
    const dateFields = allCustomerFields.filter((f) => f.type === 'date');
    const values = parseExtData(record);
    delete values.ext_data;
    dateFields.forEach((f) => {
      if (values[f.field_key]) values[f.field_key] = dayjs(values[f.field_key]);
    });
    form.setFieldsValue(values);
    if (pendingFilesRef) pendingFilesRef.current = [];
    setModalVisible(true);
  };

  const handleView = (record) => {
    const enriched = parseExtData(record);
    setCurrentRecord(enriched);
    setDetailVisible(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const files = pendingFilesRef?.current || [];
      const { customer_demand, ...restValues } = values;

      let customerId = editingId;
      if (editingId) {
        await request.put(`/customers/${editingId}`, restValues);
      } else {
        const res = await request.post('/customers', restValues);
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
    handleSearch, handleReset, handleTabChange,
    handleAdd, handleEdit, handleView,
    handleModalOk,
    handleQuickStatusChange,
  };
}
