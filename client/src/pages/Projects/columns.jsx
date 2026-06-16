import { Space, Tag, Progress, Button, Popconfirm, Typography, Dropdown, Tooltip } from 'antd';
import { EyeOutlined, EditOutlined, ToolOutlined, DollarOutlined, FileSearchOutlined, DeleteOutlined, CaretDownOutlined } from '@ant-design/icons';

const { Text } = Typography;

export default function buildColumns({
  nodeMap, customers, users, configMap, statusColors, statuses,
  getSortOrder, changeProjectStatus,
  openExpense, openInspection, openDetail, onEdit, onDelete, onOpenTicket,
}) {
  return [
    {
      title: '项目编号', dataIndex: 'project_no', width: 130, sorter: true,
      sortOrder: getSortOrder('project_no'),
      render: v => <Text type="secondary" data-dev="项目列表 > 列表 > 项目编号 | project_no">{v}</Text>,
    },
    {
      title: '项目名称', dataIndex: 'name', width: 200, sorter: true,
      sortOrder: getSortOrder('name'),
      render: (v, r) => {
        const nodes = nodeMap[r.id] || [];
        const done = nodes.filter(n => n.status === '已完成').length;
        return (
          <div>
            <Text strong data-dev="项目列表 > 列表 > 项目名称 | name" ellipsis style={{ maxWidth: 180, display: 'block' }}>{v}</Text>
            {nodes.length > 0 && <Progress percent={Math.round(done / nodes.length * 100)} size="small" showInfo={false} strokeColor={done === nodes.length ? '#52c41a' : '#007AFF'} style={{ marginTop: 2, marginBottom: 0 }} />}
          </div>
        );
      },
    },
    {
      title: '客户', dataIndex: 'customer_id', width: 90,
      render: v => {
        const c = customers.find(x => x.id === v);
        return <span data-dev="项目列表 > 列表 > 客户 | customer_id">{c?.name || '-'}</span>;
      },
    },
    {
      title: '项目类别', dataIndex: 'business_line', width: 100, sorter: true,
      sortOrder: getSortOrder('business_line'),
      render: v => v ? <Tag color={configMap[v]?.color} data-dev="项目列表 > 列表 > 项目类别 | business_line">{v}</Tag> : '-',
    },
    {
      title: '当前阶段', dataIndex: 'current_stage', width: 110,
      render: v => v ? <Tag color="blue" data-dev="项目列表 > 列表 > 当前阶段 | current_stage">{v}</Tag> : '-',
    },
    {
      title: '状态', dataIndex: 'status', width: 100, sorter: true,
      sortOrder: getSortOrder('status'),
      render: (v, r) => {
        const ds = r.display_status || v;
        return (
        <Dropdown menu={{
          items: statuses.filter(s => s !== ds).map(s => ({
            key: s,
            label: <span><Tag color={statusColors[s]} style={{ marginRight: 4 }}>{s}</Tag>移动到此</span>,
            onClick: () => changeProjectStatus(r.id, s),
          })),
        }} trigger={['click']}>
          <Tag color={statusColors[ds] || 'default'} style={{ cursor: 'pointer' }} data-dev="项目列表 > 列表 > 状态 | status">{ds} <CaretDownOutlined style={{ fontSize: 10, marginLeft: 2 }} /></Tag>
        </Dropdown>
        );
      },
    },
    {
      title: '合同金额', dataIndex: 'contract_price', width: 110, sorter: true,
      sortOrder: getSortOrder('contract_price'),
      render: v => v ? <span data-dev="项目列表 > 列表 > 合同金额 | contract_price">¥{Number(v).toLocaleString()}</span> : '-',
    },
    {
      title: '总成本', dataIndex: 'total_cost', width: 100, sorter: true,
      sortOrder: getSortOrder('total_cost'),
      render: v => v ? <span data-dev="项目列表 > 列表 > 总成本 | total_cost">¥{Number(v).toLocaleString()}</span> : '-',
    },
    {
      title: '利润', key: 'profit', width: 100, sorter: true,
      sortOrder: getSortOrder('profit'),
      render: (_, r) => {
        const p = (Number(r.contract_price) || 0) - (Number(r.total_cost) || 0);
        return <span style={{ color: p >= 0 ? '#52c41a' : '#ff4d4f', fontWeight: 500 }} data-dev="项目列表 > 列表 > 利润 | profit">¥{p.toLocaleString()}</span>;
      },
    },
    {
      title: '利润率', key: 'profit_margin', width: 80, sorter: true,
      sortOrder: getSortOrder('profit_margin'),
      render: (_, r) => {
        const amt = Number(r.contract_price) || 0;
        const cost = Number(r.total_cost) || 0;
        const pct = amt > 0 ? Math.round((amt - cost) / amt * 100) : 0;
        return <span style={{ color: pct >= 0 ? '#52c41a' : '#ff4d4f' }} data-dev="项目列表 > 列表 > 利润率 | profit_margin">{pct}%</span>;
      },
    },
    {
      title: '项目经理', dataIndex: 'manager_id', width: 90,
      render: v => {
        const u = users.find(x => x.id === v);
        return <span data-dev="项目列表 > 列表 > 项目经理 | manager_id">{u?.display_name || u?.username || '-'}</span>;
      },
    },
    {
      title: '开始日期', dataIndex: 'start_on', width: 100, sorter: true,
      sortOrder: getSortOrder('start_on'),
      render: v => v ? <span data-dev="项目列表 > 列表 > 开始日期 | start_on">{v}</span> : '-',
    },
    {
      title: '预计完工', dataIndex: 'expected_end_on', width: 100, sorter: true,
      sortOrder: getSortOrder('expected_end_on'),
      render: v => v ? <span data-dev="项目列表 > 列表 > 预计完工 | expected_end_on">{v}</span> : '-',
    },
    {
      title: '操作', width: 210, align: 'center',
      render: (_, r) => (
        <Space size={0}>
          <Tooltip title="添加支出"><Button type="text" size="small" icon={<DollarOutlined />} onClick={() => openExpense(r)} /></Tooltip>
          <Tooltip title="添加巡检"><Button type="text" size="small" icon={<FileSearchOutlined />} onClick={() => openInspection(r)} /></Tooltip>
          <Tooltip title="查看详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => openDetail(r)} /></Tooltip>
          {r.status === '已验收' && (
            <Tooltip title="创建售后工单"><Button type="text" size="small" icon={<ToolOutlined />} onClick={() => onOpenTicket?.(r)} /></Tooltip>
          )}
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(r)} /></Tooltip>
          <Popconfirm title="确定删除？" onConfirm={() => onDelete(r.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}
