import { Space, Tag, Button, Tooltip, Popconfirm } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { PRIORITY_COLORS, STATUS_COLORS, SERVICE_TYPE_MAP } from '../constants';

export default function useTicketColumns({ onView, onEdit, onDelete }) {
  return [
    { title: <span data-dev="售后 > 工单列表 > 字段 | ticket_no">工单编号</span>, dataIndex: 'ticket_no', key: 'ticket_no', width: 140 },
    { title: <span data-dev="售后 > 工单列表 > 字段 | title">标题</span>, dataIndex: 'title', key: 'title', ellipsis: true, className: 'col-left' },
    { title: <span data-dev="售后 > 工单列表 > 字段 | customer_name">客户</span>, dataIndex: 'customer_name', key: 'customer_name', width: 100 },
    { title: <span data-dev="售后 > 工单列表 > 字段 | project_name">关联项目</span>, dataIndex: 'project_name', key: 'project_name', width: 120, ellipsis: true },
    { title: <span data-dev="售后 > 工单列表 > 字段 | service_type">服务类型</span>, dataIndex: 'service_type', key: 'service_type', width: 100,
      render: v => <Tag color={v === 'hardware' ? 'orange' : v === 'debugging' ? 'blue' : 'purple'}>{SERVICE_TYPE_MAP[v] || v || '-'}</Tag> },
    { title: <span data-dev="售后 > 工单列表 > 字段 | business_line">业务线</span>, dataIndex: 'business_line', key: 'business_line', width: 110,
      render: v => v ? <Tag color="purple">{v}</Tag> : '-' },
    { title: <span data-dev="售后 > 工单列表 > 字段 | is_under_warranty">质保</span>, dataIndex: 'is_under_warranty', key: 'is_under_warranty', width: 70,
      render: v => v ? <Tag color="green">在保</Tag> : <Tag color="default">出保</Tag> },
    { title: <span data-dev="售后 > 工单列表 > 字段 | priority">优先级</span>, dataIndex: 'priority', key: 'priority', width: 80, sorter: true,
      render: v => <Tag color={PRIORITY_COLORS[v] || 'default'}>{v || '-'}</Tag> },
    { title: <span data-dev="售后 > 工单列表 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 90,
      render: v => <Tag color={STATUS_COLORS[v] || 'default'}>{v || '-'}</Tag> },
    { title: <span data-dev="售后 > 工单列表 > 字段 | assigned_name">处理人</span>, dataIndex: 'assigned_name', key: 'assigned_name', width: 80 },
    { title: <span data-dev="售后 > 工单列表 > 字段 | total_fee">费用</span>, dataIndex: 'total_fee', key: 'total_fee', width: 100,
      render: v => v > 0 ? <span style={{ color: '#ff4d4f', fontWeight: 500 }}>¥{Number(v).toFixed(2)}</span> : <span style={{ color: '#52c41a' }}>免费</span> },
    { title: <span data-dev="售后 > 工单列表 > 字段 | created_at">创建时间</span>, dataIndex: 'created_at', key: 'created_at', width: 160, sorter: true,
      render: v => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-' },
    { title: '操作', key: 'action', width: 120, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="查看详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => onView(record)} data-dev="售后 > 工单列表 > 操作 > 查看 | view" /></Tooltip>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)} data-dev="售后 > 工单列表 > 操作 > 编辑 | edit" /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete(record.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="售后 > 工单列表 > 操作 > 删除 | delete" /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}
