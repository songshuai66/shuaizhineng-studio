import React from 'react';
import { Tag, Button, Tooltip, Space } from 'antd';
import { EyeOutlined, PlusCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';

export default function useProjectFinanceColumns({ onViewFlow, onRecordIncome, onRecordExpense }) {
  const columns = React.useMemo(() => [
    {
      title: <span data-dev="项目财务 > 列表 > 项目名称 | project_name">项目名称</span>,
      dataIndex: 'project_name',
      width: 180,
      ellipsis: true,
    },
    {
      title: <span data-dev="项目财务 > 列表 > 客户 | customer_name">客户</span>,
      dataIndex: 'customer_name',
      width: 100,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="项目财务 > 列表 > 合同金额 | contract_price">合同金额</span>,
      dataIndex: 'contract_price',
      width: 110,
      render: (v) => (v != null ? `¥${Number(v).toLocaleString()}` : '-'),
    },
    {
      title: <span data-dev="项目财务 > 列表 > 已收款 | income">已收款</span>,
      dataIndex: 'income',
      width: 110,
      render: (v) => (
        <span style={{ color: '#52c41a' }}>
          ¥{Number(v || 0).toLocaleString()}
        </span>
      ),
    },
    {
      title: <span data-dev="项目财务 > 列表 > 已支出 | expense">已支出</span>,
      dataIndex: 'expense',
      width: 110,
      render: (v) => (
        <span style={{ color: '#ff4d4f' }}>
          ¥{Number(v || 0).toLocaleString()}
        </span>
      ),
    },
    {
      title: <span data-dev="项目财务 > 列表 > 毛利润 | profit">毛利润</span>,
      width: 110,
      render: (_, r) => {
        const profit = (r.income || 0) - (r.expense || 0);
        return (
          <span style={{ color: profit >= 0 ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
            ¥{profit.toLocaleString()}
          </span>
        );
      },
    },
    {
      title: <span data-dev="项目财务 > 列表 > 毛利率 | profit_rate">毛利率</span>,
      width: 90,
      render: (_, r) => {
        const rate = r.contract_price
          ? (((r.income || 0) - (r.expense || 0)) / r.contract_price * 100)
          : 0;
        const color = rate >= 30 ? '#52c41a' : rate >= 15 ? '#faad14' : '#ff4d4f';
        return <span style={{ color }}>{rate.toFixed(1)}%</span>;
      },
    },
    {
      title: <span data-dev="项目财务 > 列表 > 状态 | status">状态</span>,
      dataIndex: 'status',
      width: 90,
      render: (v) => <Tag color={v === '已结算' ? 'green' : 'blue'}>{v || '-'}</Tag>,
    },
    {
      title: <span data-dev="项目财务 > 列表 > 最近交易 | last_transaction_date">最近交易</span>,
      dataIndex: 'last_transaction_date',
      width: 120,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="项目财务 > 列表 > 操作列 | action">操作</span>,
      key: 'action',
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="查看流水">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => onViewFlow?.(record)}
              data-dev="项目财务 > 列表 > 查看流水按钮 | action"
            />
          </Tooltip>
          <Tooltip title="记录收款">
            <Button
              type="text"
              size="small"
              icon={<PlusCircleOutlined style={{ color: '#52c41a' }} />}
              onClick={() => onRecordIncome?.(record)}
              data-dev="项目财务 > 列表 > 记录收款按钮 | action"
            />
          </Tooltip>
          <Tooltip title="记录支出">
            <Button
              type="text"
              size="small"
              icon={<MinusCircleOutlined style={{ color: '#ff4d4f' }} />}
              onClick={() => onRecordExpense?.(record)}
              data-dev="项目财务 > 列表 > 记录支出按钮 | action"
            />
          </Tooltip>
        </Space>
      ),
    },
  ], [onViewFlow, onRecordIncome, onRecordExpense]);

  return columns;
}
