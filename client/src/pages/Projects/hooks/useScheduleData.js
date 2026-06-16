import { useState, useEffect } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useScheduleData() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectInfo, setProjectInfo] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [users, setUsers] = useState([]);
  const [inspectionTemplates, setInspectionTemplates] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [acceptances, setAcceptances] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState(null);

  const fetchProjects = async () => {
    try {
      const res = await request.get('/projects');
      const list = (Array.isArray(res.data) ? res.data : (res.data?.list || res || [])).filter(p => p.status === '进行中' || p.status === '待启动');
      setProjects(list);
      if (list.length > 0 && !selectedProject) {
        setSelectedProject(list[0].id);
        loadProjectData(list[0].id);
      }
    } catch (e) { message.error('加载项目列表失败'); }
  };

  const loadProjectData = async (projectId) => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [pRes, nRes, eRes, iRes, aRes] = await Promise.all([
        request.get(`/projects/${projectId}`),
        request.get(`/projects/${projectId}/nodes`),
        request.get('/project-expenses', { params: { project_id: projectId } }),
        request.get('/project-inspections', { params: { project_id: projectId } }),
        request.get('/project-acceptances', { params: { project_id: projectId } }),
      ]);
      const proj = pRes.data || null;
      setProjectInfo(proj);
      if (proj?.customer_id) {
        try {
          const cRes = await request.get(`/customers/${proj.customer_id}`);
          setCustomer(cRes.data || null);
        } catch { setCustomer(null); }
      }
      try {
        const uRes = await request.get('/users');
        setUsers(uRes.data?.list || uRes.data || []);
      } catch { setUsers([]); }
      try {
        const tRes = await request.get('/inspection-templates');
        setInspectionTemplates((Array.isArray(tRes.data) ? tRes.data : (tRes.data?.list || [])).filter(t => t.status !== 0));
      } catch { setInspectionTemplates([]); }
      const nodeList = (nRes.data?.list || nRes.data || []).sort((a, b) => a.sort_order - b.sort_order);
      setNodes(nodeList);
      setExpenses(eRes.data?.list || eRes.data || []);
      setInspections(iRes.data?.list || iRes.data || []);
      setAcceptances(aRes.data?.list || aRes.data || []);
    } catch (e) { message.error('加载项目数据失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchProjects(); }, []);

  const nodeDs = (n) => n.display_status || n.status;
  const realCurrentNode = nodes.find(n => n.status === '进行中' || n.status === '暂停中') || nodes.find(n => n.status === '未开始') || null;
  const activeNode = nodes.find(n => n.id === activeNodeId) || realCurrentNode;
  const currentIndex = nodes.findIndex(n => n.status === '进行中' || n.status === '暂停中');
  const activeIndex = nodes.findIndex(n => n.id === activeNode?.id);
  const nodeExpenses = expenses.filter(e => e.node_id === activeNode?.id);
  const nodeInspections = inspections.filter(e => e.node_id === activeNode?.id);
  const nodeAcceptances = acceptances.filter(e => e.node_id === activeNode?.id);

  const inspectionChecklist = (() => {
    if (inspectionTemplates.length === 0) return [];
    const match = inspectionTemplates.find(t => t.stage === activeNode?.name || t.category === activeNode?.name) || inspectionTemplates[0];
    if (!match?.items) return [];
    if (Array.isArray(match.items)) return match.items;
    try { const parsed = JSON.parse(match.items); return Array.isArray(parsed) ? parsed : []; } catch { return match.items.split('\n').filter(Boolean); }
  })();

  const totalActualCost = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const handleSelectProject = (v) => {
    setSelectedProject(v);
    setActiveNodeId(null);
    loadProjectData(v);
  };

  return {
    projects, selectedProject, projectInfo, customer, users,
    nodes, expenses, inspections, acceptances, loading,
    activeNodeId, setActiveNodeId, activeNode, currentIndex, activeIndex,
    nodeExpenses, nodeInspections, nodeAcceptances,
    inspectionChecklist, totalActualCost, realCurrentNode,
    fetchProjects, loadProjectData, handleSelectProject, nodeDs,
  };
}
