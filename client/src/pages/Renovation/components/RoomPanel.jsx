import { Card, Button, Input, InputNumber, Popconfirm, Tooltip, Row, Col } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

export default function RoomPanel({ rooms, onAdd, onRemove, onUpdate, totalArea }) {
  return (
    <Card
      title={<span>房间信息（总面积：<strong>{totalArea}㎡</strong>）</span>}
      extra={<Button type="dashed" icon={<PlusOutlined />} onClick={() => onAdd()} data-dev="装修 > 报价表单 > 房间 > 添加 | add-room">添加房间</Button>}
      style={{ borderRadius: 14, marginBottom: 16 }}
    >
      {rooms.map((room) => (
        <Row gutter={8} key={room._key} style={{ marginBottom: 8, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
          <Col span={5}>
            <Input size="small" value={room.name} onChange={e => onUpdate(room._key, 'name', e.target.value)}
              data-dev="装修 > 报价表单 > 房间 > 名称 | room-name" />
          </Col>
          <Col span={5}>
            <InputNumber size="small" addonAfter="㎡" value={room.ground_area} min={0} style={{ width: '100%' }}
              onChange={v => onUpdate(room._key, 'ground_area', v || 0)} placeholder="地面面积" />
          </Col>
          <Col span={5}>
            <InputNumber size="small" addonAfter="㎡" value={room.wall_area} min={0} style={{ width: '100%' }}
              onChange={v => onUpdate(room._key, 'wall_area', v || 0)} placeholder="墙面面积" />
          </Col>
          <Col span={5}>
            <InputNumber size="small" addonAfter="㎡" value={room.ceiling_area} min={0} style={{ width: '100%' }}
              onChange={v => onUpdate(room._key, 'ceiling_area', v || 0)} placeholder="顶面面积" />
          </Col>
          <Col span={4} style={{ textAlign: 'center' }}>
            <Popconfirm title="确定删除该房间？" onConfirm={() => onRemove(room._key)}>
              <Tooltip title="删除房间">
                <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="装修 > 报价表单 > 房间 > 删除 | delete-room" />
              </Tooltip>
            </Popconfirm>
          </Col>
        </Row>
      ))}
      {rooms.length === 0 && (
        <div style={{ textAlign: 'center', color: '#86868b', padding: 24 }}>暂无房间，点击上方按钮添加</div>
      )}
    </Card>
  );
}
