import { useState, useEffect } from 'react';
import { Card, Switch, Space, Tag, Spin } from 'antd';
import request from '../../../utils/request';

export default function UpgradeSelector({ packageId, value = [], onChange }) {
  const [upgrades, setUpgrades] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!packageId) { setUpgrades([]); return; }
    setLoading(true);
    request.get(`/renovation-packages/${packageId}`)
      .then(res => { setUpgrades((res.data?.upgrades || [])); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [packageId]);

  if (!packageId || loading) return <Spin />;
  if (upgrades.length === 0) return null;

  const toggleUpgrade = (upgradeId) => {
    const exists = value.includes(upgradeId);
    onChange(exists ? value.filter(id => id !== upgradeId) : [...value, upgradeId]);
  };

  return (
    <Card size="small" title="可选升级" style={{ borderRadius: 14, marginTop: 16 }}>
      {upgrades.map(up => (
        <div key={up.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
          <div>
            <div style={{ fontWeight: 500 }}>{up.item_name}</div>
            <div style={{ fontSize: 12, color: '#86868b' }}>{up.description}</div>
            <Space size={4} style={{ marginTop: 4 }}>
              {up.material_surcharge > 0 && <Tag color="orange">材料 +¥{up.material_surcharge}/㎡</Tag>}
              {up.labor_surcharge > 0 && <Tag color="blue">工费 +¥{up.labor_surcharge}/㎡</Tag>}
            </Space>
          </div>
          <Switch checked={value.includes(up.id)} onChange={() => toggleUpgrade(up.id)} />
        </div>
      ))}
    </Card>
  );
}
