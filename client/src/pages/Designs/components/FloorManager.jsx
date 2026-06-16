import React, { useState } from 'react';
import { Input, Modal, message } from 'antd';

export default function FloorManager({
  floors = [],
  currentFloorId,
  onSelectFloor,
  onAddFloor, onDeleteFloor, onRenameFloor,
  onAddRoom, onDeleteRoom, onRenameRoom,
}) {
  const [renameModal, setRenameModal] = useState({ visible: false, type: '', value: '', floorId: null, roomId: null, roomName: null });
  const [addRoomValue, setAddRoomValue] = useState({});

  const handleRename = () => {
    if (!renameModal.value.trim()) { message.warning('名称不能为空'); return; }
    if (renameModal.type === 'floor') {
      onRenameFloor(renameModal.floorId, renameModal.value.trim());
    } else if (renameModal.type === 'room') {
      onRenameRoom(renameModal.floorId, renameModal.roomId, renameModal.value.trim());
    }
    setRenameModal({ visible: false, type: '', value: '', floorId: null, roomId: null, roomName: null });
  };

  return (
    <div data-dev="设计方案 > 楼层管理 | floor_manager">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>楼层与房间</span>
        <button onClick={() => { const name = `${floors.length + 1}F`; onAddFloor(name); }}
          style={{ border: '1px solid #007AFF', color: '#007AFF', background: '#fff', borderRadius: 6, padding: '3px 10px', fontSize: 11, cursor: 'pointer' }}>
          + 添加楼层
        </button>
      </div>

      {floors.map(floor => (
        <div key={floor.id} style={{ background: '#f9f9fb', borderRadius: 8, marginBottom: 8, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '6px 10px', background: floor.id === currentFloorId ? '#e8f2ff' : '#f0f0f3', gap: 6 }}>
            <span style={{ fontWeight: 600, fontSize: 12, flex: 1, cursor: 'pointer' }}
              onClick={() => onSelectFloor?.(floor.id)}>
              🏢 {floor.name} {floor.id === currentFloorId && <span style={{ fontSize: 10, color: '#007AFF', fontWeight: 400 }}>当前</span>}
            </span>
            <button onClick={() => setRenameModal({ visible: true, type: 'floor', value: floor.name, floorId: floor.id })} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#aeaeb2', fontSize: 12 }} title="重命名">✎</button>
            {floors.length > 1 && (
              <button onClick={() => onDeleteFloor(floor.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#ff3b30', fontSize: 12 }} title="删除">✕</button>
            )}
          </div>
          <div style={{ padding: '6px 10px', display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            {(floor.rooms || []).map(room => (
              <span key={room.id || room.name} style={{ background: '#fff', border: '1px solid #e5e5ea', borderRadius: 12, padding: '2px 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {room.name}
                <button onClick={() => setRenameModal({ visible: true, type: 'room', value: room.name, floorId: floor.id, roomId: room.id, roomName: room.name })} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#aeaeb2', fontSize: 10, padding: 0 }}>✎</button>
                <button onClick={() => onDeleteRoom(floor.id, room.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#ff3b30', fontSize: 10, padding: 0 }}>✕</button>
              </span>
            ))}
            <div style={{ display: 'inline-flex', gap: 2, alignItems: 'center' }}>
              <input
                placeholder="+ 房间名"
                value={addRoomValue[floor.id] || ''}
                onChange={e => setAddRoomValue(prev => ({ ...prev, [floor.id]: e.target.value }))}
                onKeyDown={e => {
                  if (e.key === 'Enter' && addRoomValue[floor.id]?.trim()) {
                    onAddRoom(floor.id, addRoomValue[floor.id].trim());
                    setAddRoomValue(prev => ({ ...prev, [floor.id]: '' }));
                  }
                }}
                style={{ border: '1px dashed #d1d1d6', borderRadius: 12, padding: '2px 8px', fontSize: 11, background: 'transparent', width: 80, outline: 'none' }}
              />
            </div>
          </div>
        </div>
      ))}

      {floors.length === 0 && (
        <div style={{ textAlign: 'center', padding: 20, color: '#aeaeb2', fontSize: 12 }}>暂无楼层，点击上方按钮添加</div>
      )}

      <Modal title={renameModal.type === 'floor' ? '重命名楼层' : '重命名房间'}
        open={renameModal.visible}
        onOk={handleRename}
        onCancel={() => setRenameModal({ ...renameModal, visible: false })}
        okText="确定" cancelText="取消">
        <Input value={renameModal.value} onChange={e => setRenameModal({ ...renameModal, value: e.target.value })}
          onPressEnter={handleRename} placeholder="请输入名称" />
      </Modal>
    </div>
  );
}
