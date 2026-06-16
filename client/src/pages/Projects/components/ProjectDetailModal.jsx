import { useEffect, useState } from 'react';
import { Modal, Space, Tag, Tabs, Row, Col, Button, Table, Card, Timeline, Descriptions, Spin, Typography } from 'antd';
import { ProjectOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

export default function ProjectDetailModal({
  open, detailItem, onClose, customers, users, configMap, statusColors,
  detailNodes, detailExpenses, detailInspections, detailAcceptances,
}) {
  const [relations, setRelations] = useState(null);

  useEffect(() => {
    if (detailItem?.id) {
      request.get(`/projects/${detailItem.id}/relations`).then(res => {
        if (res?.code === 200) setRelations(res.data);
      }).catch(() => {});
    } else {
      setRelations(null);
    }
  }, [detailItem?.id]);

  return (
    <Modal
      title={<Space><ProjectOutlined style={{ color: '#007AFF' }} /><span>{detailItem?.name || '项目详情'}</span><Tag color={statusColors[detailItem?.status]}>{detailItem?.status}</Tag></Space>}
      open={open}
      onCancel={onClose}
      width={900}
      footer={[<Button key="close" onClick={onClose}>关闭</Button>]}
      destroyOnHidden
    >
      {detailItem && (
        <Tabs items={[
          {
            key: 'info', label: '基本信息', children: (
              <Descriptions bordered size="small" column={2}>
                <Descriptions.Item label="项目编号" data-dev="项目列表 > 详情 > 基本信息 > 项目编号 | project_no">{detailItem.project_no}</Descriptions.Item>
                <Descriptions.Item label="项目名称" data-dev="项目列表 > 详情 > 基本信息 > 项目名称 | name">{detailItem.name}</Descriptions.Item>
                <Descriptions.Item label="状态" data-dev="项目列表 > 详情 > 基本信息 > 状态 | status"><Tag color={statusColors[detailItem.status]}>{detailItem.status}</Tag></Descriptions.Item>
                <Descriptions.Item label="合同金额" data-dev="项目列表 > 详情 > 基本信息 > 合同金额 | contract_price">¥{Number(detailItem.contract_price || 0).toLocaleString()}</Descriptions.Item>
                <Descriptions.Item label="总成本" data-dev="项目列表 > 详情 > 基本信息 > 总成本 | total_cost">¥{Number(detailItem.total_cost || 0).toLocaleString()}</Descriptions.Item>
                <Descriptions.Item label="项目类别" data-dev="项目列表 > 详情 > 基本信息 > 项目类别 | business_line">{detailItem.business_line || '-'}</Descriptions.Item>
                <Descriptions.Item label="客户" data-dev="项目列表 > 详情 > 基本信息 > 客户 | customer">{customers.find(c => c.id === detailItem.customer_id)?.name || '-'}</Descriptions.Item>
                <Descriptions.Item label="项目经理" data-dev="项目列表 > 详情 > 基本信息 > 项目经理 | manager">{users.find(u => u.id === detailItem.manager_id)?.display_name || '-'}</Descriptions.Item>
                <Descriptions.Item label="设计师" data-dev="项目列表 > 详情 > 基本信息 > 设计师 | designer">{users.find(u => u.id === detailItem.designer_id)?.display_name || '-'}</Descriptions.Item>
                <Descriptions.Item label="开始日期" data-dev="项目列表 > 详情 > 基本信息 > 开始日期 | start_on">{detailItem.start_on || '-'}</Descriptions.Item>
                <Descriptions.Item label="预计完工" data-dev="项目列表 > 详情 > 基本信息 > 预计完工 | expected_end_on">{detailItem.expected_end_on || '-'}</Descriptions.Item>
                <Descriptions.Item label="项目地址" span={2} data-dev="项目列表 > 详情 > 基本信息 > 项目地址 | address">{detailItem.address || '-'}</Descriptions.Item>
                <Descriptions.Item label="项目描述" span={2} data-dev="项目列表 > 详情 > 基本信息 > 项目描述 | description">{detailItem.description || '-'}</Descriptions.Item>
              </Descriptions>
            ),
          },
          {
            key: 'nodes', label: `施工节点 (${detailNodes.length})`, children: (
              <Timeline items={detailNodes.sort((a, b) => a.sort_order - b.sort_order).map(n => ({
                color: n.status === '已完成' ? 'green' : n.status === '进行中' ? 'blue' : 'gray',
                children: (
                  <Card size="small" style={{ marginBottom: 8 }} data-dev={`项目列表 > 详情 > 施工节点 > ${n.name} | node`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{n.name}</strong>
                      <Tag color={n.status === '已完成' ? 'green' : n.status === '进行中' ? 'blue' : 'default'}>{n.status}</Tag>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                      预估工期: {n.estimated_days}天 | 预估人工: ¥{n.estimated_labor_cost || 0} | 预估材料: ¥{n.estimated_material_cost || 0}
                      {n.status !== '未开始' && ` | 实际人工: ¥${n.actual_labor_cost || 0} | 实际材料: ¥${n.actual_material_cost || 0}`}
                    </div>
                  </Card>
                ),
              }))} />
            ),
          },
          {
            key: 'expenses', label: `成本支出 (${detailExpenses.length})`, children: (
              <Table dataSource={detailExpenses} rowKey="id" size="small" pagination={false} columns={[
                { title: '类别', dataIndex: 'expense_category', width: 90, render: v => <Tag>{v}</Tag> },
                { title: '名称', dataIndex: 'expense_name' },
                { title: '金额', dataIndex: 'amount', render: v => `¥${Number(v).toLocaleString()}`, width: 100 },
                { title: '关联节点', dataIndex: 'node_name', width: 120 },
                { title: '日期', dataIndex: 'expense_on', width: 100 },
                { title: '备注', dataIndex: 'remark', ellipsis: true },
              ]} />
            ),
          },
          {
            key: 'inspections', label: `巡检记录 (${detailInspections.length})`, children: detailInspections.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: '#999' }}>暂无巡检记录</div>
            ) : (
              <Table dataSource={detailInspections} rowKey="id" size="small" pagination={false} columns={[
                { title: '节点', dataIndex: 'node_name', width: 120 },
                { title: '巡检结果', dataIndex: 'result', width: 90, render: v => <Tag color={v === '合格' ? 'green' : 'red'}>{v}</Tag> },
                { title: '问题描述', dataIndex: 'issues', ellipsis: true },
                { title: '照片', dataIndex: 'photos', width: 60, render: v => v ? `${JSON.parse(v || '[]').length}张` : '-' },
                { title: '巡检人', dataIndex: 'inspector_name', width: 90 },
                { title: '日期', dataIndex: 'inspection_date', width: 100 },
              ]} />
            ),
          },
          {
            key: 'acceptances', label: `验收记录 (${detailAcceptances.length})`, children: detailAcceptances.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 32, color: '#999' }}>暂无验收记录</div>
            ) : (
              <Table dataSource={detailAcceptances} rowKey="id" size="small" pagination={false} columns={[
                { title: '节点', dataIndex: 'node_name', width: 120 },
                { title: '验收状态', dataIndex: 'status', width: 90, render: v => <Tag color={v === '通过' ? 'green' : 'orange'}>{v}</Tag> },
                { title: '验收意见', dataIndex: 'opinion', ellipsis: true },
                { title: '照片', dataIndex: 'photos', width: 60, render: v => v ? `${JSON.parse(v || '[]').length}张` : '-' },
                { title: '验收人', dataIndex: 'acceptor_name', width: 90 },
                { title: '日期', dataIndex: 'acceptance_date', width: 100 },
              ]} />
            ),
          },
          {
            key: 'relations',
            label: '关联数据',
            children: relations ? (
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
            ) : <Spin />,
          },
        ]} />
      )}
    </Modal>
  );
}
