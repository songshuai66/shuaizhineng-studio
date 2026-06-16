import { useState } from 'react';
import { Typography, Input, Select, InputNumber, Button, Popover, message, Segmented } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

const { Text } = Typography;

const PricingConfigRow = ({
  discountPercent,
  discountMode,
  installFeeMode,
  setInstallFeeMode,
  onAdjustDiscount,
  onAddFee,
}) => {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [feeName, setFeeName] = useState('');
  const [feeType, setFeeType] = useState('fixed');
  const [feeValue, setFeeValue] = useState(null);

  const handleAdd = () => {
    if (!feeName.trim()) { message.warning('请输入费用名称'); return; }
    onAddFee(feeName, feeType, feeValue);
    setFeeName('');
    setFeeValue(null);
    setPopoverOpen(false);
  };

  const discountLabel = discountMode === 'individual'
    ? '独立折扣'
    : `${discountPercent}%`;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '7px 20px', borderTop: '1px solid #f0f0f0',
      background: '#fafafa',
    }} data-dev="智能报价 > 定价配置行 | pricing_config">
      {/* 折扣 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 12, color: '#999' }}>折扣</Text>
        <Text style={{
          fontSize: 13, fontWeight: 600, color: '#007AFF',
          cursor: 'pointer', padding: '1px 8px', borderRadius: 4,
          background: '#e6f7ff', border: '1px solid #91d5ff',
        }} onClick={onAdjustDiscount} title="点击调整折扣">
          {discountLabel}
        </Text>
      </div>

      <Text style={{ color: '#e8e8e8' }}>|</Text>

      {/* 安装费模式 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 12, color: '#999' }}>安装费</Text>
        <Segmented
          size="small"
          value={installFeeMode}
          onChange={setInstallFeeMode}
          options={[
            { label: '关闭', value: 'off' },
            { label: '含在售价', value: 'embedded' },
            { label: '独立显示', value: 'independent' },
          ]}
        />
      </div>

      <Text style={{ color: '#e8e8e8' }}>|</Text>

      {/* 添加费用 */}
      <Popover
        open={popoverOpen}
        onOpenChange={setPopoverOpen}
        trigger="click"
        placement="topRight"
        title="添加费用"
        content={
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <Input placeholder="名称" size="small" style={{ width: 100 }}
              value={feeName} onChange={e => setFeeName(e.target.value)} />
            <Select size="small" style={{ width: 70 }} value={feeType} onChange={setFeeType}
              options={[{ label: '固定', value: 'fixed' }, { label: '比例%', value: 'percent' }]} />
            <InputNumber size="small" style={{ width: 80 }} placeholder="金额" value={feeValue} onChange={setFeeValue} min={0} />
            <Button size="small" type="primary" onClick={handleAdd}>添加</Button>
          </div>
        }
      >
        <Text style={{
          fontSize: 12, color: '#007AFF', cursor: 'pointer',
          border: '1px dashed #91d5ff', padding: '2px 10px', borderRadius: 4,
        }}>
          <PlusOutlined style={{ marginRight: 2 }} />添加费用
        </Text>
      </Popover>
    </div>
  );
};

export default PricingConfigRow;
