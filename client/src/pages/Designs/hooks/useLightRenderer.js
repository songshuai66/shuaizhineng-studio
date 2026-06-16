import { useCallback, useRef } from 'react';

function renderGlowToImage(shape, params, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (shape === 'circle') {
    const cx = size / 2, cy = size / 2, r = size / 2;
    const gradient = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
    gradient.addColorStop(0, 'rgba(255, 200, 50, 0.85)');
    gradient.addColorStop(0.2, 'rgba(255, 180, 30, 0.5)');
    gradient.addColorStop(0.5, 'rgba(255, 150, 0, 0.15)');
    gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  } else if (shape === 'rect') {
    const { w, h } = params;
    const rw = w || size * 1.5;
    const rh = h || size * 0.4;
    const gradient = ctx.createLinearGradient((size - rw) / 2, size / 2, (size + rw) / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 200, 50, 0)');
    gradient.addColorStop(0.3, 'rgba(255, 200, 50, 0.6)');
    gradient.addColorStop(0.5, 'rgba(255, 200, 50, 0.9)');
    gradient.addColorStop(0.7, 'rgba(255, 200, 50, 0.6)');
    gradient.addColorStop(1, 'rgba(255, 200, 50, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect((size - rw) / 2, (size - rh) / 2, rw, rh);
  } else if (shape === 'line') {
    const { points } = params;
    if (points && points.length > 1) {
      ctx.strokeStyle = 'rgba(255, 200, 100, 0.7)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255, 180, 30, 0.6)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
    }
  }

  return canvas.toDataURL();
}

export default function useLightRenderer() {
  const cache = useRef({});

  const renderLight = useCallback((shape, params, size = 120) => {
    const key = `${shape}_${JSON.stringify(params)}_${size}`;
    if (cache.current[key]) return cache.current[key];

    const imgSrc = renderGlowToImage(shape, params, size);
    const img = new window.Image();
    img.src = imgSrc;
    cache.current[key] = img;
    return img;
  }, []);

  const clearCache = useCallback(() => {
    cache.current = {};
  }, []);

  return { renderLight, clearCache };
}
