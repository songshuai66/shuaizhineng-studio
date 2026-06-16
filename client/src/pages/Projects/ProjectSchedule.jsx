import React, { useState } from 'react';
import { Select, Card, Tag, Button, Space, Form, Row, Col, Typography, Statistic } from 'antd';
import { EditOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useBusinessLines } from '../../hooks/useBusinessLine';
import { useScheduleData } from './hooks/useScheduleData';
import { useScheduleHandlers } from './hooks/useScheduleHandlers';
import ScheduleSteps from './ScheduleSteps';
import ExpensePanel from './ExpensePanel';
import ChecklistPanel from './components/ChecklistPanel';
import ScheduleProjectInfoCard from './components/ScheduleProjectInfoCard';
import ScheduleModals from './components/ScheduleModals';
import CreateServiceTicketModal from './components/CreateServiceTicketModal';
import CustomerRequirements from './components/CustomerRequirements';
import NodeFileUpload from './components/NodeFileUpload';

const { Text } = Typography;
const statusColors = { '未开始': 'default', '进行中': 'processing', '暂停中': 'warning', '已超时': 'error', '已完成': 'success' };

export default function ProjectSchedule() {
  const { configMap } = useBusinessLines();
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [acceptanceModalOpen, setAcceptanceModalOpen] = useState(false);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [inspectionPhotos, setInspectionPhotos] = useState([]);
  const [acceptancePhotos, setAcceptancePhotos] = useState([]);
  const [form] = Form.useForm();
  const [progressForm] = Form.useForm();

  const {
    projects, selectedProject, projectInfo, customer, users,
    nodes, activeNodeId, setActiveNodeId, activeNode,
    currentIndex, activeIndex, nodeExpenses, nodeInspections, nodeAcceptances,
    inspectionChecklist, totalActualCost, realCurrentNode,
    loadProjectData, handleSelectProject, nodeDs,
  } = useScheduleData();

  const {
    updateProgress, addExpense, addInspection, addAcceptance,
    startNode, pauseNode, resumeNode,
  } = useScheduleHandlers({
    selectedProject, activeNode, nodes, progressForm, form,
    setProgressModalOpen, setExpenseModalOpen, setInspectionModalOpen, setAcceptanceModalOpen,
    inspectionPhotos, setInspectionPhotos, acceptancePhotos, setAcceptancePhotos,
    loadProjectData,
  });

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          { label: '可选项目', val: projects.length, color: '#1677ff' },
          { label: '当前节点', val: realCurrentNode?.name || '-', color: '#fa8c16' },
          { label: '总成本', val: `¥${totalActualCost.toLocaleString()}`, color: '#ff4d4f' },
          { label: '施工节点', val: nodes.length, color: '#52c41a' },
        ].map((item, i) => (
          <Col xs={12} sm={6} key={item.label}>
            <Card size="small" style={{ borderTop: `3px solid ${item.color}` }}>
              <Statistic
                title={item.label}
                value={item.val}
                styles={{ content: { color: item.color, fontWeight: 700, fontSize: typeof item.val === 'number' ? 20 : 15 } }}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Card size="small" style={{ marginBottom: 16 }} data-dev="施工进度 > 项目选择器 | schedule:project-select">
        <Space>
          <span style={{ fontWeight: 600, color: '#555' }}>选择项目</span>
          <Select value={selectedProject} onChange={handleSelectProject} style={{ width: 340 }}
            options={projects.map(p => ({ label: `${p.name} (${p.status})`, value: p.id }))} placeholder="搜索并选择项目..." showSearch optionFilterProp="label" />
        </Space>
      </Card>

      {selectedProject && projectInfo && (
        <>
          <ScheduleProjectInfoCard
            projectInfo={projectInfo} customer={customer} users={users}
            realCurrentNode={realCurrentNode} totalActualCost={totalActualCost}
            configMap={configMap}
          />

          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col span={12}>
              <CustomerRequirements projectId={selectedProject} />
            </Col>
            <Col span={12}>
              {activeNode && <NodeFileUpload projectId={selectedProject} nodeId={activeNode.id} />}
            </Col>
          </Row>

          {projectInfo?.status === '已验收' && (
            <Card size="small" style={{ marginBottom: 16 }} data-dev="施工进度 > 创建售后工单 | create_service_ticket">
              <Button
                type="primary"
                danger
                icon={<ToolOutlined />}
                onClick={() => setTicketModalOpen(true)}
              >
                创建售后工单
              </Button>
            </Card>
          )}

          <ScheduleSteps
            nodes={nodes}
            activeNode={activeNode}
            activeIndex={activeIndex}
            currentIndex={currentIndex}
            onNodeClick={setActiveNodeId}
          />

          {activeNode && (
            <Card
              size="small"
              data-dev={`施工进度 > 节点详情 | schedule:node:${activeNode.name}`}
              style={{ marginBottom: 16 }}
              styles={{ body: { padding: '20px' } }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 8 }}>
                <Space size={8}>
                  <span style={{ fontSize: 18, fontWeight: 700 }}>{activeNode.name}</span>
                  <Tag color={statusColors[nodeDs(activeNode)]}>{nodeDs(activeNode)}</Tag>
                  {activeNode.is_inspection_needed ? <Tag color="orange">需巡检</Tag> : null}
                  {activeNode.is_acceptance_needed ? <Tag color="green">需验收</Tag> : null}
                </Space>
                <Space size={8} wrap>
                  {activeNode.status === '未开始' && (
                    <Button type="primary" size="small" data-dev="施工进度 > 节点 > 开始施工 | schedule:btn-start" onClick={startNode}>开始施工</Button>
                  )}
                  {activeNode.status === '进行中' && (
                    <Button size="small" data-dev="施工进度 > 节点 > 暂停施工 | schedule:btn-pause" onClick={pauseNode}>暂停施工</Button>
                  )}
                  {activeNode.status === '暂停中' && (
                    <Button type="primary" size="small" data-dev="施工进度 > 节点 > 恢复施工 | schedule:btn-resume" onClick={resumeNode}>恢复施工</Button>
                  )}
                  <Button size="small" icon={<EditOutlined />} data-dev="施工进度 > 节点 > 修改进度 | schedule:btn-progress" onClick={() => {
                    progressForm.setFieldsValue({
                      status: activeNode.status,
                      actual_labor_cost: activeNode.actual_labor_cost || 0,
                      actual_material_cost: activeNode.actual_material_cost || 0,
                      start_on: activeNode.start_on ? dayjs(activeNode.start_on) : null,
                      end_on: activeNode.end_on ? dayjs(activeNode.end_on) : null,
                    });
                    setProgressModalOpen(true);
                  }}>修改进度</Button>
                </Space>
              </div>

              <div style={{ display: 'flex', gap: 32, padding: '12px 18px', background: '#f9fafb', borderRadius: 8, border: '1px solid #f0f0f0', marginBottom: 20, flexWrap: 'wrap' }}>
                <div><Text type="secondary" style={{ fontSize: 12 }}>预计工期</Text> <Text strong style={{ fontSize: 14, marginLeft: 4 }}>{activeNode.estimated_days || 0} 天</Text></div>
                <div><Text type="secondary" style={{ fontSize: 12 }}>开始日期</Text> <Text strong style={{ fontSize: 14, marginLeft: 4 }}>{activeNode.start_on || '-'}</Text></div>
                <div><Text type="secondary" style={{ fontSize: 12 }}>预计完工日期</Text> <Text strong style={{ fontSize: 14, marginLeft: 4 }}>{activeNode.end_on || (activeNode.start_on && activeNode.estimated_days ? dayjs(activeNode.start_on).add(activeNode.estimated_days, 'day').format('YYYY-MM-DD') : '-')}</Text></div>
              </div>

              <Row gutter={16}>
                <Col span={8}>
                  <ExpensePanel nodeExpenses={nodeExpenses} onAdd={() => { form.resetFields(); form.setFieldsValue({ expense_category: '人工费' }); setExpenseModalOpen(true); }} />
                </Col>
                <Col span={8}>
                  <ChecklistPanel type="inspection" records={nodeInspections} onAdd={() => { setInspectionPhotos([]); form.resetFields(); form.setFieldsValue({ result: '合格', inspection_date: dayjs() }); setInspectionModalOpen(true); }} />
                </Col>
                <Col span={8}>
                  <ChecklistPanel type="acceptance" records={nodeAcceptances} onAdd={() => { setAcceptancePhotos([]); form.resetFields(); form.setFieldsValue({ status: '通过', acceptance_date: dayjs() }); setAcceptanceModalOpen(true); }} />
                </Col>
              </Row>
            </Card>
          )}

          <CreateServiceTicketModal
            open={ticketModalOpen}
            onClose={() => setTicketModalOpen(false)}
            projectId={selectedProject}
            customerId={customer?.id}
            projectName={projectInfo?.name}
            customerName={customer?.name}
          />

          <ScheduleModals
            activeNode={activeNode}
            progressModalOpen={progressModalOpen} setProgressModalOpen={setProgressModalOpen} progressForm={progressForm}
            expenseModalOpen={expenseModalOpen} setExpenseModalOpen={setExpenseModalOpen}
            inspectionModalOpen={inspectionModalOpen} setInspectionModalOpen={setInspectionModalOpen}
            inspectionPhotos={inspectionPhotos} setInspectionPhotos={setInspectionPhotos}
            acceptanceModalOpen={acceptanceModalOpen} setAcceptanceModalOpen={setAcceptanceModalOpen}
            acceptancePhotos={acceptancePhotos} setAcceptancePhotos={setAcceptancePhotos}
            form={form} inspectionChecklist={inspectionChecklist}
            updateProgress={updateProgress} addExpense={addExpense}
            addInspection={addInspection} addAcceptance={addAcceptance}
          />
        </>
      )}
    </div>
  );
}
