import { Typography, Empty } from 'antd';
import { HolderOutlined } from '@ant-design/icons';
import { ROOM_ICONS, getRoomIcon } from '../constants';

const { Text } = Typography;

export default function RoomOrderPanel({ rooms, onReorder }) {
  if (!rooms || rooms.length === 0) {
    return (
      <div style={{ padding: 32, textAlign: 'center' }}>
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无房间，请先添加产品" />
      </div>
    );
  }

  const handleDragStart = (e, index) => {
    e.dataTransfer.setData('text/plain', String(index));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (isNaN(dragIndex) || dragIndex === dropIndex) return;
    const newOrder = [...rooms];
    const [moved] = newOrder.splice(dragIndex, 1);
    newOrder.splice(dropIndex, 0, moved);
    onReorder(newOrder);
  };

  return (
    <div style={{ padding: 12 }} data-dev="智能报价 > 房间排序 | room_order">
      <Text type="secondary" style={{ fontSize: 12, marginBottom: 8, display: 'block' }}>
        拖拽调整房间顺序，右侧报价表同步更新
      </Text>
      {rooms.map((room, index) => (
        <div
          key={room}
          draggable
          onDragStart={(e) => handleDragStart(e, index)}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, index)}
          style={{
            padding: '8px 12px', marginBottom: 4, borderRadius: 6, cursor: 'grab',
            background: '#fafafa', border: '1px solid #f0f0f0',
            display: 'flex', alignItems: 'center', gap: 8,
            fontSize: 13, transition: 'background 0.15s, box-shadow 0.15s',
            userSelect: 'none',
          }}
        >
          <HolderOutlined style={{ color: '#bfbfbf', fontSize: 14 }} />
          <span>{getRoomIcon(room)} {room}</span>
        </div>
      ))}
    </div>
  );
}
