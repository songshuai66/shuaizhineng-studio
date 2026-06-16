import React, { useState, useEffect, useCallback, useRef } from 'react';
import { message, notification, Button } from 'antd';
import request from '../../../utils/request';
import { useCanvasHistory } from './useCanvasHistory';

/**
 * Save / auto-save / undo / redo / snapshot logic for CanvasDesign.
 *
 * Props:
 *  designIdRef   — ref mirroring route param `id` (updated via useEffect)
 *  getDesignId   — () => id || designIdRef.current
 *  loadedRef     — ref set to true after initial data load (guards auto-save)
 *  searchParams  — URLSearchParams for updating the URL after first POST
 *  floors        — floor array (saved alongside the design)
 *  canvasDevices / setCanvasDevices
 *  regions       / setRegions
 *  annotations   / setAnnotations
 *  paperSize, floorPlanUrl, designTitle, currentView, hideModel
 *  customerTitleRef — ref with fallback title generated from customer name
 */
export default function useDesignSave({
  designIdRef,
  getDesignId,
  searchParams,
  floors,
  canvasDevices, setCanvasDevices,
  regions, setRegions,
  annotations, setAnnotations,
  paperSize, floorPlanUrl, designTitle,
  currentView, hideModel,
  customerTitleRef,
  dirty, setDirty,
}) {
  // —— History (undo / redo stack) ——
  const { push, undo, redo, canUndo, canRedo } = useCanvasHistory();

  // —— Save indicators ——
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  // —— Refs for stable keyboard-shortcut handlers ——
  const handleUndoRef = useRef(null);
  const handleRedoRef = useRef(null);

  // ========== Snapshot ==========

  const saveSnapshot = useCallback(() => {
    push(JSON.parse(JSON.stringify({ canvasDevices, regions, annotations })));
  }, [canvasDevices, regions, annotations, push]);

  // ========== Undo / Redo ==========

  const handleUndo = useCallback(() => {
    const snapshot = undo();
    if (snapshot) {
      setCanvasDevices(snapshot.canvasDevices || []);
      setRegions(snapshot.regions || []);
      setAnnotations(snapshot.annotations || []);
      setDirty(true);
    }
  }, [undo, setCanvasDevices, setRegions, setAnnotations, setDirty]);

  const handleRedo = useCallback(() => {
    const snapshot = redo();
    if (snapshot) {
      setCanvasDevices(snapshot.canvasDevices || []);
      setRegions(snapshot.regions || []);
      setAnnotations(snapshot.annotations || []);
      setDirty(true);
    }
  }, [redo, setCanvasDevices, setRegions, setAnnotations, setDirty]);

  // Keep refs in sync for the keyboard listener (stable identity, always-current value)
  handleUndoRef.current = handleUndo;
  handleRedoRef.current = handleRedo;

  // —— Ctrl+Z / Ctrl+Y ——
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndoRef.current?.();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedoRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ========== Save payload builder ==========

  const buildSavePayload = useCallback((status = '草稿') => {
    const totalAmount = canvasDevices.reduce((s, d) => s + (d.retail_price || 0) * (d.quantity || 0), 0);
    const totalCost = canvasDevices.reduce((s, d) => s + (d.cost_price || 0) * (d.quantity || 0), 0);
    return {
      title: designTitle || customerTitleRef.current || `设计方案_${new Date().toLocaleDateString()}`,
      file_path: floorPlanUrl,
      items: JSON.stringify({ devices: canvasDevices, regions, annotations, paperSize }),
      total_price: totalAmount, cost_price: totalCost,
      profit_price: totalAmount - totalCost,
      design_view_id: currentView !== 'all' ? parseInt(currentView) : null,
      hide_model: hideModel ? 1 : 0,
      status,
      paper_size: paperSize,
      design_type: 'canvas',
    };
  }, [canvasDevices, regions, annotations, paperSize, floorPlanUrl, designTitle, currentView, hideModel, customerTitleRef]);

  // ========== Silent save (no feedback, used for floor plan upload etc.) ==========

  const silentSave = useCallback(async (filePathOverride) => {
    if (savingRef.current) return;
    savingRef.current = true;
    const payload = buildSavePayload('草稿');
    if (filePathOverride) payload.file_path = filePathOverride;
    try {
      const currentId = getDesignId();
      if (currentId) {
        await request.put(`/designs/${currentId}`, payload);
      } else {
        const res = await request.post('/designs', payload);
        const newId = res?.data?.id || res?.id;
        if (newId) {
          designIdRef.current = newId;
          window.history.replaceState(null, '', `/designs/canvas/${newId}?${searchParams.toString()}`);
        }
      }
      if (floors.length > 0) {
        request.put('/design-floors/batch', { floors }).catch(() => {});
      }
    } catch { /* silent */ }
    savingRef.current = false;
  }, [buildSavePayload, getDesignId, designIdRef, searchParams, floors]);

  // ========== Manual save (always shows feedback) ==========

  const handleSave = useCallback(async () => {
    setSaving(true);
    const payload = buildSavePayload('初稿');
    try {
      const currentId = getDesignId();
      let savedId = currentId;
      if (currentId) {
        await request.put(`/designs/${currentId}`, payload);
      } else {
        const res = await request.post('/designs', payload);
        const newId = res?.data?.id || res?.id;
        if (newId) {
          designIdRef.current = newId;
          window.history.replaceState(null, '', `/designs/canvas/${newId}?${searchParams.toString()}`);
          savedId = newId;
        }
      }
      message.success('方案已保存');
      setDirty(false);
      if (savedId) {
        notification.success({
          message: '方案已保存',
          description: '是否立即导出方案书？',
          btn: React.createElement(Button, { size: 'small', type: 'primary', onClick: () => window.open(`/designs/export-canvas/${savedId}`, '_blank') }, '导出方案书'),
          duration: 5,
        });
      }
      if (floors.length > 0) {
        request.put('/design-floors/batch', { floors }).catch(() => {});
      }
    } catch { message.error('保存失败'); }
    setSaving(false);
  }, [buildSavePayload, getDesignId, designIdRef, searchParams, floors]);

  // ========== Auto-save removed — sessionStorage draft handles temp persistence ==========

  return {
    canUndo, canRedo,
    handleUndo, handleRedo,
    buildSavePayload,
    handleSave, silentSave,
    saveSnapshot,
    saving, setSaving,
  };
}
