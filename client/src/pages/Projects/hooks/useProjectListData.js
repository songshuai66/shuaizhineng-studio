import { useState, useEffect, useCallback, useRef } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useProjectListData({ scope, currentUser, activeTab, filterBusinessLine, filterStatus, filterCurrentStage, searchText }) {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, total_contract: 0, total_cost: 0, total_revenue: 0, total_profit: 0 });
  const [categories, setCategories] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stageOptions, setStageOptions] = useState([]);
  const [nodeMap, setNodeMap] = useState({});
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const sortRef = useRef({ by: '', dir: 'DESC' });
  const pageSizeRef = useRef(20);

  const buildParams = useCallback(() => {
    const params = {};
    if (scope === 'my' && currentUser.id) params.manager_id = currentUser.id;
    if (activeTab !== '全部') params.business_line = activeTab;
    if (filterBusinessLine) params.business_line = filterBusinessLine;
    if (filterStatus) params.status = filterStatus;
    if (filterCurrentStage) params.current_stage = filterCurrentStage;
    if (searchText) params.keyword = searchText;
    if (sortRef.current.by) { params.sort_by = sortRef.current.by; params.sort_dir = sortRef.current.dir; }
    return params;
  }, [scope, currentUser.id, activeTab, filterBusinessLine, filterStatus, filterCurrentStage, searchText]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await request.get('/projects/stats', { params: buildParams() });
      const d = res.data || res || {};
      setStats({ total: d.total || 0, active: (d.active || 0) + (d.overtime || 0), total_contract: d.total_contract || 0, total_cost: d.total_cost || 0, total_revenue: d.total_revenue || 0, total_profit: d.total_profit || 0 });
    } catch (e) { message.error('加载统计数据失败'); }
  }, [buildParams]);

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { ...buildParams(), page, pageSize: pageSizeRef.current };
      const res = await request.get('/projects', { params });
      const list = res.data?.list || res.data || res || [];
      setData(list);
      setPagination(p => ({ ...p, current: page, total: res.data?.total || res.total || 0 }));
      const ids = list.map(p => p.id);
      if (ids.length > 0) {
        const results = await Promise.all(ids.map(id =>
          request.get(`/projects/${id}/nodes`).then(r => ({ id, nodes: r.data?.list || r.data || [] })).catch(() => ({ id, nodes: [] }))
        ));
        const map = {};
        results.forEach(({ id, nodes }) => { map[id] = nodes; });
        setNodeMap(map);
      }
    } catch (e) { message.error(e?.message || '加载失败'); }
    setLoading(false);
  }, [buildParams]);

  const fetchOptions = useCallback(async () => {
    try {
      const [cRes, tRes, cuRes, uRes] = await Promise.all([
        request.get('/project-categories'),
        request.get('/project-categories'),
        request.get('/customers', { params: { pageSize: 200 } }),
        request.get('/users'),
      ]);
      setCategories(Array.isArray(cRes.data) ? cRes.data : (cRes.data?.list || []));
      setTemplates(Array.isArray(tRes.data) ? tRes.data : (tRes.data?.list || []));
      setCustomers(Array.isArray(cuRes.data) ? cuRes.data : (cuRes.data?.list || []));
      setUsers(Array.isArray(uRes.data) ? uRes.data : (uRes.data?.list || []));
    } catch (e) { message.error('加载选项失败'); }
  }, []);

  useEffect(() => { fetchData(1); fetchStats(); }, [fetchData, fetchStats]);

  useEffect(() => {
    const stages = [...new Set(data.map(p => p.current_stage).filter(Boolean))].sort();
    if (stages.length) setStageOptions(prev => prev.length ? prev : stages);
  }, [data]);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  const todoStats = (() => {
    let insp = 0, acc = 0;
    Object.values(nodeMap).forEach(nodes => {
      if (!Array.isArray(nodes)) return;
      nodes.forEach(n => {
        if (n.is_inspection_needed && n.status !== '已完成') insp++;
        if (n.is_acceptance_needed && n.status !== '已完成') acc++;
      });
    });
    return { inspections: insp, acceptances: acc };
  })();

  return { data, stats, categories, templates, customers, setCustomers, users, loading, nodeMap, setNodeMap, stageOptions, pagination, setPagination, sortRef, pageSizeRef, fetchData, fetchStats, fetchOptions, todoStats };
}
