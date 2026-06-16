import React from 'react';
import { Tag, Button, Tooltip } from 'antd';
import { EditOutlined, CheckCircleOutlined } from '@ant-design/icons';

function getAging(days) {
  if (!days || days <= 0) return { label: '-', color: 'default' };
  const d = Math.round(days);
  if (d <= 30) return { label: `${d}天`, color: 'green' };
  if (d <= 60) return { label: `${d}天`, color: 'yellow' };
  if (d <= 90) return { label: `${d}天`, color: 'orange' };
  return { label: `${d}天`, color: 'red' };
}

const STATUS_COLORS = { pending: 'default', partial: 'blue', paid: 'green', overdue: 'red' };

export default function useArApColumns({ onWriteOff, onEdit }) {
  const arColumns = React.useMemo(() => [
    {
      title: <span data-dev="应收应付 > 应收列表 > 客户 | customer_name">客户</span>,
      dataIndex: 'customer_name', width: 150, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 项目 | project_name">项目</span>,
      dataIndex: 'project_name', width: 150, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 应收金额 | total_amount">应收金额</span>,
      dataIndex: 'total_amount', width: 120, align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 已收金额 | paid_amount">已收金额</span>,
      dataIndex: 'paid_amount', width: 120, align: 'center',
      render: (v) => <span style={{ color: '#52c41a', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 应收余额 | balance">应收余额</span>,
      key: 'balance', width: 120, align: 'center',
      render: (_, r) => {
        const balance = (r.total_amount || 0) - (r.paid_amount || 0);
        return <span style={{ color: balance > 0 ? '#faad14' : '#52c41a', fontWeight: 600 }}>¥{balance.toLocaleString()}</span>;
      },
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 账龄 | aging">账龄</span>,
      dataIndex: 'overdue_days', width: 80, align: 'center',
      render: (v) => { const a = getAging(v); return <Tag color={a.color}>{a.label}</Tag>; },
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 到期日 | due_date">到期日</span>,
      dataIndex: 'due_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 最近回款 | last_payment_date">最近回款</span>,
      dataIndex: 'last_payment_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应收列表 > 操作 | action">操作</span>,
      key: 'action', width: 120, fixed: 'right', align: 'center',
      render: (_, record) => (
        <>
          <Tooltip title="核销"><Button type="text" size="small" icon={<CheckCircleOutlined />}
            onClick={() => onWriteOff?.(record, 'ar')} data-dev="应收应付 > 操作 | 核销应收" /></Tooltip>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />}
            onClick={() => onEdit?.(record, 'ar')} data-dev="应收应付 > 操作 | 编辑应收" /></Tooltip>
        </>
      ),
    },
  ], [onWriteOff, onEdit]);

  const apColumns = React.useMemo(() => [
    {
      title: <span data-dev="应收应付 > 应付列表 > 供应商 | supplier_name">供应商</span>,
      dataIndex: 'supplier_name', width: 150, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 项目 | project_name">项目</span>,
      dataIndex: 'project_name', width: 150, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 应付金额 | total_amount">应付金额</span>,
      dataIndex: 'total_amount', width: 120, align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 已付金额 | paid_amount">已付金额</span>,
      dataIndex: 'paid_amount', width: 120, align: 'center',
      render: (v) => <span style={{ color: '#52c41a', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 应付余额 | balance">应付余额</span>,
      key: 'balance', width: 120, align: 'center',
      render: (_, r) => {
        const balance = (r.total_amount || 0) - (r.paid_amount || 0);
        return <span style={{ color: balance > 0 ? '#ff4d4f' : '#52c41a', fontWeight: 600 }}>¥{balance.toLocaleString()}</span>;
      },
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 到期日 | due_date">到期日</span>,
      dataIndex: 'due_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 状态 | status">状态</span>,
      dataIndex: 'status', width: 90, align: 'center',
      render: (v) => <Tag color={STATUS_COLORS[v] || 'default'}>{v || '-'}</Tag>,
    },
    {
      title: <span data-dev="应收应付 > 应付列表 > 操作 | action">操作</span>,
      key: 'action', width: 120, fixed: 'right', align: 'center',
      render: (_, record) => (
        <>
          <Tooltip title="核销"><Button type="text" size="small" icon={<CheckCircleOutlined />}
            onClick={() => onWriteOff?.(record, 'ap')} data-dev="应收应付 > 操作 | 核销应付" /></Tooltip>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />}
            onClick={() => onEdit?.(record, 'ap')} data-dev="应收应付 > 操作 | 编辑应付" /></Tooltip>
        </>
      ),
    },
  ], [onWriteOff, onEdit]);

  return { arColumns, apColumns };
}
