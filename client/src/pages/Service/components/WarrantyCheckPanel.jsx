import { Descriptions, Tag, Spin } from 'antd';
import { useState, useEffect } from 'react';
import request from '../../../utils/request';

export default function WarrantyCheckPanel({ productId, projectId }) {
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState(null);
  const [product, setProduct] = useState(null);
  const [projectSupplier, setProjectSupplier] = useState(null);

  useEffect(() => {
    if (!productId && !projectId) return;
    setLoading(true);
    const requests = [];
    if (productId) {
      requests.push(request.get('/product-warranties', { params: { product_id: productId } }));
      requests.push(request.get(`/products/${productId}`).catch(() => null));
    } else {
      requests.push(Promise.resolve(null));
      requests.push(Promise.resolve(null));
    }
    // 查采购单中的供货供应商
    if (projectId) {
      requests.push(request.get(`/product-warranties/project/${projectId}`).catch(() => null));
    } else {
      requests.push(Promise.resolve(null));
    }
    Promise.all(requests)
      .then(([warrantyRes, productRes, projectWarrantyRes]) => {
        const warranties = warrantyRes?.data || [];
        const prod = productRes?.data || null;
        const projectItems = projectWarrantyRes?.data || [];
        const matched = productId ? projectItems.find(p => p.product_id === productId) : null;
        setInfo(Array.isArray(warranties) ? warranties : []);
        setProduct(prod);
        setProjectSupplier(matched?.default_supplier_name || null);
      })
      .catch(() => { setInfo([]); setProduct(null); setProjectSupplier(null); })
      .finally(() => setLoading(false));
  }, [productId, projectId]);

  if (!productId && !projectId) return <div style={{ color: '#86868b', fontSize: 13 }}>选择产品和项目后自动查询质保信息</div>;
  if (loading) return <Spin size="small" />;

  const warranties = Array.isArray(info) ? info : [];
  const mfrWarranty = warranties.find(w => w.warranty_type === 'manufacturer');
  const ourWarranty = warranties.find(w => w.warranty_type === 'ours');

  // 优先厂家质保，否则我方质保（默认）
  const effectiveType = mfrWarranty ? 'manufacturer' : 'ours';
  const effectiveRecord = mfrWarranty || ourWarranty;
  const effectiveMonths = effectiveRecord?.warranty_period_months || product?.warranty_months || null;

  // 供应商：优先取项目采购单中的，其次取质保记录中的
  const supplierName = projectSupplier || mfrWarranty?.supplier_name || ourWarranty?.supplier_name || null;

  return (
    <Descriptions size="small" column={2} bordered style={{ marginTop: 8 }}>
      <Descriptions.Item label="厂家质保">
        {mfrWarranty ? (
          <Tag color="blue">{mfrWarranty.warranty_period_months}个月</Tag>
        ) : <span style={{ color: '#86868b' }}>未填写</span>}
      </Descriptions.Item>
      <Descriptions.Item label="我方质保">
        {ourWarranty ? (
          <Tag color="green">{ourWarranty.warranty_period_months}个月 ({ourWarranty.warranty_category})</Tag>
        ) : effectiveType === 'ours' ? (
          <Tag color="orange">默认我方 (按分类)</Tag>
        ) : <span style={{ color: '#86868b' }}>—</span>}
      </Descriptions.Item>
      <Descriptions.Item label="有效质保" span={2}>
        <Tag color={effectiveType === 'manufacturer' ? 'blue' : 'green'}>
          {effectiveType === 'manufacturer' ? '厂家质保' : '我方质保'}
          {effectiveMonths ? ` · ${effectiveMonths}个月` : ''}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="供货供应商" span={2}>
        {supplierName ? (
          <Tag color="blue">{supplierName}{projectSupplier ? ' (项目采购单)' : ''}</Tag>
        ) : (
          <span style={{ color: '#86868b' }}>未关联供应商（我方质保产品请补充供应商信息方便后期对接）</span>
        )}
      </Descriptions.Item>
    </Descriptions>
  );
}
