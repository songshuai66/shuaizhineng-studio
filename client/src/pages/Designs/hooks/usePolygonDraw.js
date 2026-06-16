import { useState, useCallback, useRef } from 'react';

const SNAP_ANGLE = 15; // ±15° 正交吸附阈值

function snapToOrtho(prev, current) {
  const dx = current.x - prev.x;
  const dy = current.y - prev.y;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return current;
  const angle = Math.atan2(Math.abs(dy), Math.abs(dx)) * (180 / Math.PI);
  if (angle < SNAP_ANGLE) return { x: current.x, y: prev.y };
  if (angle > 90 - SNAP_ANGLE) return { x: prev.x, y: current.y };
  return current;
}

export default function usePolygonDraw({ onComplete, enabled = false }) {
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState([]);
  const [currentPos, setCurrentPos] = useState(null);
  const [snapInfo, setSnapInfo] = useState(null);
  const shiftRef = useRef(false);

  const startDrawing = useCallback(() => {
    setDrawing(true);
    setPoints([]);
    setCurrentPos(null);
    setSnapInfo(null);
  }, []);

  const addPoint = useCallback((pos) => {
    setPoints(prev => {
      const last = prev[prev.length - 1];
      let snapped = pos;
      if (last && !shiftRef.current) {
        snapped = snapToOrtho(last, pos);
      }
      return [...prev, snapped];
    });
  }, []);

  const moveCursor = useCallback((pos) => {
    setCurrentPos(pos);
    const last = points[points.length - 1];
    if (last && !shiftRef.current) {
      const snapped = snapToOrtho(last, pos);
      setSnapInfo({ snapped, isHorizontal: Math.abs(snapped.y - last.y) < 1 });
    } else {
      setSnapInfo(null);
    }
  }, [points]);

  const closePolygon = useCallback(() => {
    if (points.length < 3) return;
    setDrawing(false);
    onComplete?.([...points]);
    setPoints([]);
    setCurrentPos(null);
    setSnapInfo(null);
  }, [points, onComplete]);

  const cancelDrawing = useCallback(() => {
    setDrawing(false);
    setPoints([]);
    setCurrentPos(null);
    setSnapInfo(null);
  }, []);

  const undoLastPoint = useCallback(() => {
    setPoints(prev => prev.slice(0, -1));
  }, []);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Shift') shiftRef.current = true;
    if (e.key === 'Escape' && drawing) cancelDrawing();
    if (e.key === 'Backspace' && drawing) undoLastPoint();
    if (e.key === 'Enter' && drawing) closePolygon();
  }, [drawing, cancelDrawing, undoLastPoint, closePolygon]);

  const handleKeyUp = useCallback((e) => {
    if (e.key === 'Shift') shiftRef.current = false;
  }, []);

  return {
    drawing, points, currentPos, snapInfo,
    startDrawing, addPoint, moveCursor,
    closePolygon, cancelDrawing, undoLastPoint,
    handleKeyDown, handleKeyUp,
  };
}
