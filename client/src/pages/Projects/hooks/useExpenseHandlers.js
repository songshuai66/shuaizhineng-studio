import { message } from 'antd';
import dayjs from 'dayjs';
import request from '../../../utils/request';

export function useExpenseHandlers({ form, fetchData, setModalOpen, setOcrResult, setOcrLoading, setEditMode, setEditId, setDetailOpen, setDetailData, fetchNodes }) {
  const handleOCR = async (file) => {
    setOcrLoading(true);
    setOcrResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await request.post('/project-expenses/ocr', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.code === 200) {
        setOcrResult(res.data);
        form.setFieldsValue({
          expense_category: res.data.expense_category,
          expense_name: res.data.expense_name,
          amount: res.data.amount,
          invoice_number: res.data.invoice_number,
          invoice_type: res.data.invoice_type,
          supplier_name: res.data.supplier_name,
          tax_amount: res.data.tax_amount,
          expense_on: res.data.expense_on ? dayjs(res.data.expense_on) : undefined,
        });
        message.success(`OCR识别成功！置信度 ${(res.data.confidence * 100).toFixed(0)}%`);
      } else {
        message.error(res.message || 'OCR识别失败');
      }
    } catch (e) {
      message.error(e?.message || 'OCR识别请求失败');
    }
    setOcrLoading(false);
    return false;
  };

  const handleSubmit = async (editMode, editId, ocrResult) => {
    try {
      const values = await form.validateFields();
      values.amount = Number(values.unit_price || 0) * Number(values.quantity || 1);
      if (values.amount === 0 && ocrResult?.amount) values.amount = ocrResult.amount;
      if (values.expense_on) values.expense_on = values.expense_on.format('YYYY-MM-DD');
      if (ocrResult) {
        values.ocr_status = '已识别';
        values.ocr_confidence = ocrResult.confidence;
        values.ocr_text = ocrResult.raw_text;
        values.invoice_number = values.invoice_number || ocrResult.invoice_number;
        values.invoice_type = values.invoice_type || ocrResult.invoice_type;
        values.supplier_name = values.supplier_name || ocrResult.supplier_name;
        values.tax_amount = values.tax_amount || ocrResult.tax_amount;
        values.total_cost = (values.amount || 0) + (values.tax_amount || 0);
      }

      if (editMode) {
        await request.put(`/project-expenses/${editId}`, values);
      } else {
        await request.post('/project-expenses', values);
      }
      message.success(editMode ? '更新成功' : '支出已添加');
      setModalOpen(false);
      form.resetFields();
      setOcrResult(null);
      setEditMode(false);
      setEditId(null);
      fetchData();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleApprove = async (id, action, rejectReason) => {
    try {
      await request.post(`/project-expenses/${id}/approve`, { action, reject_reason: rejectReason });
      message.success(action === 'approve' ? '审批通过' : '已驳回');
      fetchData();
    } catch (e) { message.error(e?.message || '操作失败'); }
  };

  const handleWithdraw = async (id) => {
    try {
      await request.post(`/project-expenses/${id}/withdraw`);
      message.success('已撤回'); fetchData();
    } catch (e) { message.error(e?.message || '撤回失败'); }
  };

  const fetchDetail = async (id) => {
    try {
      const res = await request.get(`/project-expenses/${id}`);
      setDetailData(res.data);
      setDetailOpen(true);
    } catch (e) { message.error(e?.message || '加载详情失败'); }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/project-expenses/${id}`);
      message.success('删除成功'); fetchData();
    } catch (e) { message.error(e?.message || '删除失败'); }
  };

  const openEdit = (record) => {
    setEditMode(true);
    setEditId(record.id);
    setOcrResult(null);
    form.setFieldsValue({
      ...record,
      project_id: record.project_id,
      expense_on: record.expense_on ? dayjs(record.expense_on) : undefined,
    });
    fetchNodes(record.project_id);
    setModalOpen(true);
  };

  return { handleOCR, handleSubmit, handleApprove, handleWithdraw, fetchDetail, handleDelete, openEdit };
}
