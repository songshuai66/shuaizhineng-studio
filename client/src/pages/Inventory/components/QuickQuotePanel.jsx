import { useState, useEffect, useCallback } from 'react';
import { Card, Input, Select, Table, Button, Tag, message, Space, InputNumber, Pagination } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { getCatStyle } from '../../Products/config/productConstants';
import request from '../../../utils/request';

export default function QuickQuotePanel({ suppliers }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filterCat, setFilterCat] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [subCat, setSubCat] = useState(null);
  const [productPage, setProductPage] = useState(1);
  const [productTotal, setProductTotal] = useState(0);
  const [expandedProducts, setExpandedProducts] = useState(new Set());
  const [variantsCache, setVariantsCache] = useState({});
  const [quoteItems, setQuoteItems] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [saving, setSaving] = useState(false);
  const pageSize = 15;

  useEffect(() => {
    (async () => {
      try {
        const res = await request.get('/product-categories');
        setCategories(res.data?.list || res.data || []);
      } catch { message.error('加载分类失败'); }
    })();
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const params = { page: productPage, pageSize, parent_id: '', status: 1 };
      if (filterCat) params.category_id = filterCat;
      if (subCat) params.category_id = subCat;
      if (searchText) params.keyword = searchText;
      const res = await request.get('/products', { params });
      setProducts(res.data?.list || []);
      setProductTotal(res.data?.total || 0);
    } catch { message.error('加载产品失败'); }
  }, [productPage, filterCat, subCat, searchText]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const subCategories = filterCat
    ? (categories.find(c => c.id === filterCat)?.children || [])
    : [];

  const toggleExpand = async (product) => {
    const next = new Set(expandedProducts);
    if (next.has(product.id)) {
      next.delete(product.id);
      setExpandedProducts(next);
    } else {
      next.add(product.id);
      setExpandedProducts(next);
      if (!variantsCache[product.id] && product.variant_count > 0) {
        try {
          const sRes = await request.get('/products', { params: { parent_id: product.id, status: 1, pageSize: 50 } });
          setVariantsCache(prev => ({ ...prev, [product.id]: sRes.data?.list || [] }));
        } catch { /* 加载失败 */ }
      }
    }
  };

  const addToQuote = (product, variant = null) => {
    const key = variant ? `v_${variant.id}` : `p_${product.id}`;
    if (quoteItems.find(q => q.key === key)) { message.warning('已在报价列表中'); return; }
    const name = variant
      ? `${product.name} ${(() => { try { const a = JSON.parse(variant.variant_attrs || '{}'); return Object.values(a).join('/'); } catch { return ''; } })()}`
      : product.name;
    setQuoteItems(prev => [...prev, {
      key,
      product_id: variant ? variant.id : product.id,
      product_name: name,
      model: variant ? variant.model : product.model,
      unit_price: '',
      existing_id: null,
    }]);
  };

  const removeFromQuote = (key) => setQuoteItems(prev => prev.filter(q => q.key !== key));

  useEffect(() => {
    if (!selectedSupplier) return;
    (async () => {
      try {
        const res = await request.get('/supplier-quotations', { params: { supplier_id: selectedSupplier } });
        const existingMap = {};
        (res.data?.list || []).forEach(q => { existingMap[q.product_id] = q; });
        setQuoteItems(prev => prev.map(item => {
          const existing = existingMap[item.product_id];
          return existing
            ? { ...item, unit_price: existing.unit_price, existing_id: existing.id }
            : { ...item, unit_price: '', existing_id: null };
        }));
      } catch { message.error('加载已有报价失败'); }
    })();
  }, [selectedSupplier]);

  const handleSave = async () => {
    if (!selectedSupplier) { message.warning('请先选择供应商'); return; }
    const items = quoteItems.filter(q => q.unit_price !== '' && Number(q.unit_price) > 0);
    if (items.length === 0) { message.warning('没有可保存的报价'); return; }
    setSaving(true);
    try {
      await request.post('/supplier-quotations/batch', {
        supplier_id: selectedSupplier,
        items: items.map(q => ({ product_id: q.product_id, unit_price: Number(q.unit_price) })),
        quoted_date: new Date().toISOString().slice(0, 10),
      });
      message.success(`成功保存 ${items.length} 条报价`);
      setQuoteItems([]);
    } catch { message.error('保存失败'); }
    setSaving(false);
  };

  const columns = [
    { title: '产品名称', dataIndex: 'product_name', ellipsis: true },
    { title: '型号', dataIndex: 'model', width: 100, align: 'center' },
    { title: '报价单价', dataIndex: 'unit_price', width: 140, align: 'center', render: (v, r) => (
      <InputNumber min={0} precision={2} prefix="¥" value={v || ''}
        style={{ width: '100%' }}
        onChange={val => setQuoteItems(prev => prev.map(q => q.key === r.key ? { ...q, unit_price: val } : q))} />
    )},
    { title: '', width: 40, align: 'center', render: (_, r) => (
      <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removeFromQuote(r.key)} />
    )},
  ];

  return (
    <div style={{ display: 'flex', gap: 12, height: 'calc(100vh - 300px)', minHeight: 500 }}>
      <Card size="small" style={{ width: 360, flexShrink: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', borderRadius: 8 }}
        title={<span style={{ fontSize: 14, fontWeight: 600 }}>产品库</span>} data-dev="供应商报价 > 快速报价 | 产品库">
        <Input placeholder="搜索产品名称/型号..." value={searchText}
          onChange={e => { setSearchText(e.target.value); setProductPage(1); }}
          style={{ marginBottom: 8 }} allowClear />
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
          <Tag color={!filterCat ? 'blue' : 'default'} style={{ cursor: 'pointer' }}
            onClick={() => { setFilterCat(null); setSubCat(null); setProductPage(1); }}>全部</Tag>
          {categories.filter(c => !c.parent_id).slice(0, 8).map(c => (
            <Tag key={c.id} color={filterCat === c.id ? 'blue' : 'default'} style={{ cursor: 'pointer' }}
              onClick={() => { setFilterCat(c.id); setSubCat(null); setProductPage(1); }}>{c.name}</Tag>
          ))}
        </div>
        {subCategories.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
            <Tag color={!subCat ? 'green' : 'default'} style={{ cursor: 'pointer', fontSize: 11 }}
              onClick={() => { setSubCat(null); setProductPage(1); }}>全部子类</Tag>
            {subCategories.map(c => (
              <Tag key={c.id} color={subCat === c.id ? 'green' : 'default'} style={{ cursor: 'pointer', fontSize: 11 }}
                onClick={() => { setSubCat(c.id); setProductPage(1); }}>{c.name}</Tag>
            ))}
          </div>
        )}
        <div style={{ flex: 1, overflow: 'auto' }}>
          {products.map(p => {
            const cs = getCatStyle(p.category_name);
            const Icon = cs.icon;
            const isExpanded = expandedProducts.has(p.id);
            const variants = variantsCache[p.id] || [];
            return (
              <div key={p.id} style={{ border: '1px solid #f0f0f0', borderRadius: 6, marginBottom: 6, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 8px', background: '#fafafa', cursor: 'pointer' }}
                  onClick={() => p.variant_count > 0 ? toggleExpand(p) : addToQuote(p)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                    <div style={{ width: 24, height: 24, borderRadius: 4, background: cs.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cs.color, fontSize: 12, flexShrink: 0 }}>
                      <Icon />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                      <div style={{ fontSize: 10, color: '#888' }}>{p.model || ''}{p.variant_count > 0 ? ` · ${p.variant_count} 规格` : ''}</div>
                    </div>
                  </div>
                  <Button size="small" type="primary" icon={<PlusOutlined />} style={{ fontSize: 11, flexShrink: 0, marginLeft: 8 }}
                    onClick={e => { e.stopPropagation(); addToQuote(p); }}>加入报价</Button>
                </div>
                {isExpanded && variants.length > 0 && (
                  <div style={{ padding: '4px 8px 4px 30px', borderTop: '1px solid #f0f0f0', background: '#fff' }}>
                    {variants.map(v => (
                      <div key={v.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '3px 0', fontSize: 11 }}>
                        <span>
                          {(() => { try { const a = JSON.parse(v.variant_attrs || '{}'); return Object.values(a).join(' / '); } catch { return ''; } })()}
                          <span style={{ color: '#888', fontSize: 10, marginLeft: 6 }}>{v.model}</span>
                        </span>
                        <Button size="small" type="link" icon={<PlusOutlined />} style={{ fontSize: 10, padding: 0 }}
                          onClick={e => { e.stopPropagation(); addToQuote(p, v); }}>报价</Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <Pagination size="small" current={productPage} pageSize={pageSize} total={productTotal}
          onChange={p => setProductPage(p)} style={{ textAlign: 'center', marginTop: 8 }} showSizeChanger={false} />
      </Card>

      <Card size="small" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 8 }}
        title={<span style={{ fontSize: 14, fontWeight: 600 }}>报价工作区</span>}
        data-dev="供应商报价 > 快速报价 | 工作区"
        extra={
          <Space>
            <Select showSearch optionFilterProp="label" value={selectedSupplier}
              onChange={v => setSelectedSupplier(v)}
              options={suppliers.map(s => ({ label: s.name, value: s.id }))}
              placeholder="选择供应商" style={{ width: 160 }} />
            <Button type="primary" loading={saving} onClick={handleSave} disabled={quoteItems.length === 0 || !selectedSupplier} data-dev="供应商报价 > 快速报价 | 保存报价">
              保存报价
            </Button>
          </Space>
        }>
        <Table dataSource={quoteItems} columns={columns} rowKey="key" size="small" pagination={false}
          locale={{ emptyText: '从左侧产品库选择要报价的产品' }}
          rowClassName={(r) => r.unit_price !== '' && Number(r.unit_price) > 0 ? 'quote-row-filled' : ''} />
        <style>{'.quote-row-filled td { background: #f6ffed !important; }'}</style>
      </Card>
    </div>
  );
}
