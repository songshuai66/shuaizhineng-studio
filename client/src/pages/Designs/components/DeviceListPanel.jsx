import { Tabs, Button, Space, Tag, Typography, Empty, InputNumber, Switch } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';

const { Text } = Typography;

const DeviceListPanel = ({
  canvasDevices,
  rightTab,
  setRightTab,
  handleDeleteDevice,
  handleDeviceQuantityChange,
  hideModel,
  setHideModel,
  totalCost,
  totalAmount,
}) => {
  return (
    <div style={{ width: 260, borderLeft: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <Tabs activeKey={rightTab} onChange={setRightTab}
        items={[
          { key: 'devices', label: `设备清单 (${canvasDevices.length})` },
        ]}
        style={{ padding: '0 8px', marginBottom: 0 }} />

      <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
        {canvasDevices.length > 0 ? canvasDevices.map(d => (
          <div key={d.id} style={{
            border: '1px solid #f0f0f0', borderRadius: 8, padding: 10, marginBottom: 8,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Text strong style={{ fontSize: 12 }}>{d.name}</Text>
                <div style={{ fontSize: 11, color: '#86868b' }}>{d.brand_name} · {d.model || '-'}</div>
                <div style={{ marginTop: 4 }}>
                  <Tag color="blue" style={{ fontSize: 10 }}>{d.category_name || '-'}</Tag>
                </div>
              </div>
              <Button type="link" danger size="small" icon={<DeleteOutlined />}
                onClick={() => handleDeleteDevice(d.id)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
              <Space size={4}>
                <Text style={{ fontSize: 11, color: '#86868b' }}>数量:</Text>
                <InputNumber min={1} size="small" value={d.quantity} style={{ width: 60 }}
                  onChange={v => handleDeviceQuantityChange(d.id, v)} />
              </Space>
              <Text strong style={{ color: '#ff4d4f', fontSize: 12 }}>
                ¥{((d.retail_price || 0) * (d.quantity || 0)).toFixed(0)}
              </Text>
            </div>
          </div>
        )) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="选择产品 → 点击画布放置" />
        )}
      </div>

      {canvasDevices.length > 0 && (
        <div style={{
          borderTop: '1px solid #f0f0f0', padding: 12,
          background: '#fafafa',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, color: '#86868b' }}>输出隐藏型号</Text>
            <Switch checked={hideModel} onChange={setHideModel} size="small"
              checkedChildren="是" unCheckedChildren="否" />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ fontSize: 12, color: '#86868b' }}>设备总数</Text>
            <Text strong>{canvasDevices.reduce((s, d) => s + d.quantity, 0)}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ fontSize: 12, color: '#86868b' }}>成本合计</Text>
            <Text>¥{totalCost.toFixed(2)}</Text>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, color: '#86868b' }}>报价总额</Text>
            <Text strong style={{ color: '#ff4d4f', fontSize: 15 }}>¥{totalAmount.toFixed(2)}</Text>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceListPanel;
