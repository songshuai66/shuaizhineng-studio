import { useEffect, useRef } from 'react';
import request from '../../../utils/request';

/**
 * Canvas 草稿持久化（后端 design_drafts 表 + sessionStorage 兜底）。
 *
 * 策略：
 * - 画布内容变化时 2s 后同时写入后端 API 和 sessionStorage
 * - SPA 路由切换时立即写入
 * - 页面加载时优先从后端恢复，失败则回退 sessionStorage
 * - 手动保存方案后清除草稿（后端+本地）
 * - 使用 serializedRef 对比避免无效写入
 */
export default function useCanvasDraft({
  id, dirty,
  canvasDevices, setCanvasDevices,
  regions, setRegions,
  annotations, setAnnotations,
  floors, setFloors,
  currentFloorId, setCurrentFloorId,
  floorCache, setFloorCache,
  floorPlanUrl, setFloorPlanUrl,
  floorPlanNaturalSize, setFloorPlanNaturalSize,
  designTitle, setDesignTitle,
  paperSize, setPaperSize,
  maskOpacity, setMaskOpacity,
  iconSize, setIconSize,
  hideModel, setHideModel,
  currentView, setCurrentView,
}) {
  const userId = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').id; } catch { return 0; } })();
  const key = `draft_canvas_design_${userId}_${id}`;

  // Refs for data and serialization tracking
  const dataRef = useRef({});
  const lastSavedRef = useRef('');

  // Sync dataRef on every render
  dataRef.current = {
    canvasDevices, regions, annotations, floors,
    currentFloorId, floorCache, floorPlanUrl, floorPlanNaturalSize,
    designTitle, paperSize, maskOpacity, iconSize, hideModel, currentView,
  };

  const getDraftData = () => dataRef.current;

  const writeDraft = () => {
    const serialized = JSON.stringify(dataRef.current);
    if (serialized === lastSavedRef.current) return;
    try {
      sessionStorage.setItem(key, serialized);
      lastSavedRef.current = serialized;
    } catch { /* quota exceeded */ }
  };

  // 保存到后端
  const saveToServer = (data) => {
    request.post('/design-drafts', {
      page_type: 'canvas_design',
      design_id: id ? Number(id) : null,
      draft_data: data,
    }).catch(() => { /* 静默失败 */ });
  };

  // 持久化到本地 + 后端
  const persist = () => {
    writeDraft();
    saveToServer(getDraftData());
  };

  // 批量恢复草稿数据
  const restoreDraft = (data) => {
    const setters = [
      [data.canvasDevices?.length, setCanvasDevices, data.canvasDevices],
      [data.regions?.length, setRegions, data.regions],
      [data.annotations?.length, setAnnotations, data.annotations],
      [data.floors?.length, setFloors, data.floors],
      [data.currentFloorId != null, setCurrentFloorId, data.currentFloorId],
      [data.floorCache, setFloorCache, data.floorCache],
      [data.floorPlanUrl, setFloorPlanUrl, data.floorPlanUrl],
      [data.floorPlanNaturalSize, setFloorPlanNaturalSize, data.floorPlanNaturalSize],
      [data.designTitle, setDesignTitle, data.designTitle],
      [data.paperSize, setPaperSize, data.paperSize],
      [data.maskOpacity != null, setMaskOpacity, data.maskOpacity],
      [data.iconSize != null, setIconSize, data.iconSize],
      [data.hideModel != null, setHideModel, data.hideModel],
      [data.currentView, setCurrentView, data.currentView],
    ];
    setters.forEach(([condition, setter, value]) => {
      if (condition) setter(value);
    });
  };

  // 页面加载时恢复草稿（后端优先，sessionStorage 兜底）
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // 1) 尝试后端恢复
      try {
        const params = { page_type: 'canvas_design' };
        if (id) params.design_id = Number(id);
        const res = await request.get('/design-drafts', { params });
        if (!cancelled && res?.data?.draft_data) {
          restoreDraft(res.data.draft_data);
          return;
        }
      } catch { /* 后端不可用 → 回退本地 */ }

      // 2) 回退 sessionStorage
      try {
        const raw = sessionStorage.getItem(key);
        if (!cancelled && raw) {
          restoreDraft(JSON.parse(raw));
        }
      } catch { /* corrupted */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 数据变化时 2s 防抖持久化
  useEffect(() => {
    if (!dirty) return;
    if (sessionStorage.getItem('draft_skip_save') === '1') return;
    const timer = setTimeout(persist, 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, canvasDevices, regions, annotations, floors, currentFloorId, designTitle]);

  // 卸载时立即写入
  useEffect(() => {
    return () => {
      if (!dirty) return;
      if (sessionStorage.getItem('draft_skip_save') === '1') return;
      persist();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, key]);

  // 手动保存后清除草稿（后端 + 本地）
  useEffect(() => {
    if (!dirty) {
      try {
        sessionStorage.removeItem(key);
        lastSavedRef.current = '';
      } catch { /* ignore */ }
      request.delete('/design-drafts', {
        params: { page_type: 'canvas_design', design_id: id ? Number(id) : null },
      }).catch(() => {});
    }
  }, [dirty, key]);

  return null;
}
