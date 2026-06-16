import React from 'react';
import { Card, Button, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

const { Text } = Typography;
const EXPENSE_CATEGORIES = ['人工费', '材料费', '设备采购', '运输费', '外包费', '工具耗材', '其他'];

export default function ExpensePanel({ nodeExpenses, onAdd }) {
  return (
    <div data-dev="施工进度 > 节点 > 支出统计 | schedule:expense-stats">
      <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Text strong style={{ fontSize: 14 }}>支出统计</Text>
        <Button size="small" type="primary" ghost icon={<PlusOutlined />} data-dev="施工进度 > 节点 > 添加支出 | schedule:btn-expense" onClick={onAdd}>添加支出</Button>
      </div>
      <Card size="small" styles={{ body: { padding: nodeExpenses.length > 0 ? '8px 12px' : '20px 12px', minHeight: 160 } }}>
        {nodeExpenses.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#bbb', fontSize: 12 }}>暂无支出记录</div>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
              {EXPENSE_CATEGORIES.map(cat => {
                const amt = nodeExpenses.filter(e => e.expense_category === cat).reduce((s, e) => s + (Number(e.amount) || 0), 0);
                if (amt === 0) return null;
                return <span key={cat} style={{ fontSize: 11 }}><Text type="secondary">{cat}:</Text> <Text strong style={{ color: '#007AFF' }}>¥{amt.toLocaleString()}</Text></span>;
              })}
            </div>
            <div style={{ fontSize: 11, marginBottom: 4 }}><Text type="secondary">合计:</Text> <Text strong style={{ color: '#FF3B30' }}>¥{nodeExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0).toLocaleString()}</Text></div>
            {nodeExpenses.slice(0, 3).map(exp => (
              <div key={exp.id} style={{ fontSize: 11, color: '#666', padding: '2px 0', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}><Tag style={{ fontSize: 9 }}>{exp.expense_category}</Tag>{exp.expense_name}</span>
                <span style={{ fontWeight: 500, flexShrink: 0 }}>¥{(Number(exp.amount) || 0).toLocaleString()}</span>
              </div>
            ))}
            {nodeExpenses.length > 3 && <Text type="secondary" style={{ fontSize: 10 }}>...共 {nodeExpenses.length} 条</Text>}
          </>
        )}
      </Card>
    </div>
  );
}
