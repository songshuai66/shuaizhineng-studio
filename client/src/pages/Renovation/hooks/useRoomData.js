import { useState, useCallback } from 'react';

export default function useRoomData(initialRooms = []) {
  const [rooms, setRooms] = useState(initialRooms);

  const addRoom = useCallback((name = '新房间') => {
    setRooms(prev => [...prev, {
      _key: `room_${Date.now()}`,
      name,
      ground_area: 0,
      wall_area: 0,
      ceiling_area: 0,
      sort_order: prev.length,
    }]);
  }, []);

  const removeRoom = useCallback((key) => {
    setRooms(prev => prev.filter(r => r._key !== key));
  }, []);

  const updateRoom = useCallback((key, field, value) => {
    setRooms(prev => prev.map(r => r._key === key ? { ...r, [field]: value } : r));
  }, []);

  const getTotalArea = useCallback(() => {
    return rooms.reduce((sum, r) => sum + (r.ground_area || 0), 0);
  }, [rooms]);

  const resetRooms = useCallback((data) => {
    const roomsWithKey = (data || []).map(r => ({ ...r, _key: r._key || `room_${r.id || Date.now()}_${Math.random()}` }));
    setRooms(roomsWithKey);
  }, []);

  return { rooms, setRooms, addRoom, removeRoom, updateRoom, getTotalArea, resetRooms };
}
