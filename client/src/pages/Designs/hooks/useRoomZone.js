import { useState, useCallback, useEffect } from 'react';
import request from '../../../utils/request';

export default function useRoomZone(designId) {
  const [zones, setZones] = useState([]);
  const [editingZone, setEditingZone] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchZones = useCallback(async () => {
    if (!designId) return;
    setLoading(true);
    try {
      const res = await request.get('/design-room-zones', { params: { design_id: designId } });
      setZones(res.data.data || []);
    } catch (err) {
      console.error('获取房间区域失败', err);
    } finally {
      setLoading(false);
    }
  }, [designId]);

  // 初始加载：designId 变化时自动拉取区域列表
  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  const addZone = useCallback(async ({ floor_id, room_name, points, color, opacity }) => {
    try {
      const res = await request.post('/design-room-zones', {
        design_id: designId, floor_id, room_name, points, color, opacity,
      });
      await fetchZones();
      return res.data.data;
    } catch (err) {
      console.error('创建房间区域失败', err);
      return null;
    }
  }, [designId, fetchZones]);

  const updateZone = useCallback(async (id, data) => {
    await request.put(`/design-room-zones/${id}`, data);
    await fetchZones();
  }, [fetchZones]);

  const deleteZone = useCallback(async (id) => {
    await request.delete(`/design-room-zones/${id}`);
    await fetchZones();
  }, [fetchZones]);

  return {
    zones, loading, editingZone, setEditingZone,
    fetchZones, addZone, updateZone, deleteZone,
  };
}
