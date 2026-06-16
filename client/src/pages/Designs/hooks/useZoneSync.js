import React, { useCallback, useRef, useEffect } from 'react';
import { Modal } from 'antd';

/**
 * CanvasDesign 区域/房间联动同步逻辑 hook
 * 从 CanvasDesign.jsx 中提取，减少主文件约60行
 * 使用 ref 避免闭包陈旧和依赖不稳定问题
 */
export default function useZoneSync({
  regions, setRegions, setDirty, selectedZoneId, setSelectedZoneId,
  floors, currentFloorId,
  roomZones, updateZone, deleteZone,
  handleRenameRoom, handleDeleteRoom, handleAddRoom,
}) {
  // Refs to avoid stale closures and unstable callback identities
  const floorsRef = useRef(floors);
  const regionsRef = useRef(regions);
  const roomZonesRef = useRef(roomZones);
  const currentFloorIdRef = useRef(currentFloorId);
  useEffect(() => { floorsRef.current = floors; }, [floors]);
  useEffect(() => { regionsRef.current = regions; }, [regions]);
  useEffect(() => { roomZonesRef.current = roomZones; }, [roomZones]);
  useEffect(() => { currentFloorIdRef.current = currentFloorId; }, [currentFloorId]);

  // 区域更新 + 房间联动
  const handleZoneUpdate = useCallback((id, data) => {
    const curRegions = regionsRef.current;
    const curRoomZones = roomZonesRef.current;
    const curFloorId = currentFloorIdRef.current;
    const curFloors = floorsRef.current;

    const getRooms = (floorId) => curFloors.find(f => f.id === floorId)?.rooms || [];

    const isCanvasRegion = curRegions.some(r => r.id === id);
    if (isCanvasRegion) {
      setRegions(prev => prev.map(r => r.id === id ? {
        ...r, name: data.room_name || r.name, color: data.color || r.color,
        opacity: data.opacity ?? r.opacity,
      } : r));
      setDirty(true);
      if (data.room_name) {
        const r = curRegions.find(rr => rr.id === id);
        if (r && r.name !== data.room_name) {
          const room = getRooms(curFloorId).find(rm => rm.name === r.name);
          if (room) handleRenameRoom(curFloorId, room.id, data.room_name);
        }
      }
      return;
    }
    updateZone(id, data);
    if (data.room_name) {
      const zone = curRoomZones.find(z => z.id === id);
      if (zone && zone.room_name !== data.room_name) {
        const room = getRooms(zone.floor_id).find(r => r.name === zone.room_name);
        if (room) handleRenameRoom(zone.floor_id, room.id, data.room_name);
      }
    }
  }, [setRegions, setDirty, updateZone, handleRenameRoom]);

  // 区域删除 + 房间联动
  const handleZoneDelete = useCallback((id) => {
    const curRegions = regionsRef.current;
    const curRoomZones = roomZonesRef.current;
    const curFloorId = currentFloorIdRef.current;
    const curFloors = floorsRef.current;

    const getRooms = (floorId) => curFloors.find(f => f.id === floorId)?.rooms || [];

    const isCanvasRegion = curRegions.some(r => r.id === id);
    if (isCanvasRegion) {
      const r = curRegions.find(rr => rr.id === id);
      setRegions(prev => prev.filter(rr => rr.id !== id));
      setDirty(true);
      if (selectedZoneId === id) setSelectedZoneId(null);
      if (r) {
        const room = getRooms(curFloorId).find(rm => rm.name === r.name);
        if (room) handleDeleteRoom(curFloorId, room.id);
      }
      return;
    }
    const zone = curRoomZones.find(z => z.id === id);
    if (zone) {
      const room = getRooms(zone.floor_id).find(r => r.name === zone.room_name);
      if (room) handleDeleteRoom(zone.floor_id, room.id);
    }
    deleteZone(id);
    if (selectedZoneId === id) setSelectedZoneId(null);
  }, [setRegions, setDirty, selectedZoneId, setSelectedZoneId, deleteZone, handleDeleteRoom]);

  // 新增区域 + 自动创建房间（委托给调用方提供 handleAddRegion 回调）
  const wrappedHandleAddRegion = useCallback(async (handleAddRegion) => {
    const savedZone = await handleAddRegion();
    const curRegions = regionsRef.current;
    const zoneId = savedZone?.id || curRegions[curRegions.length - 1]?.id;
    if (zoneId) {
      setSelectedZoneId(zoneId);
    }
    return zoneId;
  }, [setSelectedZoneId]);

  return {
    handleZoneUpdate,
    handleZoneDelete,
    wrappedHandleAddRegion,
  };
}
