import { Tag, Tooltip, Badge, Button, Space, Popconfirm, Modal, Input } from 'antd';
import { EyeOutlined, EditOutlined, CheckCircleOutlined, CloseCircleOutlined, RollbackOutlined, DeleteOutlined, FileImageOutlined } from '@ant-design/icons';

const APPROVAL_COLORS = { '待审批': 'orange', '已通过': 'green', '已驳回': 'red', '已撤回': 'default' };
const PAYMENT_COLORS = { '未付款': 'default', '部分付款': 'processing', '已付款': 'green' };
const CATEGORY_COLORS = { '人工费': 'blue', '材料费': 'orange', '设备采购': 'purple', '运输费': 'cyan', '外包费': 'geekblue', '差旅费': 'magenta', '其他': 'default' };

export default function useExpenseColumns({ handleApprove, handleWithdraw, handleDelete, openEdit, fetchDetail }) {
  const columns = [
    {
      title: '状态', dataIndex: 'approval_status', width: 80, align: 'center', fixed: 'left',
      render: v => <Tag color={APPROVAL_COLORS[v]} data-dev="项目支出 > 列表 > 审批状态 | approval_status">{v}</Tag>,
    },
    { title: '类别', dataIndex: 'expense_category', width: 90, align: 'center', render: v => <Tag color={CATEGORY_COLORS[v]} data-dev="项目支出 > 列表 > 类别 | expense_category">{v}</Tag> },
    { title: '支出名称', dataIndex: 'expense_name', ellipsis: true, width: 160, align: 'center', render: v => <span data-dev="项目支出 > 列表 > 支出名称 | expense_name">{v}</span> },
    {
      title: '金额', dataIndex: 'amount', width: 110, align: 'center',
      render: (v, r) => (
        <div data-dev="项目支出 > 列表 > 金额 | amount">
          <span style={{ fontWeight: 600 }}>¥{Number(v).toLocaleString()}</span>
          {r.tax_amount > 0 && <div style={{ fontSize: 11, color: '#999' }}>税: ¥{Number(r.tax_amount).toFixed(2)}</div>}
        </div>
      ),
    },
    { title: '项目', dataIndex: 'project_name', width: 150, ellipsis: true, align: 'center', render: v => <span data-dev="项目支出 > 列表 > 项目 | project_name">{v}</span> },
    { title: '节点', dataIndex: 'node_name', width: 100, ellipsis: true, align: 'center', render: v => <span data-dev="项目支出 > 列表 > 节点 | node_name">{v || '-'}</span> },
    {
      title: '供应商', dataIndex: 'supplier_name', width: 120, ellipsis: true, align: 'center',
      render: v => <span data-dev="项目支出 > 列表 > 供应商 | supplier_name">{v || '-'}</span>,
    },
    {
      title: '付款', dataIndex: 'payment_status', width: 80, align: 'center',
      render: v => <Tag color={PAYMENT_COLORS[v]} data-dev="项目支出 > 列表 > 付款状态 | payment_status">{v}</Tag>,
    },
    {
      title: 'OCR', dataIndex: 'ocr_status', width: 70, align: 'center',
      render: (v, r) => v === '已识别'
        ? <Tooltip title={`置信度 ${(r.ocr_confidence * 100).toFixed(0)}%`}><Tag color="green" data-dev="项目支出 > 列表 > OCR状态 | ocr_status">已识别</Tag></Tooltip>
        : <Tag data-dev="项目支出 > 列表 > OCR状态 | ocr_status">未识别</Tag>,
    },
    {
      title: '凭证', dataIndex: 'voucher_count', width: 60, align: 'center',
      render: v => v > 0 ? <Badge count={v} size="small"><FileImageOutlined style={{ fontSize: 18 }} /></Badge> : '-',
    },
    { title: '日期', dataIndex: 'expense_on', width: 100, align: 'center', render: v => <span data-dev="项目支出 > 列表 > 日期 | expense_on">{v}</span> },
    {
      title: '操作', width: 160, align: 'center', fixed: 'right',
      render: (_, r) => (
        <Space size={0}>
          <Tooltip title="查看详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => fetchDetail(r.id)} /></Tooltip>
          {r.approval_status === '待审批' && (<>
            <Tooltip title="审批通过"><Button type="text" size="small" style={{ color: '#52c41a' }} icon={<CheckCircleOutlined />} onClick={() => handleApprove(r.id, 'approve')} /></Tooltip>
            <Tooltip title="驳回"><Button type="text" size="small" danger icon={<CloseCircleOutlined />}
              onClick={() => {
                let reason = '';
                Modal.confirm({
                  title: '驳回原因',
                  content: <Input.TextArea rows={3} placeholder="请输入驳回原因" onChange={e => { reason = e.target.value; }} />,
                  onOk: () => handleApprove(r.id, 'reject', reason),
                });
              }} /></Tooltip>
          </>)}
          {r.approval_status === '已驳回' && (
            <Tooltip title="撤回"><Button type="text" size="small" icon={<RollbackOutlined />} onClick={() => handleWithdraw(r.id)} /></Tooltip>
          )}
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} /></Tooltip>
          <Popconfirm title="删除此支出？" onConfirm={() => handleDelete(r.id)}>
            <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];
  return { columns, APPROVAL_COLORS, PAYMENT_COLORS, CATEGORY_COLORS };
}
