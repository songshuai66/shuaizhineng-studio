import { Card, Divider } from 'antd';

export default function QuoteSummaryCard({ subtotal, cost, fees = [], mode, packagePrice = 0, upgradeSurcharge = 0 }) {
  const feeTotal = fees.reduce((sum, f) => {
    if (f.fee_type === 'fixed') return sum + (f.fee_value || 0);
    return sum + subtotal * (f.fee_value || 0) / 100;
  }, 0);

  const totalSell = mode === '套餐'
    ? packagePrice + upgradeSurcharge + subtotal + feeTotal
    : subtotal + feeTotal;

  return (
    <Card title="报价汇总" style={{ borderRadius: 14, marginBottom: 16 }}>
      <RowItem label="施工小计" value={subtotal} />
      <RowItem label="预估成本" value={cost} color="#34c759" />
      {fees.map((f, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, color: '#86868b', fontSize: 13 }}>
          <span>{f.fee_name || '未命名费用'}</span>
          <span>{f.fee_type === 'fixed' ? `¥${(f.fee_value || 0).toLocaleString()}` : `${f.fee_value || 0}%`}</span>
        </div>
      ))}
      {mode === '套餐' && (
        <>
          <RowItem label="套餐基础价" value={packagePrice} />
          {upgradeSurcharge > 0 && <RowItem label="升级加价" value={upgradeSurcharge} color="#007AFF" />}
        </>
      )}
      <Divider style={{ margin: '8px 0' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 700 }}>
        <span>对外报价</span>
        <span style={{ color: '#ff9500' }}>¥{totalSell.toLocaleString()}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 14, fontWeight: 600 }}>
        <span>预估利润</span>
        <span style={{ color: totalSell - cost >= 0 ? '#34c759' : '#ff3b30' }}>
          ¥{(totalSell - cost).toLocaleString()}
        </span>
      </div>
    </Card>
  );
}

function RowItem({ label, value, color = '#333' }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
      <span>{label}</span>
      <span style={{ color }}>¥{(value || 0).toLocaleString()}</span>
    </div>
  );
}
