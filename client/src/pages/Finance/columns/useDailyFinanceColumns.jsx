import React from 'react';
import { Tag, Button, Tooltip, Popconfirm, Space } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';

export default function useDailyFinanceColumns({ onEdit, onDelete }) {
  const columns = React.useMemo(() => [
    {
      title: <span data-dev="日常流水 > 列表 > 日期 | date">日期</span>,
      dataIndex: 'transaction_on',
      width: 110,
    },
    {
      title: <span data-dev="日常流水 > 列表 > 方向 | direction">方向</span>,
      dataIndex: 'direction',
      width: 70,
      render: (v) => {
        const label = v === '收入' || v === 'income' ? '收入' : '支出';
        return <Tag color={label === '收入' ? 'green' : 'red'}>{label}</Tag>;
      },
    },
    {
      title: <span data-dev="日常流水 > 列表 > 类别 | category">类别</span>,
      dataIndex: 'category',
      width: 100,
      render: (v) => <Tag>{v || '-'}</Tag>,
    },
    {
      title: <span data-dev="日常流水 > 列表 > 金额 | amount">金额</span>,
      dataIndex: 'amount',
      width: 120,
      render: (v, r) => {
        const isIncome = r.direction === '收入' || r.direction === 'income' || r.type === 'income';
        return (
          <span style={{ color: isIncome ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
            {isIncome ? '+' : '-'}¥{Number(v || 0).toLocaleString()}
          </span>
        );
      },
    },
    {
      title: <span data-dev="日常流水 > 列表 > 账户 | account">账户</span>,
      dataIndex: 'account_name',
      width: 100,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="日常流水 > 列表 > 关联项目 | project_name">关联项目</span>,
      dataIndex: 'project_name',
      width: 140,
      ellipsis: true,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="日常流水 > 列表 > 关联客户 | customer_name">关联客户</span>,
      dataIndex: 'customer_name',
      width: 100,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="日常流水 > 列表 > 摘要 | summary">摘要</span>,
      dataIndex: 'summary',
      ellipsis: true,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="日常流水 > 列表 > 凭证 | vouchers">凭证</span>,
      dataIndex: 'vouchers',
      width: 60,
      render: (v) => v ? <span style={{ fontSize: 16 }}>&#128206;</span> : '-',
    },
    {
      title: <span data-dev="日常流水 > 列表 > 操作列 | action">操作</span>,
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />}
              onClick={() => onEdit?.(record)} data-dev="日常流水 > 列表 > 编辑按钮 | action" />
          </Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete?.(record.id)}>
            <Tooltip title="删除">
              <Button type="text" danger size="small" icon={<DeleteOutlined />}
                data-dev="日常流水 > 列表 > 删除按钮 | action" />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ], [onEdit, onDelete]);

  return columns;
}
