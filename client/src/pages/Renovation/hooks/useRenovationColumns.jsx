import { Tag, Space, Button, Tooltip, Popconfirm } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined, FileTextOutlined, DollarOutlined } from '@ant-design/icons';
import { MODE_COLORS, STATUS_COLORS } from '../constants';

export default function useRenovationColumns({ onView, onEdit, onDelete, onViewCost }) {
  return [
    { title: '报价单号', dataIndex: 'id', key: 'id', width: 80, align: 'center', render: v => v ? `RQ${String(v).padStart(4, '0')}` : '-' },
    { title: <span data-dev="装修 > 报价 > 字段 | name">报价名称</span>, dataIndex: 'name', key: 'name', className: 'col-left' },
    { title: <span data-dev="装修 > 报价 > 字段 | mode">模式</span>, dataIndex: 'mode', key: 'mode', width: 80, align: 'center',
      render: v => <Tag color={MODE_COLORS[v]}>{v}</Tag> },
    { title: <span data-dev="装修 > 报价 > 字段 | project_name">项目</span>, dataIndex: 'project_name', key: 'project_name', width: 120 },
    { title: <span data-dev="装修 > 报价 > 字段 | customer_name">客户</span>, dataIndex: 'customer_name', key: 'customer_name', width: 100 },
    { title: <span data-dev="装修 > 报价 > 字段 | area">面积</span>, dataIndex: 'area', key: 'area', width: 80, align: 'center', render: v => v ? `${v}㎡` : '-' },
    { title: <span data-dev="装修 > 报价 > 字段 | total_amount">总价</span>, dataIndex: 'total_amount', key: 'total_amount', width: 120, align: 'center',
      render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: <span data-dev="装修 > 报价 > 字段 | total_cost">预估成本</span>, dataIndex: 'total_cost', key: 'total_cost', width: 100, align: 'center',
      render: v => v ? `¥${Number(v).toLocaleString()}` : '-' },
    { title: <span data-dev="装修 > 报价 > 字段 | profit">预估利润</span>, key: 'profit', width: 100, align: 'center',
      render: (_, r) => {
        const profit = (r.total_amount || 0) - (r.total_cost || 0);
        return <span style={{ color: profit >= 0 ? '#34c759' : '#ff3b30' }}>¥{profit.toLocaleString()}</span>;
      }},
    { title: <span data-dev="装修 > 报价 > 字段 | status">状态</span>, dataIndex: 'status', key: 'status', width: 80, align: 'center',
      render: v => <Tag color={STATUS_COLORS[v]}>{v}</Tag> },
    { title: <span data-dev="装修 > 报价 > 字段 | created_at">创建时间</span>, dataIndex: 'created_at', key: 'created_at', width: 150, align: 'center' },
    { title: '操作', key: 'action', width: 160, fixed: 'right', align: 'center',
      render: (_, r) => (
        <Space size={2}>
          <Tooltip title="查看"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => onView(r)} data-dev="装修 > 报价 > 操作 > 查看 | view" /></Tooltip>
          <Tooltip title="查看成本"><Button type="text" size="small" icon={<DollarOutlined />} onClick={() => onViewCost(r)} data-dev="装修 > 报价 > 操作 > 查看成本 | view-cost" /></Tooltip>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(r)} data-dev="装修 > 报价 > 操作 > 编辑 | edit" /></Tooltip>
          <Tooltip title="导出"><Button type="text" size="small" icon={<FileTextOutlined />} data-dev="装修 > 报价 > 操作 > 导出 | export" /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete(r.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 报价 > 操作 > 删除 | delete" /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}
