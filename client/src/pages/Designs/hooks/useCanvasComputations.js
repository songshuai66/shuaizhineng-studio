import { useMemo, useEffect, useCallback } from 'react';
import { getPaperLayout } from '../constants';

/**
 * Derived computations and effects for the canvas design page.
 * Extracted to keep CanvasDesign.jsx under 300 lines.
 */
export default function useCanvasComputations({
  views, currentView, selectedRoom, floors,
  floorPlanNaturalSize, paperSize,
  setCanvasDevices,
  stageRef, id, navigate,
  setPreviewImage, setFloorPlanPreviewVisible,
}) {
  // —— View options for the top bar dropdown ——
  const viewOptions = [
    { label: '全部设备', value: 'all' },
    ...views.map(v => ({ label: v.name, value: String(v.id) })),
  ];

  // —— Current view's filter categories ——
  const currentViewData = currentView === 'all' ? null : views.find(v => String(v.id) === currentView);
  const viewCategories = currentViewData
    ? (() => { try { return JSON.parse(currentViewData.filter_categories || '[]'); } catch { return []; } })()
    : [];

  // —— Highlighted room name for selected room ——
  const highlightRoomName = useMemo(() => {
    if (!selectedRoom) return null;
    const floor = floors.find(f => f.id === selectedRoom.floorId);
    const room = floor?.rooms?.find(r => r.id === selectedRoom.roomId);
    return room?.name || null;
  }, [selectedRoom, floors]);

  // —— Stage dimensions ——
  const stageWidth = window.innerWidth - 400;
  const stageHeight = window.innerHeight - 180;

  // —— Compute fitted floor plan image size (maintain ratio, max 90% of canvas) ——
  const floorPlanInfo = useMemo(() => {
    if (!floorPlanNaturalSize) return null;
    const maxW = stageWidth * 0.9;
    const maxH = stageHeight * 0.9;
    const scale = Math.min(maxW / floorPlanNaturalSize.width, maxH / floorPlanNaturalSize.height);
    return {
      x: (stageWidth - floorPlanNaturalSize.width * scale) / 2,
      y: (stageHeight - floorPlanNaturalSize.height * scale) / 2,
      width: floorPlanNaturalSize.width * scale,
      height: floorPlanNaturalSize.height * scale,
    };
  }, [floorPlanNaturalSize, stageWidth, stageHeight]);

  // —— Paper layout: compute paper position & size within stage ——
  const paperLayout = useMemo(() => {
    return getPaperLayout(stageWidth, stageHeight, paperSize);
  }, [stageWidth, stageHeight, paperSize]);

  // —— Clamp device positions when paper size changes ——
  useEffect(() => {
    setCanvasDevices(prev => prev.map(d => {
      let modified = false;
      let x = d.x, y = d.y;
      if (x > 100) { x = 100; modified = true; }
      if (y > 100) { y = 100; modified = true; }
      if (x < 0) { x = 0; modified = true; }
      if (y < 0) { y = 0; modified = true; }
      return modified ? { ...d, x, y } : d;
    }));
  }, [paperSize]); // eslint-disable-line react-hooks/exhaustive-deps

  // —— Export handler ——
  const handleExport = useCallback(() => {
    if (stageRef?.current && id) {
      try {
        const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
        sessionStorage.setItem(`canvas-export-${id}`, JSON.stringify({ stageImage: dataUrl }));
      } catch { /* ignore */ }
    }
    navigate(`/designs/export-canvas/${id}`);
  }, [stageRef, id, navigate]);

  // —— Fullscreen preview ——
  const handlePreviewClick = useCallback(() => {
    if (stageRef?.current) {
      try {
        const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
        setPreviewImage(dataUrl);
      } catch { setPreviewImage(null); }
    }
    setFloorPlanPreviewVisible(true);
  }, [stageRef, setPreviewImage, setFloorPlanPreviewVisible]);

  const handlePreviewClose = useCallback(() => {
    setFloorPlanPreviewVisible(false);
    setPreviewImage(null);
  }, [setFloorPlanPreviewVisible, setPreviewImage]);

  return {
    viewOptions, viewCategories, currentViewData,
    highlightRoomName,
    stageWidth, stageHeight,
    floorPlanInfo, paperLayout,
    handleExport,
    handlePreviewClick, handlePreviewClose,
  };
}
