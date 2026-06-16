import { message } from 'antd';
import request from '../../../utils/request';
import dayjs from 'dayjs';

export function useProjectListHandlers({
  setSearchText, setFilterBusinessLine, setFilterStatus, setFilterCurrentStage,
  setActiveTab, setSortBy, setSortDir, sortRef, pageSizeRef,
  fetchData, fetchStats,
  form, editItem, setModalOpen, setEditItem,
  setDetailItem, setDetailNodes, setDetailExpenses, setDetailInspections, setDetailAcceptances,
  setExpenseModalOpen, setExpenseProject, expenseForm, expenseProject,
  setInspectionModalOpen, setInspectionProject, setInspectionPhotos, inspectionPhotos, inspectionForm, inspectionProject,
  sortBy, sortDir,
}) {
  const handleSearch = () => { fetchData(1); fetchStats(); };
  const handleReset = () => {
    setSearchText(''); setFilterBusinessLine(''); setFilterStatus(''); setFilterCurrentStage('');
    setActiveTab('全部');
    sortRef.current = { by: '', dir: 'DESC' };
    setSortBy(''); setSortDir('');
    pageSizeRef.current = 20;
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (values.start_on) values.start_on = values.start_on.format('YYYY-MM-DD');
      if (values.expected_end_on) values.expected_end_on = values.expected_end_on.format('YYYY-MM-DD');
      if (editItem) { await request.put(`/projects/${editItem.id}`, values); }
      else { await request.post('/projects', values); }
      message.success('保存成功');
      setModalOpen(false); form.resetFields(); setEditItem(null);
      fetchData(); fetchStats();
    } catch (e) { if (!e.errorFields) message.error(e?.message || '操作失败'); }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/projects/${id}`);
      message.success('删除成功');
      fetchData(); fetchStats();
    } catch (e) { message.error(e?.message || '删除失败'); }
  };

  const openDetail = async (record) => {
    setDetailItem(record);
    try {
      const [nRes, eRes, iRes, aRes] = await Promise.all([
        request.get(`/projects/${record.id}/nodes`),
        request.get('/project-expenses', { params: { project_id: record.id } }),
        request.get('/project-inspections', { params: { project_id: record.id } }),
        request.get('/project-acceptances', { params: { project_id: record.id } }),
      ]);
      setDetailNodes(nRes.data || nRes || []);
      setDetailExpenses(eRes.data?.list || eRes.data || []);
      setDetailInspections(iRes.data?.list || iRes.data || []);
      setDetailAcceptances(aRes.data?.list || aRes.data || []);
    } catch (e) { message.error('加载详情失败'); }
  };

  const openExpense = (project) => {
    setExpenseProject(project);
    expenseForm.resetFields();
    expenseForm.setFieldsValue({ expense_category: '人工费' });
    setExpenseModalOpen(true);
  };
  const submitExpense = async () => {
    try {
      const values = await expenseForm.validateFields();
      values.project_id = expenseProject.id;
      values.amount = Number(values.unit_price || 0) * Number(values.quantity || 1);
      if (values.expense_on) values.expense_on = values.expense_on.format('YYYY-MM-DD');
      await request.post('/project-expenses', values);
      message.success('支出已添加');
      setExpenseModalOpen(false);
      fetchData(); fetchStats();
    } catch (e) { if (!e.errorFields) message.error(e?.message || '添加失败'); }
  };
  const openInspection = (project) => {
    setInspectionProject(project); setInspectionPhotos([]);
    inspectionForm.resetFields(); inspectionForm.setFieldsValue({ result: '合格' });
    setInspectionModalOpen(true);
  };
  const submitInspection = async () => {
    try {
      const values = await inspectionForm.validateFields();
      values.project_id = inspectionProject.id;
      if (values.inspection_date) values.inspection_date = values.inspection_date.format('YYYY-MM-DD');
      const res = await request.post('/project-inspections', values);
      const inspectionId = res.data?.id;
      if (inspectionId && inspectionPhotos.length > 0) {
        const fd = new FormData();
        inspectionPhotos.forEach(f => fd.append('photos', f));
        await request.post(`/project-inspections/${inspectionId}/photos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      message.success('巡检记录已添加');
      setInspectionModalOpen(false); setInspectionPhotos([]);
      fetchData();
    } catch (e) { if (!e.errorFields) message.error(e?.message || '添加失败'); }
  };

  const openEdit = async (r) => {
    setEditItem(r);
    let c = null;
    if (r.customer_id) {
      try { const res = await request.get(`/customers/${r.customer_id}`); c = res.data; } catch (e) { message.error('获取客户信息失败'); }
    }
    form.setFieldsValue({
      ...r,
      start_on: r.start_on ? dayjs(r.start_on) : null,
      expected_end_on: r.expected_end_on ? dayjs(r.expected_end_on) : null,
      _cust_name: c?.name || '', _cust_phone: c?.phone || '',
      _cust_community: c?.community || '', _cust_house: c?.house_number || '',
      _cust_style: c?.decoration_style || '', _cust_area: c?.house_area || '',
      address: r.address || c?.address || '',
    });
    setModalOpen(true);
  };

  const getSortOrder = (key) => {
    if (sortBy !== key) return null;
    return sortDir === 'ASC' ? 'ascend' : 'descend';
  };

  return { handleSearch, handleReset, handleSubmit, handleDelete, openDetail, openExpense, submitExpense, openInspection, submitInspection, openEdit, getSortOrder };
}
