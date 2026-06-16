import { useState } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

const triggerFields = ['triggers_project_start', 'triggers_project_finish', 'triggers_project_acceptance'];

export function useTemplateNodes() {
  const [nodesMap, setNodesMap] = useState({});
  const [nodesLoading, setNodesLoading] = useState({});

  const loadNodes = async (templateId, force = false) => {
    if (!force && nodesMap[templateId]) return;
    setNodesLoading(prev => ({ ...prev, [templateId]: true }));
    try {
      const res = await request.get('/category-nodes', { params: { category_id: templateId } });
      const list = (Array.isArray(res.data) ? res.data : (res.data?.list || [])).sort((a, b) => a.sort_order - b.sort_order);
      setNodesMap(prev => ({ ...prev, [templateId]: list }));
    } catch { setNodesMap(prev => ({ ...prev, [templateId]: [] })); }
    setNodesLoading(prev => ({ ...prev, [templateId]: false }));
  };

  const handleNodeCellSave = async (nodeId, field, value) => {
    const tplId = Object.keys(nodesMap).find(k => nodesMap[k].some(n => n.id === nodeId));
    if (!tplId) return;
    setNodesMap(prev => ({
      ...prev,
      [tplId]: prev[tplId].map(n => n.id === nodeId ? { ...n, [field]: value } : n),
    }));
    try {
      await request.put(`/category-nodes/${nodeId}`, { [field]: value });
    } catch {
      message.error('保存失败');
      loadNodes(Number(tplId), true);
    }
  };

  const handleNodeSwitch = async (nodeId, field, checked) => {
    const tplId = Object.keys(nodesMap).find(k => nodesMap[k].some(n => n.id === nodeId));
    if (!tplId) return;
    const nodes = nodesMap[tplId] || [];
    const thisNode = nodes.find(n => n.id === nodeId);
    if (!thisNode) return;

    if (checked) {
      const oldSameColumn = triggerFields.includes(field) ? nodes.find(n => n.id !== nodeId && n[field] === 1) : null;
      const updatedNodes = nodes.map(n => {
        if (n.id === nodeId) { return { ...n, [field]: 1 }; }
        if (oldSameColumn && n.id === oldSameColumn.id) { return { ...n, [field]: 0 }; }
        return n;
      });

      const startNode = updatedNodes.find(n => n.triggers_project_start);
      const finishNode = updatedNodes.find(n => n.triggers_project_finish);
      const acceptNode = updatedNodes.find(n => n.triggers_project_acceptance);

      const startIdx = startNode ? nodes.findIndex(n => n.id === startNode.id) : -1;
      const finishIdx = finishNode ? nodes.findIndex(n => n.id === finishNode.id) : -1;

      let valid = true;
      if (field === 'triggers_project_finish' && startIdx >= 0 && startIdx > nodes.findIndex(n => n.id === nodeId)) {
        message.warning('结束项目必须在启动项目节点或之后'); valid = false;
      }
      if (field === 'triggers_project_acceptance') {
        if (startIdx >= 0 && startIdx > nodes.findIndex(n => n.id === nodeId)) {
          message.warning('验收项目必须在启动项目节点或之后'); valid = false;
        } else if (finishIdx >= 0 && finishIdx > nodes.findIndex(n => n.id === nodeId)) {
          message.warning('验收项目必须在结束项目节点或之后'); valid = false;
        }
      }
      if (!valid) return;

      setNodesMap(prev => ({ ...prev, [tplId]: updatedNodes }));
      const updates = {};
      triggerFields.forEach(f => { updates[f] = updatedNodes.find(n => n.id === nodeId)[f]; });
      if (!triggerFields.includes(field)) updates[field] = 1;
      try {
        await request.put(`/category-nodes/${nodeId}`, updates);
        if (oldSameColumn) await request.put(`/category-nodes/${oldSameColumn.id}`, { [field]: 0 });
      } catch { message.error('保存失败'); loadNodes(Number(tplId), true); }
    } else {
      setNodesMap(prev => ({
        ...prev,
        [tplId]: prev[tplId].map(n => n.id === nodeId ? { ...n, [field]: 0 } : n),
      }));
      try {
        await request.put(`/category-nodes/${nodeId}`, { [field]: 0 });
      } catch { message.error('保存失败'); loadNodes(Number(tplId), true); }
    }
  };

  const handleNodeDelete = async (nodeId, tplId, fetchData) => {
    try {
      await request.delete(`/category-nodes/${nodeId}`);
      setNodesMap(prev => ({ ...prev, [tplId]: prev[tplId].filter(n => n.id !== nodeId) }));
      if (fetchData) fetchData();
      message.success('节点已删除');
    } catch { message.error('删除失败'); }
  };

  const handleAddNode = async (addNodeId, addNodeForm, setAddNodeTplId, fetchData) => {
    try {
      const values = await addNodeForm.validateFields();
      const existingNodes = nodesMap[addNodeId] || [];
      for (const f of triggerFields) {
        if (values[f] && existingNodes.some(n => n[f] === 1)) {
          const labels = { triggers_project_start: '启动项目', triggers_project_finish: '结束项目', triggers_project_acceptance: '验收项目' };
          message.warning(`"${labels[f]}"已设置在其他节点，请先取消再设置`);
          return;
        }
      }
      if (values.triggers_project_finish && !existingNodes.some(n => n.triggers_project_start)) {
        message.warning('请先在之前的节点设置"启动项目"'); return;
      }
      if (values.triggers_project_acceptance && !existingNodes.some(n => n.triggers_project_finish)) {
        message.warning('请先在之前的节点设置"结束项目"'); return;
      }
      values.category_id = addNodeId;
      await request.post('/category-nodes', values);
      message.success('节点已添加');
      addNodeForm.resetFields();
      setAddNodeTplId(null);
      loadNodes(addNodeId, true);
      if (fetchData) fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '添加失败');
    }
  };

  return { nodesMap, setNodesMap, nodesLoading, loadNodes, handleNodeCellSave, handleNodeSwitch, handleNodeDelete, handleAddNode };
}
