import { useEffect, useRef, useState } from 'react';
import { message } from 'antd';
import {
  SwapOutlined, GiftOutlined, DeleteOutlined, FolderOpenOutlined,
} from '@ant-design/icons';
import { ROOM_ICONS, getRoomIcon } from '../constants';

export default function QuoteRowMenu({
  quoteItems, roomList,
  onReplace, onToggleGift, onDelete, onMoveRoom,
}) {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [record, setRecord] = useState(null);
  const [showRoomSub, setShowRoomSub] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      const row = e.target.closest('[data-row-key]');
      if (!row || row.dataset.rowType !== 'product') return;
      e.preventDefault();
      const key = row.getAttribute('data-row-key');
      const item = (quoteItems || []).find(i => i.key === key);
      if (!item) return;
      setRecord({ ...item, key });
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
      setShowRoomSub(false);
    };
    document.addEventListener('contextmenu', handler);
    return () => document.removeEventListener('contextmenu', handler);
  }, [quoteItems]);

  useEffect(() => {
    if (!visible) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setVisible(false);
        setShowRoomSub(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [visible]);

  if (!visible || !record) return null;

  const menuStyle = {
    position: 'fixed', left: pos.x, top: pos.y, zIndex: 1060,
    background: '#fff', borderRadius: 8,
    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
    minWidth: 160, padding: '4px 0', fontSize: 13,
  };

  const itemStyle = {
    padding: '6px 12px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: 8,
  };

  return (
    <div ref={menuRef} style={menuStyle}>
      <div style={itemStyle} onClick={() => { onReplace(record.key); setVisible(false); }}>
        <SwapOutlined /><span>替换产品</span>
      </div>
      <div style={itemStyle} onClick={() => { onToggleGift(record.key); setVisible(false); }}>
        <GiftOutlined /><span>赠送/取消赠送</span>
      </div>
      <div style={{ borderTop: '1px solid #f0f0f0', margin: '4px 0' }} />
      <div style={itemStyle}
        onMouseEnter={() => setShowRoomSub(true)}
        onMouseLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setShowRoomSub(false);
        }}>
        <FolderOpenOutlined /><span style={{ flex: 1 }}>切换房间</span>
        <span style={{ fontSize: 10, color: '#999' }}>▸</span>
        {showRoomSub && (
          <div style={{
            position: 'absolute', left: '100%', top: 0, background: '#fff',
            borderRadius: 8, boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
            minWidth: 130, padding: '4px 0',
          }}
            onMouseLeave={(e) => {
              if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setShowRoomSub(false);
            }}>
            {roomList.map(room => (
              <div key={room} style={{
                ...itemStyle,
                fontWeight: room === '' ? undefined : undefined,
              }}
                onClick={() => {
                  onMoveRoom(record.key, room);
                  message.success(`已移至「${room || '未分配'}」`);
                  setVisible(false);
                  setShowRoomSub(false);
                }}>
                {getRoomIcon(room)} {room || '未分配'}
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ borderTop: '1px solid #f0f0f0', margin: '4px 0' }} />
      <div style={{ ...itemStyle, color: '#ff4d4f' }} onClick={() => { onDelete(record.key); setVisible(false); }}>
        <DeleteOutlined /><span>删除</span>
      </div>
    </div>
  );
}
