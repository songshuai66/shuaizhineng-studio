import { useState, useEffect } from 'react';
import { Card, Radio, Descriptions, Spin } from 'antd';
import request from '../../../utils/request';

export default function PackageSelector({ value, onChange }) {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    request.get('/renovation-packages', { params: { pageSize: 100, status: 1 } })
      .then(res => { setPackages((res.data?.list || [])); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spin />;

  const selected = packages.find(p => p.id === value);

  return (
    <div>
      <Radio.Group value={value} onChange={e => onChange(e.target.value)} style={{ width: '100%', marginBottom: 16 }}>
        {packages.map(pkg => (
          <Radio.Button key={pkg.id} value={pkg.id} style={{ height: 'auto', padding: '8px 12px', marginBottom: 8, marginRight: 8 }}>
            <div style={{ fontWeight: 600 }}>{pkg.name}</div>
            <div style={{ fontSize: 18, color: '#34c759' }}>¥{pkg.price_per_sqm}/㎡</div>
          </Radio.Button>
        ))}
      </Radio.Group>

      {selected && (
        <Card size="small" title="套餐详情" style={{ borderRadius: 14 }}>
          <Descriptions column={2} size="small">
            <Descriptions.Item label="单价">¥{selected.price_per_sqm}/㎡</Descriptions.Item>
            <Descriptions.Item label="最小面积">{selected.min_area}㎡</Descriptions.Item>
            <Descriptions.Item label="工期">{selected.duration_days || '-'}天</Descriptions.Item>
            <Descriptions.Item label="风格">{selected.style || '-'}</Descriptions.Item>
          </Descriptions>
          {selected.excludes && <p style={{ color: '#ff3b30', fontSize: 12 }}>不含：{selected.excludes}</p>}
          {selected.craft_description && <div style={{ fontSize: 12, marginTop: 8, whiteSpace: 'pre-wrap' }}>{selected.craft_description}</div>}
        </Card>
      )}
    </div>
  );
}
