import React from 'react';
import { Tag, Button, Tooltip } from 'antd';
import { EditOutlined, StopOutlined, SafetyCertificateOutlined } from '@ant-design/icons';

const STATUS_COLORS = { draft: 'default', issued: 'blue', mailed: 'cyan', signed: 'green', voided: 'red', pending: 'default', verified: 'green', cancelled: 'red' };
const STATUS_LABELS = { draft: '草稿', issued: '已开票', mailed: '已邮寄', signed: '已签收', voided: '已作废', pending: '待认证', verified: '已认证', cancelled: '已作废' };

export default function useInvoiceColumns({ onEdit, onVoid, onVerify }) {
  const salesColumns = React.useMemo(() => [
    {
      title: <span data-dev="发票管理 > 开票列表 > 发票号 | invoice_no">发票号</span>,
      dataIndex: 'invoice_no', width: 150, render: (v) => v ? <span style={{ fontFamily: 'monospace' }}>{v}</span> : '-',
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 客户 | customer_name">客户</span>,
      dataIndex: 'customer_name', width: 140, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 项目 | project_name">项目</span>,
      dataIndex: 'project_name', width: 140, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 发票类别 | invoice_category">发票类别</span>,
      dataIndex: 'invoice_category', width: 100, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 金额 | amount">金额</span>,
      dataIndex: 'amount', width: 110, align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 税额 | tax_amount">税额</span>,
      dataIndex: 'tax_amount', width: 100, align: 'center',
      render: (v) => <span>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 价税合计 | total_amount">价税合计</span>,
      dataIndex: 'total_amount', width: 120, align: 'center',
      render: (v) => <span style={{ color: '#1677ff', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 开票日期 | invoice_date">开票日期</span>,
      dataIndex: 'invoice_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 状态 | status">状态</span>,
      dataIndex: 'status', width: 90, align: 'center',
      render: (v) => <Tag color={STATUS_COLORS[v] || 'default'}>{STATUS_LABELS[v] || v || '-'}</Tag>,
    },
    {
      title: <span data-dev="发票管理 > 开票列表 > 操作 | action">操作</span>,
      key: 'action', width: 120, fixed: 'right', align: 'center',
      render: (_, record) => (
        <>
          {record.status !== 'voided' && (
            <>
              <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />}
                onClick={() => onEdit?.(record)} data-dev="发票管理 > 操作 | 编辑开票" /></Tooltip>
              <Tooltip title="作废"><Button type="text" size="small" icon={<StopOutlined />}
                onClick={() => onVoid?.(record)} data-dev="发票管理 > 操作 | 作废开票" /></Tooltip>
            </>
          )}
          {record.status === 'voided' && <span style={{ color: '#999' }}>已作废</span>}
        </>
      ),
    },
  ], [onEdit, onVoid]);

  const purchaseColumns = React.useMemo(() => [
    {
      title: <span data-dev="发票管理 > 收票列表 > 发票号 | invoice_no">发票号</span>,
      dataIndex: 'invoice_no', width: 150, render: (v) => v ? <span style={{ fontFamily: 'monospace' }}>{v}</span> : '-',
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 供应商 | supplier_name">供应商</span>,
      dataIndex: 'supplier_name', width: 140, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 项目 | project_name">项目</span>,
      dataIndex: 'project_name', width: 140, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 发票类别 | invoice_category">发票类别</span>,
      dataIndex: 'invoice_category', width: 100, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 金额 | amount">金额</span>,
      dataIndex: 'amount', width: 110, align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 税额 | tax_amount">税额</span>,
      dataIndex: 'tax_amount', width: 100, align: 'center',
      render: (v) => <span>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 价税合计 | total_amount">价税合计</span>,
      dataIndex: 'total_amount', width: 120, align: 'center',
      render: (v) => <span style={{ color: '#1677ff', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 开票日期 | invoice_date">开票日期</span>,
      dataIndex: 'invoice_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 状态 | status">状态</span>,
      dataIndex: 'status', width: 90, align: 'center',
      render: (v) => <Tag color={STATUS_COLORS[v] || 'default'}>{STATUS_LABELS[v] || v || '-'}</Tag>,
    },
    {
      title: <span data-dev="发票管理 > 收票列表 > 操作 | action">操作</span>,
      key: 'action', width: 120, fixed: 'right', align: 'center',
      render: (_, record) => (
        <>
          <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />}
            onClick={() => onEdit?.(record)} data-dev="发票管理 > 操作 | 编辑收票" /></Tooltip>
          {record.status === 'pending' && (
            <Tooltip title="认证"><Button type="text" size="small" icon={<SafetyCertificateOutlined />}
              onClick={() => onVerify?.(record)} data-dev="发票管理 > 操作 | 认证收票" /></Tooltip>
          )}
        </>
      ),
    },
  ], [onEdit, onVerify]);

  const poolColumns = React.useMemo(() => [
    {
      title: <span data-dev="发票池 > 列表 > 发票号 | invoice_no">发票号</span>,
      dataIndex: 'invoice_no', width: 150, render: (v) => v ? <span style={{ fontFamily: 'monospace' }}>{v}</span> : '-',
    },
    {
      title: <span data-dev="发票池 > 列表 > 类型 | invoice_type">发票类型</span>,
      dataIndex: 'invoice_type', width: 80, align: 'center',
      render: (v) => <Tag color={v === 'sales' ? 'blue' : 'orange'}>{v === 'sales' ? '销售' : '采购'}</Tag>,
    },
    {
      title: <span data-dev="发票池 > 列表 > 对方 | party">对方</span>,
      dataIndex: 'customer_name', width: 140, ellipsis: true,
      render: (v, r) => r.customer_name || r.supplier_name || '-',
    },
    {
      title: <span data-dev="发票池 > 列表 > 项目 | project_name">项目</span>,
      dataIndex: 'project_name', width: 140, ellipsis: true, render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票池 > 列表 > 发票类别 | invoice_category">发票类别</span>,
      dataIndex: 'invoice_category', width: 100, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票池 > 列表 > 金额 | amount">金额</span>,
      dataIndex: 'amount', width: 110, align: 'center',
      render: (v) => <span style={{ fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票池 > 列表 > 税额 | tax_amount">税额</span>,
      dataIndex: 'tax_amount', width: 100, align: 'center',
      render: (v) => <span>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票池 > 列表 > 价税合计 | total_amount">价税合计</span>,
      dataIndex: 'total_amount', width: 120, align: 'center',
      render: (v) => <span style={{ color: '#1677ff', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span>,
    },
    {
      title: <span data-dev="发票池 > 列表 > 开票日期 | invoice_date">开票日期</span>,
      dataIndex: 'invoice_date', width: 110, align: 'center', render: (v) => v || '-',
    },
    {
      title: <span data-dev="发票池 > 列表 > 状态 | status">状态</span>,
      dataIndex: 'status', width: 90, align: 'center',
      render: (v) => <Tag color={STATUS_COLORS[v] || 'default'}>{STATUS_LABELS[v] || v || '-'}</Tag>,
    },
  ], []);

  return { salesColumns, purchaseColumns, poolColumns };
}
