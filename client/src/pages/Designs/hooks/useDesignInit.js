import { useEffect, useRef } from 'react';
import request from '../../../utils/request';
import { generateDesignTitle } from '../../../utils/designTitle';

/**
 * Initialization hook for CanvasDesign: loads customer prefilled data,
 * existing design data, design views, and sets up the Escape-key handler.
 */
export default function useDesignInit({
  id,
  prefilledCustomerId,
  designTitle, setDesignTitle,
  setPrefilledCustomerName,
  setFloorPlanUrl,
  setHideModel,
  setPaperSize,
  setCanvasDevices,
  setRegions,
  setAnnotations,
  setViews,
  selectedProduct, setSelectedProduct,
  setGhostPos,
  }) {
  // Internal design ID — avoids re-render flicker when auto-creating a new design
  const designIdRef = useRef(id);
  useEffect(() => { designIdRef.current = id; }, [id]);
  const getDesignId = () => id || designIdRef.current;

  const customerTitleRef = useRef('');
  const loadedRef = useRef(false);

  // —— Customer prefilled loading ——
  useEffect(() => {
    if (!prefilledCustomerId) return;
    request.get(`/customers/${prefilledCustomerId}`).then(res => {
      const c = res?.data;
      if (!c) return;
      setPrefilledCustomerName(c.name || '');
      const title = generateDesignTitle(c, 'design');
      customerTitleRef.current = title;
      if (!designTitle || designTitle.startsWith('设计方案_')) {
        setDesignTitle(title);
      }
    }).catch(() => {});
  }, [prefilledCustomerId]);

  // —— Load design if editing existing; enable auto-save immediately for new designs ——
  useEffect(() => {
    if (!id) {
      // New design — no data to load, enable auto-save after short delay
      const t = setTimeout(() => { loadedRef.current = true; }, 300);
      return () => clearTimeout(t);
    }
    loadedRef.current = false;
    request.get(`/designs/${id}`).then(res => {
      const d = res?.code === 200 ? res.data : null;
      if (!d) { loadedRef.current = true; return; }
      setFloorPlanUrl(d.file_path || '');
      setDesignTitle(d.title || '');
      setHideModel(d.hide_model === 1);
      if (d.paper_size) setPaperSize(d.paper_size);
      if (d.items) {
        try {
          const data = typeof d.items === 'string' ? JSON.parse(d.items) : d.items;
          if (Array.isArray(data)) {
            setCanvasDevices(data.map((item, i) => ({ ...item, id: item.id || Date.now() + i })));
          } else {
            setCanvasDevices((data.devices || []).map((item, i) => ({ ...item, id: item.id || Date.now() + i })));
            setRegions(data.regions || []);
            setAnnotations(data.annotations || []);
            if (data.paperSize) setPaperSize(data.paperSize);
          }
        } catch {}
      }
      setTimeout(() => { loadedRef.current = true; }, 500);
    }).catch(() => { loadedRef.current = true; });
  }, [id]);

  // —— Load design views ——
  useEffect(() => {
    request.get('/design-views').then(res => {
      const list = (res?.data?.list || res?.data || []);
      setViews(Array.isArray(list) ? list : []);
    }).catch(() => {});
  }, []);

  // —— Escape key to deselect product + clear ghost on deselect ——
  useEffect(() => {
    if (!selectedProduct) { setGhostPos(null); return; }
    const onKey = (e) => { if (e.key === 'Escape') { setSelectedProduct(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProduct]);

  return { designIdRef, getDesignId, customerTitleRef, loadedRef };
}
