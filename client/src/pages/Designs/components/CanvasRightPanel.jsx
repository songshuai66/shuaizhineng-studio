import React, { useState, useMemo } from 'react';
import { Switch, Input, Select, InputNumber, Checkbox, message } from 'antd';

export default function CanvasRightPanel({
  collapsed, onToggle,
  selectedItem,
  layerVisibility, onToggleLayer,
  devices = [],
  onSelectDevice,
  roomOptions = [],
  onUpdateDevice,
  onBatchDelete,
}) {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [collapsedRooms, setCollapsedRooms] = useState(new Set());
  const [collapsedCats, setCollapsedCats] = useState(new Set());
  const selectedDevice = devices.find(d => d.id === selectedItem?.id);

  // 按房间+类别分组
  const deviceGroups = useMemo(() => {
    const roomOrder = [];
    const roomMap = new Map();
    devices.forEach(d => {
      const room = d.room || '未分配';
      if (!roomMap.has(room)) { roomMap.set(room, []); roomOrder.push(room); }
      roomMap.get(room).push(d);
    });
    return roomOrder.map(room => {
      const roomDevices = roomMap.get(room);
      const catOrder = [];
      const catMap = new Map();
      roomDevices.forEach(d => {
        const cat = d.category_name || '其他';
        if (!catMap.has(cat)) { catMap.set(cat, []); catOrder.push(cat); }
        catMap.get(cat).push(d);
      });
      const roomTotal = roomDevices.reduce((s, d) => s + (d.retail_price || 0) * (d.quantity || 0), 0);
      return { room, roomTotal, deviceCount: roomDevices.length, cats: catOrder.map(cat => ({ cat, items: catMap.get(cat) })) };
    });
  }, [devices]);

  const toggleRoom = (room) => {
    setCollapsedRooms(prev => { const n = new Set(prev); n.has(room) ? n.delete(room) : n.add(room); return n; });
  };
  const toggleCat = (key) => {
    setCollapsedCats(prev => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === devices.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(devices.map(d => d.id)));
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) { message.warning('请先选择设备'); return; }
    onBatchDelete?.(selectedIds);
    setSelectedIds(new Set());
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <>
      <button onClick={onToggle}
        style={{
          position: 'absolute', right: collapsed ? 8 : 268, top: '50%', transform: 'translateY(-50%)',
          zIndex: 60, width: 20, height: 48, borderRadius: collapsed ? 20 : '20px 0 0 20px',
          border: '1px solid #e5e5ea', borderRight: collapsed ? '1px solid #e5e5ea' : 'none',
          background: '#fff', cursor: 'pointer', fontSize: 12, color: '#aeaeb2',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
        {collapsed ? '◀' : '▶'}
      </button>

      {!collapsed && (
        <div style={{ width: 260, background: '#fff', borderLeft: '1px solid #e5e5ea', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* 图层显隐 */}
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #e5e5ea' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', marginBottom: 6 }}>图层显隐</div>
            {[
              { key: 'device', label: '设备层', color: '#007AFF' },
              { key: 'light', label: '灯光层', color: '#ff9500' },
              { key: 'wire', label: '连线层', color: '#34c759' },
              { key: 'network', label: '网络层', color: '#af52de' },
              { key: 'dimension', label: '尺寸层', color: '#ff3b30' },
            ].map(l => (
              <div key={l.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0', fontSize: 12.5 }}>
                <span><span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: l.color, marginRight: 6 }} />{l.label}</span>
                <Switch size="small" checked={layerVisibility[l.key]} onChange={v => onToggleLayer(l.key, v)} />
              </div>
            ))}
          </div>

          {/* 选中项属性 — 可编辑 */}
          {selectedDevice && (
            <div style={{ padding: '12px 14px', borderBottom: '1px solid #e5e5ea' }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase', marginBottom: 8 }}>选中项属性</div>

              <div style={{ marginBottom: 6 }}>
                <div style={{ fontSize: 11, color: '#86868b', marginBottom: 2 }}>名称</div>
                <Input size="small" value={selectedDevice.name}
                  onChange={e => onUpdateDevice?.(selectedDevice.id, { name: e.target.value })} />
              </div>

              <div style={{ marginBottom: 6 }}>
                <div style={{ fontSize: 11, color: '#86868b', marginBottom: 2 }}>房间</div>
                <Select size="small" style={{ width: '100%' }}
                  value={selectedDevice.room || undefined}
                  placeholder="未分配"
                  allowClear
                  onChange={v => onUpdateDevice?.(selectedDevice.id, { room: v || '' })}
                  options={roomOptions} />
              </div>

              <div style={{ marginBottom: 6 }}>
                <div style={{ fontSize: 11, color: '#86868b', marginBottom: 2 }}>数量</div>
                <InputNumber size="small" style={{ width: '100%' }} min={1}
                  value={selectedDevice.quantity || 1}
                  onChange={v => onUpdateDevice?.(selectedDevice.id, { quantity: v || 1 })} />
              </div>

              <div>
                <div style={{ fontSize: 11, color: '#86868b', marginBottom: 2 }}>零售价</div>
                <span style={{ fontSize: 12, color: '#86868b' }}>
                  &yen;{(selectedDevice.retail_price || 0).toFixed(0)}
                  <span style={{ fontSize: 10, color: '#aeaeb2' }}> 来自产品库</span>
                </span>
              </div>
            </div>
          )}

          {/* 设备列表 — 按房间+类别分组 */}
          <div style={{ flex: 1, overflow: 'auto', padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#aeaeb2', textTransform: 'uppercase' }}>
                设备列表 ({devices.length})
              </span>
              {devices.length > 0 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={handleSelectAll}
                    style={{ border: 'none', background: 'none', color: '#007AFF', fontSize: 11, cursor: 'pointer', padding: 0 }}>
                    {selectedIds.size === devices.length ? '取消全选' : '全选'}
                  </button>
                  <button onClick={handleBatchDelete}
                    style={{ border: 'none', background: 'none', color: selectedIds.size > 0 ? '#ff3b30' : '#aeaeb2', fontSize: 11, cursor: selectedIds.size > 0 ? 'pointer' : 'default', padding: 0 }}>
                    批量删除
                  </button>
                </div>
              )}
            </div>

            {deviceGroups.map(({ room, roomTotal, deviceCount, cats }) => {
              const roomOpen = !collapsedRooms.has(room);
              return (
                <div key={room} style={{ marginBottom: 6 }}>
                  <div onClick={() => toggleRoom(room)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px', borderRadius: 4,
                      cursor: 'pointer', background: '#f5f5f7', fontSize: 11, fontWeight: 600,
                    }}>
                    <span style={{ fontSize: 10 }}>{roomOpen ? '▼' : '▶'}</span>
                    <span style={{ flex: 1 }}>{room}</span>
                    <span style={{ color: '#86868b', fontWeight: 400 }}>{deviceCount}件 ¥{roomTotal.toFixed(0)}</span>
                  </div>
                  {roomOpen && cats.map(({ cat, items }) => {
                    const catKey = `${room}/${cat}`;
                    const catOpen = !collapsedCats.has(catKey);
                    return (
                      <div key={catKey} style={{ marginLeft: 6 }}>
                        <div onClick={() => toggleCat(catKey)}
                          style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 4px', cursor: 'pointer', fontSize: 10, color: '#86868b' }}>
                          <span style={{ fontSize: 9 }}>{catOpen ? '▾' : '▸'}</span>
                          <span>{cat}</span>
                          <span>({items.length})</span>
                        </div>
                        {catOpen && items.map(d => (
                          <div key={d.id}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 4px 3px 14px', borderRadius: 4, cursor: 'pointer', fontSize: 11, background: selectedItem?.id === d.id ? '#f0f5ff' : 'transparent' }}>
                            <Checkbox checked={selectedIds.has(d.id)} onChange={() => toggleSelect(d.id)} style={{ transform: 'scale(0.8)' }} />
                            <div onClick={() => onSelectDevice?.(d.id)}
                              style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{d.name}</span>
                              <span style={{ color: '#86868b', flexShrink: 0 }}>×{d.quantity || 1}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {devices.length === 0 && (
              <div style={{ textAlign: 'center', padding: 16, color: '#aeaeb2', fontSize: 11 }}>暂无设备</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
