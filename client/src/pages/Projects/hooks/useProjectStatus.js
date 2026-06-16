import { message } from 'antd';
import request from '../../../utils/request';

export function useProjectStatus(projects, fetchData, extraFn) {
  const changeProjectStatus = async (projectId, newStatus) => {
    try {
      const project = projects.find(p => p.id === projectId);
      await request.put(`/projects/${projectId}`, { ...project, status: newStatus });
      message.success(`状态已更新为"${newStatus}"`);
      if (fetchData) fetchData();
      if (extraFn) extraFn();
    } catch (e) { message.error(e?.message || '更新失败'); }
  };
  return { changeProjectStatus };
}
