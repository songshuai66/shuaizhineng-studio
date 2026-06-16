import { useMemo } from 'react';
import { Tag, Button, Popover, Segmented } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import RoomManagePopover from './RoomManagePopover';

const QuoteRoomBar = ({
  roomFilter,
  categoryFilter,
  currentRoom,
  roomList,
  rooms, setRooms,
  onRoomChange,
  onRoomRename, onRoomDelete,
  groupBy,
  onGroupByChange,
  quoteItems,
  onCategoryFilterChange,
}) => {
  // 从 quoteItems 中提取可用类别列表
  const categoryList = useMemo(() => {
    const cats = new Set();
    quoteItems.forEach(i => { cats.add(i.category_name || '未分类'); });
    return [...cats].sort((a, b) => a.localeCompare(b));
  }, [quoteItems]);

  const isRoomMode = groupBy === 'room';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', padding: '6px 16px',
      gap: 6, flexWrap: 'nowrap', overflow: 'hidden',
    }}>
      <Segmented
        size="small"
        value={groupBy}
        onChange={onGroupByChange}
        options={[
          { label: '按房间', value: 'room' },
          { label: '按类别', value: 'category' },
        ]}
      />
      <span style={{ fontSize: 11, color: '#999', marginLeft: 4, flexShrink: 0 }}>{isRoomMode ? '房间：' : '类别：'}</span>

      {isRoomMode ? (
        <>
          <Tag
            color={!roomFilter && !currentRoom ? 'blue' : 'default'}
            style={{ cursor: 'pointer', margin: 0, fontSize: 11, padding: '2px 10px', flexShrink: 0 }}
            onClick={() => onRoomChange(null, '')}
            data-dev="智能报价 > 房间过滤 | room_all"
          >全部</Tag>
          <Tag
            color={!roomFilter && currentRoom === '' ? 'blue' : 'default'}
            style={{ cursor: 'pointer', margin: 0, fontSize: 11, padding: '2px 10px', flexShrink: 0 }}
            onClick={() => onRoomChange('', '')}
            data-dev="智能报价 > 房间过滤 | room_unassigned"
          >未分配</Tag>
          <div style={{ display: 'flex', gap: 4, overflow: 'hidden', flex: 1, flexWrap: 'nowrap' }}>
            {roomList.map(r => (
              <Tag
                key={r}
                color={roomFilter === r ? 'blue' : 'default'}
                style={{ cursor: 'pointer', margin: 0, fontSize: 11, padding: '2px 10px', flexShrink: 0 }}
                onClick={() => {
                  if (roomFilter === r) { onRoomChange(null, ''); }
                  else { onRoomChange(r, r); }
                }}
                data-dev={`智能报价 > 房间过滤 | room_${r}`}
              >{r}</Tag>
            ))}
            <Popover
              trigger="click"
              content={<RoomManagePopover rooms={rooms} setRooms={setRooms} onRename={onRoomRename} onDelete={onRoomDelete} />}
            >
              <Button type="dashed" size="small" icon={<SettingOutlined />} style={{ fontSize: 11, padding: '0 8px', flexShrink: 0 }}>管理</Button>
            </Popover>
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', gap: 4, overflow: 'hidden', flex: 1, flexWrap: 'nowrap' }}>
          <Tag
            color={!categoryFilter ? 'blue' : 'default'}
            style={{ cursor: 'pointer', margin: 0, fontSize: 11, padding: '2px 10px', flexShrink: 0 }}
            onClick={() => onCategoryFilterChange(null)}
          >全部</Tag>
          {categoryList.map(cat => (
            <Tag
              key={cat}
              color={categoryFilter === cat ? 'blue' : 'default'}
              style={{ cursor: 'pointer', margin: 0, fontSize: 11, padding: '2px 10px', flexShrink: 0 }}
              onClick={() => {
                onCategoryFilterChange(categoryFilter === cat ? null : cat);
              }}
            >{cat}</Tag>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuoteRoomBar;
