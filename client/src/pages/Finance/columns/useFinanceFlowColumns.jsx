import React from 'react';
import { Tag, Button, Tooltip, Space, Typography } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Link } = Typography;

const REF_TYPE_COLORS = {
  manual: 'default',
  contract: 'blue',
  expense: 'orange',
  purchase: 'orange',
  service: 'green',
  renovation: 'geekblue',
};

export default function useFinanceFlowColumns({ onViewDetail }) {
  const navigate = useNavigate();

  const columns = React.useMemo(() => [
    {
      title: <span data-dev="财务流水 > 列表 > 流水号 | flow_no">流水号</span>,
      dataIndex: 'flow_no',
      width: 160,
      render: (v) => <Tooltip title="点击查看详情"><Link onClick={() => onViewDetail?.(v)} style={{ fontFamily: 'monospace' }}>{v}</Link></Tooltip>,
    },
    {
      title: <span data-dev="财务流水 > 列表 > 日期 | date">日期</span>,
      dataIndex: 'transaction_on',
      width: 110,
    },
    {
      title: <span data-dev="财务流水 > 列表 > 方向 | direction">方向</span>,
      dataIndex: 'direction',
      width: 70,
      render: (v) => {
        const label = v === '收入' || v === 'income' ? '收入' : '支出';
        return <Tag color={label === '收入' ? 'green' : 'red'}>{label}</Tag>;
      },
    },
    {
      title: <span data-dev="财务流水 > 列表 > 金额 | amount">金额</span>,
      dataIndex: 'amount',
      width: 120,
      render: (v, r) => {
        const isIncome = r.direction === '收入' || r.direction === 'income';
        return (
          <span style={{ color: isIncome ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>
            {isIncome ? '+' : '-'} ¥{Number(v || 0).toLocaleString()}
          </span>
        );
      },
    },
    {
      title: <span data-dev="财务流水 > 列表 > 账户 | account_name">账户</span>,
      dataIndex: 'account_name',
      width: 100,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="财务流水 > 列表 > 对方 | counterparty">对方</span>,
      dataIndex: 'counterparty',
      width: 120,
      ellipsis: true,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="财务流水 > 列表 > 类别 | category">类别</span>,
      dataIndex: 'category',
      width: 100,
      render: (v) => <Tag>{v || '-'}</Tag>,
    },
    {
      title: <span data-dev="财务流水 > 列表 > 关联类型 | reference_type">关联类型</span>,
      dataIndex: 'reference_type',
      width: 100,
      render: (v) => {
        const color = REF_TYPE_COLORS[v] || 'default';
        return v ? <Tag color={color}>{v}</Tag> : '-';
      },
    },
    {
      title: <span data-dev="财务流水 > 列表 > 摘要 | summary">摘要</span>,
      dataIndex: 'summary',
      ellipsis: true,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="财务流水 > 列表 > 余额 | balance">余额</span>,
      dataIndex: 'balance',
      width: 120,
      render: (v) => (v != null ? `¥${Number(v).toLocaleString()}` : '-'),
    },
    {
      title: <span data-dev="财务流水 > 列表 > 关联单号 | reference_no">关联单号</span>,
      dataIndex: 'reference_no',
      width: 130,
      render: (v) => v ? <Link style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</Link> : '-',
    },
    {
      title: <span data-dev="财务流水 > 列表 > 操作人 | operator_name">操作人</span>,
      dataIndex: 'operator_name',
      width: 80,
      render: (v) => v || '-',
    },
    {
      title: <span data-dev="财务流水 > 列表 > 操作列 | action">操作</span>,
      key: 'action',
      width: 60,
      fixed: 'right',
      render: (_, record) => (
        <Tooltip title="查看详情">
          <Button type="text" size="small" icon={<EyeOutlined />}
            onClick={() => onViewDetail?.(record)}
            data-dev="财务流水 > 列表 > 查看详情按钮 | action" />
        </Tooltip>
      ),
    },
  ], [onViewDetail, navigate]);

  return columns;
}
