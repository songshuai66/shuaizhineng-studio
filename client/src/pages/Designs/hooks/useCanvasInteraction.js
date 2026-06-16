import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Canvas交互逻辑 hook：缩放、平移、坐标转换
 * 从 FloorPlanCanvas 提取，减少组件代码约150行
 */
export default function useCanvasInteraction({ stageWidth, stageHeight, paperLayout, floorPlanUrl, floorPlanInfo, floorPlanImage, onZoomChange, stageRef }) {
  const w = stageWidth || 800;
  const h = stageHeight || 600;

  // Paper layout: undefined/null = no paper (full-stage), defined = paper mode
  const pl = paperLayout || { x: 0, y: 0, width: w, height: h };
  const hasPaper = !!paperLayout;

  // Image fitted info: compute position/size for floor plan image within container
  const imgInfo = (() => {
    if (floorPlanInfo) return floorPlanInfo;
    if (floorPlanImage && floorPlanImage.naturalWidth) {
      const containerW = hasPaper ? pl.width : w;
      const containerH = hasPaper ? pl.height : h;
      const containerX = hasPaper ? pl.x : 0;
      const containerY = hasPaper ? pl.y : 0;
      const maxW = containerW * 0.9;
      const maxH = containerH * 0.9;
      const scale = Math.min(maxW / floorPlanImage.naturalWidth, maxH / floorPlanImage.naturalHeight);
      return {
        x: containerX + (containerW - floorPlanImage.naturalWidth * scale) / 2,
        y: containerY + (containerH - floorPlanImage.naturalHeight * scale) / 2,
        width: floorPlanImage.naturalWidth * scale,
        height: floorPlanImage.naturalHeight * scale,
      };
    }
    return null;
  })();

  // Zoom / pan state
  const [scale, setScale] = useState(1);
  const [stageX, setStageX] = useState(0);
  const [stageY, setStageY] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const didPanRef = useRef(false);
  const lastAutoZoomUrlRef = useRef(null);

  const screenToStagePos = useCallback((screenX, screenY) => ({
    x: (screenX - stageX) / scale,
    y: (screenY - stageY) / scale,
  }), [scale, stageX, stageY]);

  const zoomBy = useCallback((delta, centerX, centerY) => {
    setScale(prev => {
      const next = delta > 0
        ? Math.max(0.15, prev - 0.08)
        : Math.min(6, prev + 0.08);
      const cx = centerX ?? w / 2;
      const cy = centerY ?? h / 2;
      const mouseTo = { x: (cx - stageX) / prev, y: (cy - stageY) / prev };
      setStageX(cx - mouseTo.x * next);
      setStageY(cy - mouseTo.y * next);
      return next;
    });
  }, [w, h, stageX, stageY]);

  const handleWheel = useCallback((e) => {
    e.evt.preventDefault();
    const stage = stageRef?.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (pointer) {
      zoomBy(e.evt.deltaY, pointer.x, pointer.y);
    }
  }, [zoomBy, stageRef]);

  const zoomIn = useCallback(() => zoomBy(-1), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1), [zoomBy]);
  const zoomReset = useCallback(() => { setScale(1); setStageX(0); setStageY(0); }, []);

  useEffect(() => { onZoomChange?.(scale); }, [scale, onZoomChange]);

  // Pan via drag on empty canvas — window mouseup listener
  useEffect(() => {
    if (!isPanning) return;
    const handleWindowMouseUp = () => setIsPanning(false);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => window.removeEventListener('mouseup', handleWindowMouseUp);
  }, [isPanning]);

  const handleStageMouseDown = useCallback((e) => {
    if (e.target !== e.currentTarget) return;
    didPanRef.current = false;
    setIsPanning(true);
    panStartRef.current = { x: e.evt.clientX, y: e.evt.clientY };
    panOffsetRef.current = { x: stageX, y: stageY };
  }, [stageX, stageY]);

  const handleStageMouseMove = useCallback((e) => {
    if (!isPanning) return;
    const dx = e.evt.clientX - panStartRef.current.x;
    const dy = e.evt.clientY - panStartRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) didPanRef.current = true;
    setStageX(panOffsetRef.current.x + dx);
    setStageY(panOffsetRef.current.y + dy);
  }, [isPanning]);

  const handleStageMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  // Auto-zoom to fit floor plan when image changes (upload/switch floor)
  useEffect(() => {
    if (!floorPlanUrl || !imgInfo) return;
    const key = `${floorPlanUrl}__${imgInfo.width}x${imgInfo.height}`;
    if (key === lastAutoZoomUrlRef.current) return;
    lastAutoZoomUrlRef.current = key;
    const fitScale = Math.min((w * 0.75) / imgInfo.width, (h * 0.75) / imgInfo.height, 2.5);
    const cx = imgInfo.x + imgInfo.width / 2;
    const cy = imgInfo.y + imgInfo.height / 2;
    setScale(Math.max(0.3, fitScale));
    setStageX(w / 2 - cx * fitScale);
    setStageY(h / 2 - cy * fitScale);
  }, [floorPlanUrl, imgInfo, w, h]);

  const zoomCenter = useCallback(() => {
    if (!imgInfo) { setScale(1); setStageX(0); setStageY(0); return; }
    const fitScale = Math.min((w * 0.75) / imgInfo.width, (h * 0.75) / imgInfo.height, 2.5);
    const cx = imgInfo.x + imgInfo.width / 2;
    const cy = imgInfo.y + imgInfo.height / 2;
    setScale(Math.max(0.3, fitScale));
    setStageX(w / 2 - cx * fitScale);
    setStageY(h / 2 - cy * fitScale);
  }, [imgInfo, w, h]);

  // Convert percentage (0-100) to stage pixel position
  const toPixel = (pctX, pctY) => {
    if (hasPaper) {
      return {
        x: pl.x + (pctX / 100) * pl.width,
        y: pl.y + (pctY / 100) * pl.height,
      };
    }
    if (imgInfo) {
      return {
        x: imgInfo.x + (pctX / 100) * imgInfo.width,
        y: imgInfo.y + (pctY / 100) * imgInfo.height,
      };
    }
    return { x: (pctX / 100) * w, y: (pctY / 100) * h };
  };

  // Convert stage pixel to percentage (0-100), clamped
  const toPercent = (pixelX, pixelY) => {
    let pctX, pctY;
    if (hasPaper) {
      pctX = ((pixelX - pl.x) / pl.width) * 100;
      pctY = ((pixelY - pl.y) / pl.height) * 100;
    } else if (imgInfo) {
      pctX = ((pixelX - imgInfo.x) / imgInfo.width) * 100;
      pctY = ((pixelY - imgInfo.y) / imgInfo.height) * 100;
    } else {
      pctX = (pixelX / w) * 100;
      pctY = (pixelY / h) * 100;
    }
    return {
      x: parseFloat(Math.max(0, Math.min(100, pctX)).toFixed(1)),
      y: parseFloat(Math.max(0, Math.min(100, pctY)).toFixed(1)),
    };
  };

  // Width/height helper: convert percentage-based size to pixels
  const toSize = (pctW, pctH) => {
    if (hasPaper) {
      return {
        w: (pctW / 100) * pl.width,
        h: (pctH / 100) * pl.height,
      };
    }
    if (imgInfo) {
      return {
        w: (pctW / 100) * imgInfo.width,
        h: (pctH / 100) * imgInfo.height,
      };
    }
    return { w: pctW, h: pctH };
  };

  return {
    scale, stageX, stageY, isPanning, setIsPanning,
    zoomIn, zoomOut, zoomReset, zoomCenter,
    handleWheel, handleStageMouseDown, handleStageMouseMove, handleStageMouseUp,
    toPixel, toPercent, toSize,
    hasPaper, pl, imgInfo,
    screenToStagePos,
    didPanRef,
  };
}
