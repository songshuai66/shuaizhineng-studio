import { message } from 'antd';
import dayjs from 'dayjs';
import request from '../../../utils/request';

export function useScheduleHandlers({
  selectedProject, activeNode, nodes, progressForm, form,
  setProgressModalOpen, setExpenseModalOpen, setInspectionModalOpen, setAcceptanceModalOpen,
  inspectionPhotos, setInspectionPhotos, acceptancePhotos, setAcceptancePhotos,
  loadProjectData,
}) {
  const updateProgress = async () => {
    try {
      const values = await progressForm.validateFields();
      const payload = { ...activeNode, ...values };
      if (values.start_on) payload.start_on = values.start_on.format('YYYY-MM-DD');
      if (values.end_on) payload.end_on = values.end_on.format('YYYY-MM-DD');
      await request.put(`/project-nodes/${activeNode.id}`, payload);
      message.success('进度已更新'); setProgressModalOpen(false); loadProjectData(selectedProject);
    } catch (e) { if (!e.errorFields) message.error(e?.message || '更新失败'); }
  };

  const addExpense = async () => {
    try {
      const values = await form.validateFields();
      values.project_id = selectedProject;
      values.node_id = activeNode?.id || null;
      values.amount = Number(values.unit_price) * Number(values.quantity);
      if (values.expense_on) values.expense_on = values.expense_on.format('YYYY-MM-DD');
      await request.post('/project-expenses', values);
      message.success('支出已添加'); setExpenseModalOpen(false); form.resetFields(); loadProjectData(selectedProject);
    } catch (e) { if (!e.errorFields) message.error(e?.message || '添加失败'); }
  };

  const addInspection = async () => {
    try {
      const values = await form.validateFields();
      if (values.checklist?.length) values.issues = `[通过] ${values.checklist.join('；')}`;
      values.project_id = selectedProject;
      values.node_id = activeNode?.id || null;
      if (values.inspection_date) values.inspection_date = values.inspection_date.format('YYYY-MM-DD');
      const res = await request.post('/project-inspections', values);
      const inspectionId = res.data?.id;
      if (inspectionId && inspectionPhotos.length > 0) {
        const fd = new FormData();
        inspectionPhotos.forEach(f => fd.append('photos', f));
        await request.post(`/project-inspections/${inspectionId}/photos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      message.success('巡检记录已添加'); setInspectionModalOpen(false); setInspectionPhotos([]); form.resetFields(); loadProjectData(selectedProject);
    } catch (e) { if (!e.errorFields) message.error(e?.message || '添加失败'); }
  };

  const addAcceptance = async () => {
    try {
      const values = await form.validateFields();
      if (values.checklist?.length) values.opinion = `[通过项] ${values.checklist.join('；')}`;
      values.project_id = selectedProject;
      values.node_id = activeNode?.id || null;
      if (values.acceptance_date) values.acceptance_date = values.acceptance_date.format('YYYY-MM-DD');
      const res = await request.post('/project-acceptances', values);
      const acceptanceId = res.data?.id;
      if (acceptanceId && acceptancePhotos.length > 0) {
        const fd = new FormData();
        acceptancePhotos.forEach(f => fd.append('photos', f));
        await request.post(`/project-acceptances/${acceptanceId}/photos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      if (values.status === '通过' && activeNode) {
        await request.put(`/project-nodes/${activeNode.id}`, { ...activeNode, status: '已完成' });
        const nextNode = nodes.filter(n => n.sort_order > activeNode.sort_order).sort((a, b) => a.sort_order - b.sort_order)[0];
        if (nextNode) {
          await request.put(`/project-nodes/${nextNode.id}`, { ...nextNode, status: '进行中', start_on: dayjs().format('YYYY-MM-DD') });
          message.success(`验收通过！已自动推进至下一阶段「${nextNode.name}」`);
        } else {
          message.success('验收通过！所有节点已完成');
        }
      } else {
        message.success('验收记录已添加');
      }
      setAcceptanceModalOpen(false); setAcceptancePhotos([]); form.resetFields(); loadProjectData(selectedProject);
    } catch (e) { if (!e.errorFields) message.error(e?.message || '添加失败'); }
  };

  const startNode = async () => {
    try {
      await request.put(`/project-nodes/${activeNode.id}`, { ...activeNode, status: '进行中', start_on: dayjs().format('YYYY-MM-DD') });
      message.success('节点已开始施工'); loadProjectData(selectedProject);
    } catch (e) { message.error(e?.message || '更新失败'); }
  };

  const pauseNode = async () => {
    try {
      await request.put(`/project-nodes/${activeNode.id}`, { ...activeNode, status: '暂停中' });
      message.success('已暂停'); loadProjectData(selectedProject);
    } catch (e) { message.error(e?.message || '更新失败'); }
  };

  const resumeNode = async () => {
    try {
      await request.put(`/project-nodes/${activeNode.id}`, { ...activeNode, status: '进行中' });
      message.success('已恢复'); loadProjectData(selectedProject);
    } catch (e) { message.error(e?.message || '更新失败'); }
  };

  return { updateProgress, addExpense, addInspection, addAcceptance, startNode, pauseNode, resumeNode };
}
