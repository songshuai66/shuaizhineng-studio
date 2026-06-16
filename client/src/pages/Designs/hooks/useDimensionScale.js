import { useState, useCallback } from 'react';
import request from '../../../utils/request';

export default function useDimensionScale(designId) {
  const [scaleRatio, setScaleRatio] = useState(0);
  const [rulerStart, setRulerStart] = useState(null);
  const [rulerEnd, setRulerEnd] = useState(null);

  const fetchScale = useCallback(async () => {
    if (!designId) return;
    try {
      const res = await request.get(`/designs/${designId}/scale`);
      setScaleRatio(res.data.data?.scale_ratio || 0);
    } catch (err) {
      console.error('获取比例尺失败', err);
    }
  }, [designId]);

  const calibrate = useCallback(async (pixelLength, realMeters) => {
    const ratio = pixelLength / realMeters;
    setScaleRatio(ratio);
    if (designId) {
      await request.put(`/designs/${designId}/scale`, { scale_ratio: ratio });
    }
  }, [designId]);

  const getRealDistance = useCallback((pixelDist) => {
    if (!scaleRatio) return null;
    return pixelDist / scaleRatio;
  }, [scaleRatio]);

  const getPixelDistance = useCallback((realMeters) => {
    return realMeters * scaleRatio;
  }, [scaleRatio]);

  const clearRuler = useCallback(() => {
    setRulerStart(null);
    setRulerEnd(null);
  }, []);

  return {
    scaleRatio, rulerStart, rulerEnd,
    setRulerStart, setRulerEnd,
    fetchScale, calibrate,
    getRealDistance, getPixelDistance,
    clearRuler,
  };
}
