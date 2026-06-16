import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Tag, Button, Space, Tooltip, Progress, Modal, Spin } from 'antd';
import { ProjectOutlined } from '@ant-design/icons';
import { statusConfig, allStatuses } from '../config/statusConfig';
import request from '../../../utils/request';

export default function KanbanDetailModal({ detailModal, setDetailModal, detailProject, setDetailProject, detailNodes, setDetailNodes, detailInspections, detailAcceptances, customers, users, configMap, changeProjectStatus }) {
  const [relations, setRelations] = useState(null);

  useEffect(() => {
    if (detailProject?.id) {
      request.get(`/projects/${detailProject.id}/relations`).then(res => {
        if (res?.code === 200) setRelations(res.data);
      }).catch(() => {});
    } else {
      setRelations(null);
    }
  }, [detailProject?.id]);

  return (
    <Modal
      title={
        <Space>
          <ProjectOutlined />
          <span>{detailProject?.name || '项目详情'}</span>
          <Tag color={statusConfig[detailProject?.status]?.color}>{detailProject?.status}</Tag>
          {detailProject?.business_line && (
            <Tag color={configMap[detailProject.business_line]?.color}>
              <span style={{ fontSize: 10, marginRight: 4 }}>●</span>{detailProject.business_line}
            </Tag>
          )}
        </Space>
      }
      open={detailModal}
      onCancel={() => { setDetailModal(false); setDetailProject(null); setDetailNodes([]); }}
      width={800}
      footer={[
        <Button key="close" onClick={() => setDetailModal(false)}>关闭</Button>,
      ]}
      destroyOnHidden
      data-dev="项目看板 > 弹窗 > 项目详情 | kanban:modal-detail"
    >
      {detailProject && (
        <div>
          <Card size="small" title="基本信息" style={{ marginBottom: 12 }} data-dev="项目看板 > 详情 > 基本信息 | kanban:detail-info">
            <Row gutter={[16, 8]}>
              <Col span={8}><span style={{ color: '#888' }}>项目编号：</span>{detailProject.project_no}</Col>
              <Col span={8}><span style={{ color: '#888' }}>客户：</span>{customers.find(c => c.id === detailProject.customer_id)?.name || '-'}</Col>
              <Col span={8}><span style={{ color: '#888' }}>项目经理：</span>{users.find(u => u.id === detailProject.manager_id)?.display_name || '-'}</Col>
              <Col span={8}><span style={{ color: '#888' }}>合同金额：</span><span style={{ color: '#fa8c16', fontWeight: 600 }}>¥{Number(detailProject.contract_price || 0).toLocaleString()}</span></Col>
              <Col span={8}><span style={{ color: '#888' }}>开始日期：</span>{detailProject.start_on || '-'}</Col>
              <Col span={8}><span style={{ color: '#888' }}>预计完工：</span>{detailProject.expected_end_on || '-'}</Col>
              <Col span={24}><span style={{ color: '#888' }}>地址：</span>{detailProject.address || '-'}</Col>
            </Row>
          </Card>

          <Card size="small" title={`施工节点 (${detailNodes.length})`} style={{ marginBottom: 12 }} data-dev="项目看板 > 详情 > 施工节点 | kanban:detail-nodes">
            {detailNodes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>暂无节点数据</div>
            ) : (
              <div>
                <div style={{ marginBottom: 12 }}>
                  <Progress
                    percent={Math.round(detailNodes.filter(n => n.status === '已完成').length / detailNodes.length * 100)}
                    strokeColor={configMap[detailProject.business_line]?.color || '#007AFF'}
                    format={percent => `${detailNodes.filter(n => n.status === '已完成').length}/${detailNodes.length}`}
                  />
                </div>
                {detailNodes.map((node, idx) => {
                  const nodeColors = { '已完成': '#52c41a', '进行中': '#007AFF', '未开始': '#d9d9d9' };
                  const color = nodeColors[node.status] || '#d9d9d9';
                  return (
                    <div key={node.id} style={{
                      display: 'flex', alignItems: 'center', padding: '8px 0',
                      borderBottom: idx < detailNodes.length - 1 ? '1px solid #f0f0f0' : 'none',
                    }} data-dev={`项目看板 > 详情 > 节点 > ${node.name} | kanban:detail-node:${node.id}`}>
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%', background: color,
                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 600, flexShrink: 0, marginRight: 10,
                      }}>
                        {node.sort_order}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>
                          {node.name}
                          <Tag color={node.status === '已完成' ? 'green' : node.status === '进行中' ? 'blue' : 'default'} style={{ marginLeft: 8, fontSize: 11 }}>
                            {node.status}
                          </Tag>
                        </div>
                        <div style={{ fontSize: 11, color: '#999', marginTop: 2 }}>
                          预估{node.estimated_days}天 | 人工¥{node.estimated_labor_cost || 0} | 材料¥{node.estimated_material_cost || 0}
                          {node.status !== '未开始' && ` | 实际人工¥${node.actual_labor_cost || 0} | 实际材料¥${node.actual_material_cost || 0}`}
                        </div>
                      </div>
                      <div style={{ flexShrink: 0, marginLeft: 8 }}>
                        {node.is_inspection_needed ? <Tooltip title="需巡检"><Tag color="orange" style={{ fontSize: 10 }}>巡</Tag></Tooltip> : null}
                        {node.is_acceptance_needed ? <Tooltip title="需验收"><Tag color="green" style={{ fontSize: 10 }}>验</Tag></Tooltip> : null}
                        {node.is_signature_needed ? <Tooltip title="需签字"><Tag color="blue" style={{ fontSize: 10 }}>签</Tag></Tooltip> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card size="small" title="快速变更状态" data-dev="项目看板 > 详情 > 变更状态 | kanban:detail-status-change">
            <Space wrap>
              {allStatuses.filter(s => s !== detailProject.status).map(s => (
                <Button
                  key={s}
                  size="small"
                  onClick={() => {
                    changeProjectStatus(detailProject.id, s);
                    setDetailModal(false);
                  }}
                  data-dev={`项目看板 > 详情 > 移至${s} | kanban:detail-move:${s}`}
                >
                  移至 <Tag color={statusConfig[s].color} style={{ marginLeft: 4 }}>{s}</Tag>
                </Button>
              ))}
            </Space>
          </Card>

          <Card size="small" title={`巡检记录 (${detailInspections.length})`} style={{ marginTop: 12 }} data-dev="项目看板 > 详情 > 巡检记录 | kanban:detail-inspections">
            {detailInspections.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>暂无巡检记录</div>
            ) : (
              detailInspections.map((ins, idx) => (
                <div key={ins.id} data-dev={`项目看板 > 详情 > 巡检记录 > ${ins.id} | kanban:detail-inspection:${ins.id}`} style={{
                  padding: '8px 0', borderBottom: idx < detailInspections.length - 1 ? '1px solid #f0f0f0' : 'none',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <Tag color={ins.result === '合格' ? 'green' : 'red'}>{ins.result}</Tag>
                    <span style={{ fontSize: 13 }}>{ins.node_name || '-'}</span>
                    {ins.issues && <div style={{ fontSize: 11, color: '#999', marginTop: 2 }}>{ins.issues}</div>}
                  </div>
                  <div style={{ fontSize: 11, color: '#999' }}>
                    {ins.inspector_name || '-'} · {ins.inspection_date || '-'}
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card size="small" title={`验收记录 (${detailAcceptances.length})`} style={{ marginTop: 12 }} data-dev="项目看板 > 详情 > 验收记录 | kanban:detail-acceptances">
            {detailAcceptances.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>暂无验收记录</div>
            ) : (
              detailAcceptances.map((acc, idx) => (
                <div key={acc.id} data-dev={`项目看板 > 详情 > 验收记录 > ${acc.id} | kanban:detail-acceptance:${acc.id}`} style={{
                  padding: '8px 0', borderBottom: idx < detailAcceptances.length - 1 ? '1px solid #f0f0f0' : 'none',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <Tag color={acc.status === '通过' ? 'green' : 'orange'}>{acc.status}</Tag>
                    <span style={{ fontSize: 13 }}>{acc.node_name || '-'}</span>
                    {acc.opinion && <div style={{ fontSize: 11, color: '#999', marginTop: 2 }}>{acc.opinion}</div>}
                  </div>
                  <div style={{ fontSize: 11, color: '#999' }}>
                    {acc.acceptor_name || '-'} · {acc.acceptance_date || '-'}
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card size="small" title="关联数据" style={{ marginTop: 12 }} data-dev="项目看板 > 详情 > 关联数据 | kanban:detail-relations">
            {relations ? (
              <Row gutter={[12, 12]}>
                {relations.customer && (
                  <Col span={12}>
                    <Card size="small" title="👤 关联客户">
                      <div>{relations.customer.name} — {relations.customer.phone}</div>
                    </Card>
                  </Col>
                )}
                {relations.designs?.length > 0 && (
                  <Col span={12}>
                    <Card size="small" title={`📐 关联方案 (${relations.designs.length})`}>
                      {relations.designs.map(d => (
                        <div key={d.id} style={{ padding: '4px 0', cursor: 'pointer' }}
                             onClick={() => window.open(`/designs/list?design_id=${d.id}`, '_blank')}>
                          {d.name}
                        </div>
                      ))}
                    </Card>
                  </Col>
                )}
                {relations.quotes?.length > 0 && (
                  <Col span={12}>
                    <Card size="small" title={`💰 关联报价 (${relations.quotes.length})`}>
                      {relations.quotes.map(q => (
                        <div key={q.id} style={{ padding: '4px 0', cursor: 'pointer' }}>
                          {q.name} — ¥{q.total_price || 0}
                        </div>
                      ))}
                    </Card>
                  </Col>
                )}
                {relations.contracts?.length > 0 && (
                  <Col span={12}>
                    <Card size="small" title={`📝 关联合同 (${relations.contracts.length})`}>
                      {relations.contracts.map(c => (
                        <div key={c.id} style={{ padding: '4px 0', cursor: 'pointer' }}>
                          <Tag>{c.status || '-'}</Tag> {c.name}
                        </div>
                      ))}
                    </Card>
                  </Col>
                )}
                {relations.service_tickets?.length > 0 && (
                  <Col span={12}>
                    <Card size="small" title={`🔧 售后工单 (${relations.service_tickets.length})`}>
                      {relations.service_tickets.map(t => (
                        <div key={t.id} style={{ padding: '4px 0', cursor: 'pointer' }}>
                          <Tag color={t.priority === '紧急' ? 'red' : 'default'}>{t.status || '-'}</Tag> {t.name}
                        </div>
                      ))}
                    </Card>
                  </Col>
                )}
              </Row>
            ) : <Spin />}
          </Card>
        </div>
      )}
    </Modal>
  );
}
