import React from 'react';
import { Card, Tag, Typography } from 'antd';
import { BankOutlined, WechatOutlined, AlipayCircleOutlined, DollarOutlined } from '@ant-design/icons';

const { Text } = Typography;

const TYPE_ICON = {
  bank: <BankOutlined style={{ fontSize: 28, color: '#1677ff' }} />,
  wechat: <WechatOutlined style={{ fontSize: 28, color: '#52c41a' }} />,
  alipay: <AlipayCircleOutlined style={{ fontSize: 28, color: '#1677ff' }} />,
  cash: <DollarOutlined style={{ fontSize: 28, color: '#faad14' }} />,
};

export default function AccountCard({ account, onEdit, onDisable }) {
  const isDisabled = account.status === 0;
  return (
    <Card
      hoverable={!isDisabled}
      style={{ opacity: isDisabled ? 0.5 : 1, minWidth: 240 }}
      actions={!isDisabled ? [
        <span key="edit" onClick={() => onEdit?.(account)} data-dev="账户卡片 > 操作 | 编辑">编辑</span>,
        <span key="disable" onClick={() => onDisable?.(account)} data-dev="账户卡片 > 操作 | 禁用" style={{ color: '#ff4d4f' }}>禁用</span>,
      ] : []}
      data-dev={`账户卡片 | ${account.name}`}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {TYPE_ICON[account.account_type] || TYPE_ICON.bank}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Text strong style={{ fontSize: 16 }}>{account.name}</Text>
            <Tag color={isDisabled ? 'red' : 'green'}>{isDisabled ? '已禁用' : '启用'}</Tag>
          </div>
          {account.account_no && <Text type="secondary" style={{ fontSize: 12 }}>{account.account_no}</Text>}
        </div>
      </div>
      <div style={{ marginTop: 16, textAlign: 'center' }}>
        <Text type="secondary">当前余额</Text>
        <div style={{ fontSize: 24, fontWeight: 700, color: '#1677ff' }}>¥{Number(account.balance || 0).toLocaleString()}</div>
      </div>
    </Card>
  );
}
