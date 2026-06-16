import { useState, useEffect } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useExpenseData(filterProject, filterCategory, filterApproval, tabKey) {
  const [data, setData] = useState([]);
  const [projects, setProjects] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState([]);
  const [totals, setTotals] = useState({});

  const fetchData = async (extraParams = {}) => {
    setLoading(true);
    try {
      const params = {};
      if (filterProject) params.project_id = filterProject;
      if (filterCategory) params.expense_category = filterCategory;
      if (filterApproval) params.approval_status = filterApproval;
      Object.entries(extraParams).forEach(([k, v]) => v && (params[k] = v));
      const res = await request.get('/project-expenses', { params });
      const d = res.data || {};
      setData(d.list || []);
      setSummary(d.summary || []);
      setTotals(d.totals || {});
    } catch (e) { message.error(e?.message || '加载失败'); }
    setLoading(false);
  };

  const fetchProjects = async () => {
    try {
      const res = await request.get('/projects');
      setProjects((res.data || {}).list || res.data || []);
    } catch (e) { message.error('加载项目列表失败'); }
  };

  const fetchNodes = async (projectId) => {
    if (!projectId) { setNodes([]); return; }
    try {
      const res = await request.get(`/projects/${projectId}/nodes`);
      setNodes((res.data || {}).list || res.data || []);
    } catch (e) { message.error('加载节点列表失败'); }
  };

  useEffect(() => { fetchData(); fetchProjects(); }, []);

  return { data, setData, projects, nodes, setNodes, loading, summary, totals, fetchData, fetchProjects, fetchNodes };
}
