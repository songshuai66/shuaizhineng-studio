import React from 'react';
import { Card, Col, Row, Statistic, Tag } from 'antd';
import { DollarOutlined, AuditOutlined, CalculatorOutlined, CheckCircleOutlined } from '@ant-design/icons';

export default function ExpenseSummary({ totals, summary, data, CATEGORY_COLORS }) {
  const totalExpense = totals.total_amount || 0;
  const totalTax = totals.total_tax || 0;
  const totalWithTax = totals.total_with_tax || 0;
  const pendingCount = data.filter(e => e.approval_status === '待审批').length;

  return (
    <>
      <Row gutter={16} style={{ marginBottom: 16 }} data-dev="项目支出 > 统计卡片 | expenses:stats">
        <Col span={6}>
          <Card size="small" style={{ borderTop: '3px solid #1677ff' }}>
            <Statistic title="总支出(不含税)" value={totalExpense} prefix={<DollarOutlined />}
              styles={{ content: { color: '#1677ff', fontWeight: 700 } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: '3px solid #faad14' }}>
            <Statistic title="税额合计" value={totalTax} prefix={<CalculatorOutlined />}
              styles={{ content: { color: '#faad14', fontWeight: 700 } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: '3px solid #52c41a' }}>
            <Statistic title="含税总计" value={totalWithTax} prefix={<CheckCircleOutlined />}
              styles={{ content: { color: '#52c41a', fontWeight: 700 } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small" style={{ borderTop: `3px solid ${pendingCount > 0 ? '#fa8c16' : '#d9d9d9'}` }}>
            <Statistic title="待审批" value={pendingCount} prefix={<AuditOutlined />} suffix="条"
              styles={{ content: { color: pendingCount > 0 ? '#fa8c16' : '#999', fontWeight: 700 } }} />
          </Card>
        </Col>
      </Row>

      {summary.length > 0 && (
        <Row gutter={[8, 8]} style={{ marginBottom: 16 }}>
          {summary.map(s => (
            <Col key={s.expense_category} flex="auto">
              <Tag color={CATEGORY_COLORS[s.expense_category]} style={{ fontSize: 13, padding: '4px 12px' }}>
                {s.expense_category}: ¥{Number(s.total_amount || 0).toLocaleString()} ({s.count}笔)
              </Tag>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
}
