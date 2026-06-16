import { useState, useRef } from 'react';
import { Input, Button, Typography } from 'antd';
import { HolderOutlined, DeleteOutlined } from '@ant-design/icons';

const { Text } = Typography;

const RoomManagePopover = ({ rooms, setRooms, onRename, onDelete }) => {
  const [newName, setNewName] = useState('');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editName, setEditName] = useState('');
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const dragCounter = useRef(0);

  const renameRoom = (idx) => {
    if (!editName.trim()) { setEditingIdx(null); return; }
    const oldName = rooms[idx];
    const newName = editName.trim();
    if (oldName === newName) { setEditingIdx(null); return; }
    const updated = [...rooms];
    updated[idx] = newName;
    setRooms(updated);
    if (onRename) onRename(oldName, newName);
    setEditingIdx(null);
  };

  const startEdit = (idx, name) => {
    setEditingIdx(idx);
    setEditName(name);
  };

  const addRoom = () => {
    if (!newName.trim()) return;
    setRooms([...rooms, newName.trim()]);
    setNewName('');
  };

  const removeRoom = (idx) => {
    const name = rooms[idx];
    setRooms(rooms.filter((_, i) => i !== idx));
    if (onDelete) onDelete(name);
  };

  const handleDragStart = (e, idx) => {
    e.dataTransfer.setData('text/plain', idx.toString());
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.style.opacity = '0.4';
  };

  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = '1';
    setDragOverIdx(null);
    dragCounter.current = 0;
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIdx(idx);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current++;
  };

  const handleDragLeave = (e) => {
    dragCounter.current--;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setDragOverIdx(null);
    }
  };

  const handleDrop = (e, targetIdx) => {
    e.preventDefault();
    const sourceIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
    setDragOverIdx(null);
    dragCounter.current = 0;
    if (sourceIdx === targetIdx || isNaN(sourceIdx)) return;

    const updated = [...rooms];
    const [moved] = updated.splice(sourceIdx, 1);
    updated.splice(targetIdx, 0, moved);
    setRooms(updated);
  };

  return (
    <div style={{ width: 260 }}>
      <Text type="secondary" style={{ fontSize: 12 }}>所有房间（拖拽排序 / 点击改名 / 点击删除）</Text>
      <div style={{ marginTop: 6, marginBottom: 8 }}>
        {rooms.map((r, i) => {
          const isDragOver = dragOverIdx === i;
          return (
            <div
              key={`${r}-${i}`}
              draggable="true"
              onDragStart={(e) => handleDragStart(e, i)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => handleDragOver(e, i)}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, i)}
              style={{
                display: 'flex', alignItems: 'center', gap: 4, padding: '3px 0',
                background: isDragOver ? '#e6f7ff' : 'transparent',
                borderTop: isDragOver ? '3px solid #1890ff' : '3px solid transparent',
                transition: 'background 0.15s, border-color 0.15s',
                borderRadius: 2,
              }}
            >
              <span style={{ color: '#bbb', cursor: 'grab', fontSize: 14, lineHeight: 1, userSelect: 'none', padding: '0 2px' }}>
                <HolderOutlined />
              </span>
              {editingIdx === i ? (
                <Input size="small" value={editName} onChange={e => setEditName(e.target.value)}
                  onPressEnter={() => renameRoom(i)} onBlur={() => renameRoom(i)}
                  style={{ flex: 1, height: 24 }} autoFocus />
              ) : (
                <Text style={{ flex: 1, fontSize: 13, cursor: 'pointer' }}
                  onClick={() => startEdit(i, r)}>{r}</Text>
              )}
              <Button type="text" size="small" danger icon={<DeleteOutlined />}
                onClick={() => removeRoom(i)} />
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 4, borderTop: '1px solid #f0f0f0', paddingTop: 8 }}>
        <Input size="small" placeholder="新房间名" value={newName} onChange={e => setNewName(e.target.value)}
          onPressEnter={addRoom} style={{ flex: 1 }} />
        <Button size="small" onClick={addRoom}>添加</Button>
      </div>
    </div>
  );
};

export default RoomManagePopover;
