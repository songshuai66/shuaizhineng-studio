import { message } from 'antd';
import request from '../../../utils/request';

export const useMyPlansHandlers = ({ fetchList, setPage, editingId, setEditingId, setModalVisible, setDetailVisible, setCurrentRecord, form }) => {
  const handleSearch = () => {
    setPage(1);
    fetchList(1);
  };

  const handleReset = () => {
    setPage(1);
    setTimeout(() => fetchList(1), 100);
  };

  const handleAdd = () => {
    setEditingId(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleView = (record) => {
    setCurrentRecord(record);
    setDetailVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/designs/${id}`);
      message.success('删除成功');
      fetchList();
    } catch (err) {
      message.error('删除失败');
    }
  };

  const handleCopy = async (record) => {
    try {
      await request.post('/designs', {
        ...record,
        id: undefined,
        title: `${record.title || '(未命名)'} (副本)`,
        created_at: undefined,
        updated_at: undefined,
      });
      message.success('复制成功');
      fetchList();
    } catch (err) {
      message.error('复制失败');
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await request.put(`/designs/${editingId}`, values);
        message.success('更新成功');
      } else {
        await request.post('/designs', values);
        message.success('新增成功');
      }
      setModalVisible(false);
      fetchList();
    } catch (err) {
      if (err.errorFields) return;
      message.error('操作失败');
    }
  };

  return {
    handleSearch,
    handleReset,
    handleAdd,
    handleEdit,
    handleView,
    handleDelete,
    handleCopy,
    handleModalOk,
  };
};
