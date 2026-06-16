import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

const DEFAULT_ROOMS = ['客厅', '主卧', '次卧', '厨房', '卫生间'];

export default function useFloorManagement({
  designId,
  currentFloorId,
  setCurrentFloorId,
  canvasDevices,
  setCanvasDevices,
  regions,
  setRegions,
  annotations,
  setAnnotations,
  floorPlanUrl,
  setFloorPlanUrl,
  setSelectedId,
  setDirty,
  // 区域联动
  roomZones = [],
  onUpdateZone,
  onDeleteZone,
}) {
  const [floors, setFloors] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [floorCache, setFloorCache] = useState({});

  // Load floors for this design
  useEffect(() => {
    if (!designId) return;
    request.get('/design-floors', { params: { design_id: designId } })
      .then(res => {
        let list = res?.data || [];
        list = Array.isArray(list) ? list.map(f => ({
          ...f,
          rooms: typeof f.rooms === 'string' ? JSON.parse(f.rooms) : (f.rooms || []),
        })) : [];

        if (list.length === 0) {
          // Auto-create default floor
          const defaultRooms = DEFAULT_ROOMS.map((name, i) => ({ id: `room-${Date.now()}-${i}`, name }));
          request.post('/design-floors', {
            design_id: parseInt(designId),
            name: '1F',
            floor_order: 0,
            rooms: defaultRooms,
          }).then(createRes => {
            const newFloor = {
              id: createRes.data.id,
              design_id: parseInt(designId),
              name: '1F',
              floor_order: 0,
              rooms: defaultRooms,
              floor_plan_url: '',
            };
            setFloors([newFloor]);
            setCurrentFloorId(newFloor.id);
            setFloorPlanUrl('');
          }).catch(() => {});
        } else {
          setFloors(list);
          if (list.length > 0 && !currentFloorId) {
            setCurrentFloorId(list[0].id);
            // 只在楼层有户型图 URL 时才覆盖，否则保留 useDesignInit 从 designs.file_path 加载的值
            if (list[0].floor_plan_url) {
              setFloorPlanUrl(list[0].floor_plan_url);
            }
          }
        }
      })
      .catch(() => {});
  }, [designId]);

  const handleSelectFloor = useCallback((floorId) => {
    if (floorId === currentFloorId) return;
    // 只缓存 regions 和 annotations（设备用 floor_id 过滤，不缓存）
    setFloorCache(prev => ({ ...prev, [currentFloorId]: { regions, annotations } }));
    // 保存当前楼层的户型图 URL
    if (currentFloorId && designId) {
      request.put(`/design-floors/${currentFloorId}`, { floor_plan_url: floorPlanUrl }).catch(() => {});
    }
    // 切换楼层
    setCurrentFloorId(floorId);
    const targetFloor = floors.find(f => f.id === floorId);
    setFloorPlanUrl(targetFloor?.floor_plan_url || '');
    const cached = floorCache[floorId];
    setRegions(cached?.regions || []);
    setAnnotations(cached?.annotations || []);
    setSelectedRoom(null);
    setSelectedId?.(null);
  }, [currentFloorId, floorCache, regions, annotations, floorPlanUrl, floors, designId, setCurrentFloorId, setFloorPlanUrl, setRegions, setAnnotations, setSelectedId]);

  const handleSelectRoom = useCallback((floorId, roomId) => {
    if (floorId !== currentFloorId) {
      handleSelectFloor(floorId);
    }
    setSelectedRoom({ floorId, roomId });
  }, [currentFloorId, handleSelectFloor]);

  const handleAddFloor = async (name) => {
    const newFloor = {
      design_id: designId ? parseInt(designId) : 0,
      name,
      floor_order: floors.length,
      rooms: [],
      floor_plan_url: '',
    };
    if (designId) {
      try {
        const res = await request.post('/design-floors', newFloor);
        newFloor.id = res.data.id;
      } catch { newFloor.id = Date.now(); }
    } else {
      newFloor.id = Date.now();
    }
    setFloors(prev => [...prev, newFloor]);
    setDirty(true);
    message.success(`已添加「${name}」`);
  };

  const handleDeleteFloor = async (floorId) => {
    if (designId) request.delete(`/design-floors/${floorId}`).catch(() => {});
    setFloors(prev => prev.filter(f => f.id !== floorId));
    setDirty(true);
    setFloorCache(prev => { const n = { ...prev }; delete n[floorId]; return n; });
    if (currentFloorId === floorId) {
      const remaining = floors.filter(f => f.id !== floorId);
      if (remaining.length > 0) handleSelectFloor(remaining[0].id);
    }
  };

  const handleRenameFloor = async (floorId, newName) => {
    setFloors(prev => prev.map(f => f.id === floorId ? { ...f, name: newName } : f));
    setDirty(true);
    if (designId) request.put(`/design-floors/${floorId}`, { name: newName }).catch(() => {});
  };

  const handleAddRoom = async (floorId, roomName) => {
    setFloors(prev => prev.map(f => {
      if (f.id === floorId) return { ...f, rooms: [...f.rooms, { id: `room-${Date.now()}`, name: roomName }] };
      return f;
    }));
    setDirty(true);
    if (designId) {
      const floor = floors.find(f => f.id === floorId);
      if (floor) {
        const newRooms = [...floor.rooms, { id: `room-${Date.now()}`, name: roomName }];
        request.put(`/design-floors/${floorId}`, { rooms: newRooms }).catch(() => {});
      }
    }
  };

  const handleDeleteRoom = async (floorId, roomId) => {
    const floor = floors.find(f => f.id === floorId);
    const room = floor?.rooms?.find(r => r.id === roomId);
    const roomName = room?.name;

    setFloors(prev => prev.map(f => {
      if (f.id === floorId) return { ...f, rooms: f.rooms.filter(r => r.id !== roomId) };
      return f;
    }));
    if (selectedRoom?.roomId === roomId) setSelectedRoom(null);
    setDirty(true);
    if (designId && floor) {
      request.put(`/design-floors/${floorId}`, { rooms: floor.rooms.filter(r => r.id !== roomId) }).catch(() => {});
    }
    // 联动：删除关联的区域
    if (roomName && onDeleteZone) {
      roomZones.filter(z => z.floor_id === floorId && z.room_name === roomName)
        .forEach(z => onDeleteZone(z.id).catch(() => {}));
    }
    // 联动：清除设备的 room 字段
    setCanvasDevices(prev => prev.map(d =>
      d.room === roomName ? { ...d, room: '' } : d
    ));
  };

  const handleRenameRoom = async (floorId, roomId, newName) => {
    // 先获取旧名称
    const floor = floors.find(f => f.id === floorId);
    const oldRoom = floor?.rooms?.find(r => r.id === roomId);
    const oldName = oldRoom?.name;

    setFloors(prev => prev.map(f => {
      if (f.id === floorId) return {
        ...f, rooms: f.rooms.map(r => r.id === roomId ? { ...r, name: newName } : r),
      };
      return f;
    }));
    setDirty(true);
    if (designId) {
      if (floor) {
        request.put(`/design-floors/${floorId}`, { rooms: floor.rooms.map(r => r.id === roomId ? { ...r, name: newName } : r) }).catch(() => {});
      }
    }
    // 联动：更新区域的 room_name
    if (oldName && onUpdateZone) {
      roomZones.filter(z => z.floor_id === floorId && z.room_name === oldName)
        .forEach(z => onUpdateZone(z.id, { room_name: newName }).catch(() => {}));
    }
    // 联动：更新设备的 room 字段
    setCanvasDevices(prev => prev.map(d =>
      d.room === oldName ? { ...d, room: newName } : d
    ));
  };

  const handleCreateDefaultFloors = async () => {
    const defaultRooms = DEFAULT_ROOMS.map((name, i) => ({ id: `room-${Date.now()}-${i}`, name }));
    const newFloor = {
      design_id: designId ? parseInt(designId) : 0,
      name: '1F',
      floor_order: 0,
      rooms: defaultRooms,
      floor_plan_url: '',
    };
    if (designId) {
      try {
        const res = await request.post('/design-floors', newFloor);
        newFloor.id = res.data.id;
      } catch { newFloor.id = Date.now(); }
    } else {
      newFloor.id = Date.now();
    }
    setFloors([newFloor]);
    setCurrentFloorId(newFloor.id);
    setFloorPlanUrl('');
    setDirty(true);
  };

  return {
    floors, setFloors,
    currentFloorId, setCurrentFloorId,
    selectedRoom, setSelectedRoom,
    floorCache, setFloorCache,
    handleSelectFloor, handleSelectRoom,
    handleAddFloor, handleDeleteFloor, handleRenameFloor,
    handleAddRoom, handleDeleteRoom, handleRenameRoom,
    handleCreateDefaultFloors,
  };
}
