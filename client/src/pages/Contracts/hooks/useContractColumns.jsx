import { Space, Tag, Button, Tooltip, Popconfirm } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined, CheckSquareOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { STATUS_COLORS } from '../constants';

export default function useContractColumns({ onView, onEdit, onDelete, onSign }) {
  return [
    { title: <span data-dev="合同 > 列表 > 字段 | contract_no">合同编号</span>, dataIndex: 'contract_no', key: 'contract_no', width: 140 },
    { title: <span data-dev="合同 > 列表 > 字段 | title">名称</span>, dataIndex: 'title', key: 'title', ellipsis: true, className: 'col-left' },
    { title: <span data-dev="合同 > 列表 > 字段 | customer_name">客户</span>, dataIndex: 'customer_name', key: 'customer_name', width: 100 },
    { title: <span data-dev="合同 > 列表 > 字段 | project_name">项目</span>, dataIndex: 'project_name', key: 'project_name', width: 120, ellipsis: true },
    { title: <span data-dev="合同 > 列表 > 字段 | contract_type">类型</span>, dataIndex: 'contract_type', key: 'contract_type', width: 100,
      render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
    { title: <span data-dev="合同 > 列表 > 字段 | business_line">业务线</span>, dataIndex: 'business_line', key: 'business_line', width: 110,
      render: v => v ? <Tag color="purple">{v}</Tag> : '-' },
    { title: <span data-dev="合同 > 列表 > 字段 | amount">金额</span>, dataIndex: 'amount', key: 'amount', width: 120,
      render: v => v > 0 ? `¥${Number(v).toLocaleString()}` : '-', className: 'col-right' },
    { title: <span data-dev="合同 > 列表 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 90,
      render: v => <Tag color={STATUS_COLORS[v] || 'default'}>{v}</Tag> },
    { title: <span data-dev="合同 > 列表 > 字段 | seal_name">签章</span>, dataIndex: 'seal_name', key: 'seal_name', width: 100,
      render: v => v || '-' },
    { title: <span data-dev="合同 > 列表 > 字段 | sign_date">签署日期</span>, dataIndex: 'sign_date', key: 'sign_date', width: 110,
      render: v => v || '-' },
    { title: <span data-dev="合同 > 列表 > 字段 | expire_date">到期日期</span>, dataIndex: 'expire_date', key: 'expire_date', width: 110,
      render: v => v || '-' },
    { title: '操作', key: 'action', width: 160, fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="查看详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => onView(record)} data-dev="合同 > 列表 > 操作 > 查看 | view" /></Tooltip>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(record)} data-dev="合同 > 列表 > 操作 > 编辑 | edit" /></Tooltip>
          {(record.status === '待签署' || record.status === '客户已签') && (
            <Tooltip title="签署"><Button type="text" size="small" icon={<CheckSquareOutlined />} onClick={() => onSign(record)} data-dev="合同 > 列表 > 操作 > 签署 | sign" /></Tooltip>
          )}
          <Tooltip title="下载"><Button type="text" size="small" icon={<DownloadOutlined />} data-dev="合同 > 列表 > 操作 > 下载 | download" /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete(record.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="合同 > 列表 > 操作 > 删除 | delete" /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}
