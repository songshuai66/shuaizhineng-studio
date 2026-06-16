import { useState, useMemo, useCallback } from 'react';
import { Tag, Switch } from 'antd';
import renderProductName from './ProductNameColumn';
import renderActions from './ProductActionColumn';

export function useProductColumns({
  categories, brands, filterStatus,
  handleStatusChange, handleBatchHardDeleteByIds, handleDelete,
  setFormModal, renderVariantAttrs,
  onQuoteClick, parentNameMap,
}) {
  const [columnVisibility, setColumnVisibility] = useState(() => {
    try {
      const saved = localStorage.getItem('productListColumns');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });
  const toggleColumn = useCallback((key) => {
    setColumnVisibility(v => {
      const next = { ...v, [key]: !v[key] };
      localStorage.setItem('productListColumns', JSON.stringify(next));
      return next;
    });
  }, []);
  const columnMeta = [
    { key: 'barcode', label: '内部条码' },
    { key: 'model', label: '型号' },
    { key: 'brand', label: '品牌' },
    { key: 'category', label: '类别' },
    { key: 'unit', label: '单位' },
    { key: 'retail_price', label: '官方价' },
    { key: 'cost_price', label: '成本价' },
    { key: 'sale_price', label: '零售价' },
    { key: 'platforms', label: '兼容平台' },
    { key: 'communication_protocol', label: '通讯协议' },
    { key: 'market_price', label: '市场基准价' },
    { key: 'description', label: '描述' },
    { key: 'external_code', label: '外部编码' },
    { key: 'supplier_quote', label: '供应商报价' },
  ];
  const isColumnVisible = (key) => columnVisibility[key] !== false;

  const allColumns = [
    {
      title: '产品名称/规格', dataIndex: 'name', width: 260, ellipsis: true,
      onHeaderCell: () => ({ style: { textAlign: 'left' } }),
      render: (v, r) => renderProductName(v, r, renderVariantAttrs, parentNameMap),
    },
    {
      title: '内部条码', dataIndex: 'internal_barcode', width: 130, align: 'center', _colKey: 'barcode',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v ? <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{v}</span> : <span style={{ color: '#c7c7cc' }}>-</span>;
      },
    },
    {
      title: '品牌', dataIndex: 'brand_name', width: 72, align: 'center', _colKey: 'brand',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || brands.find(b => b.id === r.brand_id)?.name || '-';
      },
    },
    {
      title: '兼容平台', dataIndex: 'platform_names', width: 140, align: 'center', _colKey: 'platforms',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        if (!v) return <span style={{ color: '#c7c7cc' }}>-</span>;
        const names = String(v).split(',').filter(Boolean);
        return (
          <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
            {names.map(n => <Tag key={n} color="blue" style={{ fontSize: 10, margin: 0 }}>{n}</Tag>)}
          </div>
        );
      },
    },
    {
      title: '通讯协议', dataIndex: 'communication_protocol', width: 80, align: 'center', _colKey: 'communication_protocol',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || <span style={{ color: '#c7c7cc' }}>-</span>;
      },
    },
    {
      title: '类别', dataIndex: 'category_names', width: 120, align: 'center', _colKey: 'category',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        const names = (v || '').split(',').filter(Boolean);
        if (names.length <= 1) return <span>{names[0] || categories.find(c => c.id === r.category_id)?.name || '-'}</span>;
        return (
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'center' }}>
            {names.map((n, i) => (
              <Tag key={i} color="geekblue" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>{n}</Tag>
            ))}
          </span>
        );
      },
    },
    {
      title: '型号', dataIndex: 'model', width: 100, align: 'center', _colKey: 'model', ellipsis: true,
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || '-';
      },
    },
    {
      title: '单位', dataIndex: 'unit', width: 48, align: 'center', _colKey: 'unit',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || '-';
      },
    },
    {
      title: '描述', dataIndex: 'description', width: 120, align: 'left', _colKey: 'description',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || '-';
      },
      ellipsis: true,
    },
    {
      title: '成本价', dataIndex: 'cost_price', width: 80, align: 'center', _colKey: 'cost_price',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v != null ? `¥${Number(v).toFixed(2)}` : '-';
      },
    },
    {
      title: '官方价', dataIndex: 'retail_price', width: 80, align: 'center', _colKey: 'retail_price',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v != null ? `¥${Number(v).toFixed(2)}` : '-';
      },
    },
    {
      title: '零售价', dataIndex: 'sale_price', width: 85, align: 'center', _colKey: 'sale_price',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v != null ? `¥${Number(v).toFixed(2)}` : '-';
      },
    },
    {
      title: '市场基准价', dataIndex: 'market_price', width: 100, align: 'center', _colKey: 'market_price',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v != null ? `¥${Number(v).toFixed(2)}` : '-';
      },
    },
    {
      title: '供应商报价', dataIndex: 'min_supplier_price', width: 120, align: 'center', _colKey: 'supplier_quote',
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        if (v != null && v > 0) {
          return (
            <div style={{ cursor: 'pointer' }} onClick={() => onQuoteClick?.(r)}>
              <div style={{ fontWeight: 700, color: '#1677ff', fontSize: 14 }}>¥{Number(v).toFixed(2)}</div>
              <Tag color="green" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>{r.supplier_quote_count || 0} 家报价</Tag>
            </div>
          );
        }
        return <span style={{ color: '#c7c7cc', fontSize: 12 }}>暂无报价</span>;
      },
    },
    {
      title: '外部编码', dataIndex: 'external_code', width: 90, align: 'center', _colKey: 'external_code', ellipsis: true,
      render: (v, r) => {
        if (r._rowType === 'group') return null;
        return v || '-';
      },
    },
    {
      title: '状态', dataIndex: 'status', width: 60, align: 'center',
      render: (v, r) => {
        if (filterStatus === 2) {
          return <Tag color="red" style={{ fontSize: 11 }}>已删除</Tag>;
        }
        return (
          <Switch size="small" checked={v === 1} onChange={(checked) => handleStatusChange(r.id, checked ? 1 : 0, r._rowType, r.parent_id)} />
        );
      },
    },
    {
      title: '操作', width: 130, align: 'center', fixed: 'right',
      render: (_, r) => renderActions(r, { filterStatus, handleStatusChange, handleBatchHardDeleteByIds, handleDelete, setFormModal }),
    },
  ];

  const columns = useMemo(() => allColumns.filter(c => {
    if (!c._colKey) return true;
    return columnVisibility[c._colKey] !== false;
  }), [columnVisibility, filterStatus, categories, brands, parentNameMap]);

  return { columns, columnVisibility, toggleColumn, columnMeta, isColumnVisible };
}
