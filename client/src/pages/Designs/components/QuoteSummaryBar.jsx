import { Button, Space, Typography } from 'antd';
import { ExportOutlined } from '@ant-design/icons';

const { Text } = Typography;

const QuoteSummaryBar = ({
  hardwareSubtotal,
  discountedHardware,
  installTotal,
  feeTotal,
  giftItems,
  finalTotal,
  discountMode,
  discountPercent,
  saving,
  installFeeMode,
  onAdjustDiscount,
  onSave,
  onExport,
}) => {
  const showDiscounted = (discountMode === 'unified' && discountPercent !== 100) || discountMode === 'individual';
  const showInstall = installFeeMode === 'independent' && installTotal > 0;

  return (
    <div
      style={{
        borderTop: '1px solid #f0f0f0',
        padding: '10px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: '#fff',
      }}
      data-dev="智能报价 > 底部汇总 | quote_summary"
    >
      <Space size={20}>
        <Text type="secondary">
          硬件小计：
          <Text strong style={{ textDecoration: showDiscounted ? 'line-through' : 'none' }}>
            ¥{hardwareSubtotal.toFixed(2)}
          </Text>
        </Text>
        {showDiscounted && (
          <Text type="secondary">
            折扣后：
            <Text strong style={{ color: '#ff4d4f' }}>¥{discountedHardware.toFixed(2)}</Text>
          </Text>
        )}
        <Text style={{
          fontSize: 12, color: '#007AFF', cursor: 'pointer',
          borderBottom: '1px dashed #007AFF', marginLeft: 4,
        }} onClick={onAdjustDiscount}>调整折扣</Text>
        {showInstall && (
          <Text type="secondary">
            安装费：
            <Text strong style={{ color: '#722ed1' }}>¥{installTotal.toFixed(2)}</Text>
          </Text>
        )}
        {feeTotal > 0 && (
          <Text type="secondary">
            服务费：
            <Text strong>¥{feeTotal.toFixed(2)}</Text>
          </Text>
        )}
        {giftItems.length > 0 && (
          <Text type="secondary">
            赠送：
            <Text strong style={{ color: '#ff4d4f' }}>{giftItems.length}件</Text>
          </Text>
        )}
      </Space>
      <Space>
        <Text style={{ fontSize: 14 }}>总计：</Text>
        <Text strong style={{ color: '#ff4d4f', fontSize: 22 }}>¥{finalTotal.toFixed(2)}</Text>
        <Button icon={<ExportOutlined />} onClick={onExport}>导出预览</Button>
        <Button type="primary" onClick={onSave} loading={saving}>生成方案</Button>
      </Space>
    </div>
  );
};

export default QuoteSummaryBar;
