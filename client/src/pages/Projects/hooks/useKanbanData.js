import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useKanbanData(filterBusinessLine) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);
  const [stageOrderMap, setStageOrderMap] = useState({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: 1, pageSize: 200 };
      if (filterBusinessLine) params.business_line = filterBusinessLine;
      const res = await request.get('/projects', { params });
      const list = res.data?.list || res.data || res || [];
      setProjects(list);
    } catch (e) { message.error(e?.message || '加载项目失败'); }
    setLoading(false);
  }, [filterBusinessLine]);

  const fetchOptions = useCallback(async () => {
    try {
      const [cuRes, uRes] = await Promise.all([
        request.get('/customers'),
        request.get('/users'),
      ]);
      setCustomers(cuRes.data?.list || cuRes.data || []);
      setUsers(uRes.data || uRes || []);
    } catch (e) { message.error('加载选项数据失败'); }
  }, []);

  useEffect(() => { fetchData(); fetchOptions(); }, [fetchData, fetchOptions]);

  useEffect(() => {
    (async () => {
      try {
        const res = await request.get('/project-categories');
        const tpls = Array.isArray(res.data) ? res.data : (res.data?.list || []);
        const activeTpls = tpls.filter(t => t.status === 1);
        const results = await Promise.all(
          activeTpls.map(t => request.get('/category-nodes', { params: { category_id: t.id } }).catch(() => ({})))
        );
        const orderMap = {};
        results.forEach(res => {
          const nodes = res.data?.list || res.data || [];
          nodes.forEach(n => { if (!(n.name in orderMap) || n.sort_order < orderMap[n.name]) orderMap[n.name] = n.sort_order; });
        });
        setStageOrderMap(orderMap);
      } catch (e) { message.error('加载阶段排序失败'); }
    })();
  }, []);

  const effStatus = (p) => p.display_status || p.status;

  const activeProjects = projects.filter(p => p.status === '进行中' && effStatus(p) !== '暂停中');
  const pendingStartProjects = projects.filter(p => p.status === '待启动');
  const pendingPauseProjects = projects.filter(p => effStatus(p) === '暂停中' || p.status === '已暂停');
  const archivedProjects = projects.filter(p => ['已完工', '已验收', '已结算'].includes(p.status));

  const allStages = Object.keys(stageOrderMap).sort((a, b) => stageOrderMap[a] - stageOrderMap[b]);

  const stats = { total: projects.length, active: activeProjects.length, pendingStart: pendingStartProjects.length, pendingPause: pendingPauseProjects.length, archived: archivedProjects.length, byStatus: {}, byBusinessLine: {} };
  projects.forEach(p => {
    stats.byStatus[p.status] = (stats.byStatus[p.status] || 0) + 1;
    stats.byBusinessLine[p.business_line || '未分类'] = (stats.byBusinessLine[p.business_line || '未分类'] || 0) + 1;
  });

  return { projects, setProjects, loading, customers, users, stageOrderMap, fetchData, activeProjects, pendingStartProjects, pendingPauseProjects, archivedProjects, allStages, stats, effStatus };
}
