import React, { useState } from 'react';
import { Card, Tag, Button, Space, Select, Spin, Badge, Row, Col, Statistic, message } from 'antd';
import { ProjectOutlined, ReloadOutlined, ClockCircleOutlined, CheckCircleOutlined, ThunderboltOutlined, RightOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import { useBusinessLines } from '../../hooks/useBusinessLine';
import { useKanbanData } from './hooks/useKanbanData';
import { useProjectStatus } from './hooks/useProjectStatus';
import KanbanCard from './components/KanbanCard';
import KanbanDetailModal from './components/KanbanDetailModal';
import StageColumn from './components/StageColumn';
import CreateServiceTicketModal from './components/CreateServiceTicketModal';

export default function ProjectKanban() {
  const { configMap } = useBusinessLines();
  const [filterBusinessLine, setFilterBusinessLine] = useState('');
  const [archiveExpanded, setArchiveExpanded] = useState(false);
  const [focusFilter, setFocusFilter] = useState(null);
  const [detailModal, setDetailModal] = useState(false);
  const [detailProject, setDetailProject] = useState(null);
  const [detailNodes, setDetailNodes] = useState([]);
  const [detailInspections, setDetailInspections] = useState([]);
  const [detailAcceptances, setDetailAcceptances] = useState([]);
  const [ticketTarget, setTicketTarget] = useState(null);

  const { projects, loading, customers, users, stageOrderMap, fetchData, activeProjects, pendingStartProjects, pendingPauseProjects, archivedProjects, allStages, stats } = useKanbanData(filterBusinessLine);
  const { changeProjectStatus } = useProjectStatus(projects, fetchData);

  const openDetail = async (project) => {
    setDetailProject(project);
    try {
      const [nRes, iRes, aRes] = await Promise.all([
        request.get(`/projects/${project.id}/nodes`),
        request.get('/project-inspections', { params: { project_id: project.id } }),
        request.get('/project-acceptances', { params: { project_id: project.id } }),
      ]);
      setDetailNodes((nRes.data?.list || nRes.data || []).sort((a, b) => a.sort_order - b.sort_order));
      setDetailInspections(iRes.data?.list || iRes.data || []);
      setDetailAcceptances(aRes.data?.list || aRes.data || []);
    } catch { message.error('加载详情失败'); setDetailNodes([]); setDetailInspections([]); setDetailAcceptances([]); }
    setDetailModal(true);
  };

  const renderCard = (project, compact = false) => (
    <KanbanCard key={project.id} project={project} compact={compact} configMap={configMap}
      customers={customers} users={users} stageOrderMap={stageOrderMap}
      openDetail={openDetail} changeProjectStatus={changeProjectStatus} onOpenTicket={setTicketTarget} />
  );

  return (
    <div>
      <Card size="small" style={{ marginBottom: 12 }} data-dev="项目看板 > 顶部操作栏 | kanban:toolbar">
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <ProjectOutlined style={{ fontSize: 18, color: '#007AFF' }} />
            <span style={{ fontWeight: 600, fontSize: 15 }}>项目看板</span>
            <Tag color="blue" style={{ cursor: 'pointer' }} onClick={() => setFocusFilter(null)}>{stats.total} 个项目</Tag>
            <Tag color="processing" style={{ cursor: 'pointer', opacity: focusFilter === 'active' ? 1 : focusFilter ? 0.4 : 1 }} onClick={() => setFocusFilter(focusFilter === 'active' ? null : 'active')}>进行中 {stats.active}</Tag>
            {stats.pendingStart > 0 && <Tag color="default" style={{ cursor: 'pointer', opacity: focusFilter === 'start' ? 1 : focusFilter ? 0.4 : 1 }} onClick={() => setFocusFilter(focusFilter === 'start' ? null : 'start')}>待启动 {stats.pendingStart}</Tag>}
            {stats.pendingPause > 0 && <Tag color="warning" style={{ cursor: 'pointer', opacity: focusFilter === 'pause' ? 1 : focusFilter ? 0.4 : 1 }} onClick={() => setFocusFilter(focusFilter === 'pause' ? null : 'pause')}>暂停中 {stats.pendingPause}</Tag>}
            <Tag color="success" style={{ cursor: 'pointer', opacity: focusFilter === 'archived' ? 1 : focusFilter ? 0.4 : 1 }} onClick={() => setFocusFilter(focusFilter === 'archived' ? null : 'archived')}>已归档 {stats.archived}</Tag>
            {Object.entries(stats.byBusinessLine).filter(([,c]) => c > 0).map(([bl, count]) => {
              const cfg = configMap[bl] || { color: '#999' };
              return <Tag key={bl} color={cfg.color}>{bl} {count}</Tag>;
            })}
          </Space>
          <Space>
            <Select
              value={filterBusinessLine}
              onChange={(val) => setFilterBusinessLine(val)}
              placeholder="业务线筛选"
              allowClear
              style={{ width: 140 }}
              data-dev="项目看板 > 筛选 > 业务线 | kanban:filter-business-line"
              options={[
                { value: '', label: '全部业务线' },
                ...Object.keys(configMap).map(bl => ({ value: bl, label: bl })),
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchData} data-dev="项目看板 > 刷新按钮 | kanban:btn-refresh">刷新</Button>
          </Space>
        </Space>
      </Card>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          { label: '项目总数', val: stats.total, color: '#1677ff', icon: <ProjectOutlined /> },
          { label: '进行中', val: stats.active, color: '#fa8c16', icon: <ThunderboltOutlined /> },
          { label: '待启动', val: stats.pendingStart, color: '#999', icon: <ClockCircleOutlined /> },
          { label: '已归档', val: stats.archived, color: '#52c41a', icon: <CheckCircleOutlined /> },
        ].map((item) => (
          <Col xs={12} sm={6} key={item.label}>
            <Card size="small" style={{ borderTop: `3px solid ${item.color}` }}>
              <Statistic
                title={item.label}
                value={item.val}
                prefix={item.icon}
                styles={{ content: { color: item.color, fontWeight: 700, fontSize: 20 } }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Spin spinning={loading}>
        {(!focusFilter || focusFilter === 'active') && (
          <div style={{
            background: '#fff', borderRadius: 12, padding: '12px 16px 16px',
            border: '1px solid #e8f4fd', marginBottom: 16,
          }} data-dev="项目看板 > 核心区 > 进行中阶段看板 | kanban:core-active">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Space size={8}>
                <div style={{ width: 4, height: 20, borderRadius: 2, background: '#007AFF' }} />
                <span style={{ fontWeight: 700, fontSize: 16, color: '#007AFF' }}>进行中</span>
                <Badge count={activeProjects.length} style={{ backgroundColor: '#007AFF' }} />
              </Space>
            </div>
            {activeProjects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 48, color: '#999' }}>
                <ProjectOutlined style={{ fontSize: 48, marginBottom: 12, display: 'block' }} />
                暂无进行中的项目
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
                {allStages.map(stage => {
                  const stageProjects = activeProjects
                    .filter(p => p.current_stage === stage)
                    .sort((a, b) => (a.expected_end_on || '').localeCompare(b.expected_end_on || ''));
                  return <StageColumn key={stage} stageName={stage} projects={stageProjects} renderCard={renderCard} />;
                })}
              </div>
            )}
          </div>
        )}

        {(!focusFilter || focusFilter === 'start') && (
          <div style={{
            background: '#fff', borderRadius: 12, padding: '12px 16px 16px',
            border: '1px solid #f0f0f0', marginBottom: 16,
          }} data-dev="项目看板 > 关注区 > 待启动 | kanban:secondary-start">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: pendingStartProjects.length > 0 ? 10 : 0 }}>
              <Space size={8}>
                <div style={{ width: 4, height: 20, borderRadius: 2, background: '#d9d9d9' }} />
                <span style={{ fontWeight: 700, fontSize: 15, color: '#666' }}>待启动</span>
                <Badge count={pendingStartProjects.length} style={{ backgroundColor: '#bfbfbf' }} />
              </Space>
            </div>
            {pendingStartProjects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, color: '#d9d9d9', fontSize: 12 }}>暂无待启动项目</div>
            ) : (
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                {pendingStartProjects.map(p => renderCard(p, true))}
              </div>
            )}
          </div>
        )}

        {(!focusFilter || focusFilter === 'pause') && (
          <div style={{
            background: '#fff', borderRadius: 12, padding: '12px 16px 16px',
            border: '1px solid #fff7e6', marginBottom: 16,
          }} data-dev="项目看板 > 关注区 > 暂停中 | kanban:secondary-pause">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: pendingPauseProjects.length > 0 ? 10 : 0 }}>
              <Space size={8}>
                <div style={{ width: 4, height: 20, borderRadius: 2, background: '#fa8c16' }} />
                <span style={{ fontWeight: 700, fontSize: 15, color: '#d87a0d' }}>暂停中</span>
                <Badge count={pendingPauseProjects.length} style={{ backgroundColor: '#fa8c16' }} />
              </Space>
            </div>
            {pendingPauseProjects.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 16, color: '#d9d9d9', fontSize: 12 }}>暂无暂停中项目</div>
            ) : (
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                {pendingPauseProjects.map(p => renderCard(p, true))}
              </div>
            )}
          </div>
        )}

        {(!focusFilter || focusFilter === 'archived') && (
          <div style={{
            background: '#fff', borderRadius: 12, padding: '12px 16px',
            border: '1px solid #f0f0f0',
          }} data-dev="项目看板 > 归档区 > 已完成项目 | kanban:tertiary-archive">
            <div
              onClick={() => setArchiveExpanded(!archiveExpanded)}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer', userSelect: 'none', padding: '4px 0',
              }}
            >
              <Space size={8}>
                <div style={{ width: 4, height: 20, borderRadius: 2, background: '#d9d9d9' }} />
                <span style={{ fontWeight: 700, fontSize: 16, color: '#8c8c8c' }}>已归档</span>
                <Badge count={archivedProjects.length} style={{ backgroundColor: '#bfbfbf' }} />
              </Space>
              <Space size={12}>
                <span style={{ fontSize: 11, color: '#bfbfbf' }}>
                  {['已完工', '已验收', '已结算'].map(s => `${s}${stats.byStatus[s] || 0}`).join(' · ')}
                </span>
                <span style={{ color: '#bfbfbf', transition: 'transform 0.2s', transform: archiveExpanded ? 'rotate(90deg)' : 'rotate(0)' }}>
                  <RightOutlined />
                </span>
              </Space>
            </div>
            {archiveExpanded && (
              <div style={{ marginTop: 12, display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
                {archivedProjects.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 24, color: '#ccc', fontSize: 13 }}>暂无已归档项目</div>
                ) : (
                  archivedProjects.map(p => renderCard(p, true))
                )}
              </div>
            )}
          </div>
        )}
      </Spin>

      <KanbanDetailModal
        detailModal={detailModal} setDetailModal={setDetailModal}
        detailProject={detailProject} setDetailProject={setDetailProject}
        detailNodes={detailNodes} setDetailNodes={setDetailNodes}
        detailInspections={detailInspections} detailAcceptances={detailAcceptances}
        customers={customers} users={users} configMap={configMap}
        changeProjectStatus={changeProjectStatus}
      />
      <CreateServiceTicketModal
        open={!!ticketTarget}
        onClose={() => setTicketTarget(null)}
        projectId={ticketTarget?.id}
        customerId={ticketTarget?.customer_id}
        projectName={ticketTarget?.name}
        customerName={ticketTarget ? (customers.find(c => c.id === ticketTarget.customer_id)?.name || '-') : '-'}
      />
    </div>
  );
}
