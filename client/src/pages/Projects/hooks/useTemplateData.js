import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useTemplateData() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/project-categories', { params: { all: 1 } });
      const list = Array.isArray(res.data) ? res.data : (res.data?.list || []);
      setData(list.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)));
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (values, editItem, copyFromId) => {
    if (editItem) {
      await request.put(`/project-categories/${editItem.id}`, values);
    } else if (copyFromId) {
      const src = await request.get(`/project-categories/${copyFromId}`);
      const srcNodes = src.data?.nodes || [];
      await request.post('/project-categories', {
        ...values,
        nodes: srcNodes.map(n => ({
          name: n.name, sort_order: n.sort_order, estimated_days: n.estimated_days,
          is_inspection_needed: n.is_inspection_needed, is_acceptance_needed: n.is_acceptance_needed,
          is_signature_needed: n.is_signature_needed, estimated_labor_cost: n.estimated_labor_cost,
          estimated_material_cost: n.estimated_material_cost,
          triggers_project_start: n.triggers_project_start,
          triggers_project_finish: n.triggers_project_finish,
          triggers_project_acceptance: n.triggers_project_acceptance,
        })),
      });
    } else {
      await request.post('/project-categories', { ...values });
    }
  };

  const handleDelete = async (id, nodesMap, setNodesMap, expandedRowKeys, setExpandedRowKeys) => {
    try {
      await request.delete(`/project-categories/${id}`);
      message.success('删除成功');
      setNodesMap(prev => { const m = { ...prev }; delete m[id]; return m; });
      setExpandedRowKeys(prev => prev.filter(k => k !== id));
      fetchData();
    } catch { message.error('删除失败'); }
  };

  const handleStatusToggle = async (record, checked) => {
    try {
      await request.put(`/project-categories/${record.id}`, { ...record, status: checked ? 1 : 0 });
      setData(prev => prev.map(item => item.id === record.id ? { ...item, status: checked ? 1 : 0 } : item));
    } catch { message.error('状态更新失败'); }
  };

  const handleSortEnd = async (oldIndex, newIndex) => {
    const reordered = [...data];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    setData(reordered);
    const updates = reordered.map((item, i) =>
      request.put(`/project-categories/${item.id}`, { ...item, sort_order: i + 1 })
    );
    await Promise.all(updates).catch(() => { message.error('排序保存失败'); fetchData(); });
  };

  return { data, setData, loading, fetchData, handleSubmit, handleDelete, handleStatusToggle, handleSortEnd };
}
