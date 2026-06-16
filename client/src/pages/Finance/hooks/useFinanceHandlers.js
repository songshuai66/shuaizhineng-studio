import { message } from 'antd';
import request from '../../../utils/request';

export default function useFinanceHandlers(apiPath, fetchData) {
  const handleCreate = async (values) => {
    try {
      await request.post(apiPath, values);
      message.success('创建成功');
      fetchData();
      return true;
    } catch (e) {
      message.error(e?.message || '创建失败');
      return false;
    }
  };

  const handleUpdate = async (id, values) => {
    try {
      await request.put(`${apiPath}/${id}`, values);
      message.success('更新成功');
      fetchData();
      return true;
    } catch (e) {
      message.error(e?.message || '更新失败');
      return false;
    }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`${apiPath}/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (e) {
      message.error(e?.message || '删除失败');
    }
  };

  return { handleCreate, handleUpdate, handleDelete };
}
