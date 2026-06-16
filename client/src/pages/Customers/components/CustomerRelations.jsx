import React from 'react';
import { Row, Col, Card, Tag, Typography } from 'antd';

const { Title } = Typography;

export function CustomerRelations({ relations, pagePrefix = '' }) {
  if (!relations) return null;

  return (
    <div style={{ marginTop: 16 }}>
      <Title level={5} data-dev={`${pagePrefix} > 详情 > 关联数据 | relations`}>关联数据</Title>
      <Row gutter={[12, 12]}>
        {relations.projects?.length > 0 && (
          <Col span={12}>
            <Card size="small" title={`关联项目 (${relations.projects.length})`}>
              {relations.projects.map(p => (
                <div key={p.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
                     onClick={() => window.open(`/projects/list?detail=${p.id}`, '_blank')}>
                  <Tag>{p.status}</Tag> {p.name}
                </div>
              ))}
            </Card>
          </Col>
        )}
        {relations.designs?.length > 0 && (
          <Col span={12}>
            <Card size="small" title={`关联方案 (${relations.designs.length})`}>
              {relations.designs.map(d => (
                <div key={d.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
                     onClick={() => window.open(`/designs/list?design_id=${d.id}`, '_blank')}>
                  <Tag>{d.status || '-'}</Tag> {d.name}
                </div>
              ))}
            </Card>
          </Col>
        )}
        {relations.quotes?.length > 0 && (
          <Col span={12}>
            <Card size="small" title={`关联报价 (${relations.quotes.length})`}>
              {relations.quotes.map(q => (
                <div key={q.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}>
                  <Tag>{q.status || '-'}</Tag> {q.name} — ¥{q.total_price || 0}
                </div>
              ))}
            </Card>
          </Col>
        )}
        {relations.contracts?.length > 0 && (
          <Col span={12}>
            <Card size="small" title={`关联合同 (${relations.contracts.length})`}>
              {relations.contracts.map(c => (
                <div key={c.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}>
                  <Tag>{c.status || '-'}</Tag> {c.name}
                </div>
              ))}
            </Card>
          </Col>
        )}
        {relations.service_tickets?.length > 0 && (
          <Col span={12}>
            <Card size="small" title={`售后工单 (${relations.service_tickets.length})`}>
              {relations.service_tickets.map(t => (
                <div key={t.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}>
                  <Tag color={t.priority === '紧急' ? 'red' : t.priority === '高' ? 'orange' : 'default'}>{t.status || '-'}</Tag> {t.name}
                </div>
              ))}
            </Card>
          </Col>
        )}
      </Row>
    </div>
  );
}
