import { useCallback, useRef } from 'react';

const WALL_ATTENUATION = 15;
const FREE_SPACE_LOSS = 2.5;

function lineIntersects(x1, y1, x2, y2, x3, y3, x4, y4) {
  const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (d === 0) return false;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}

function renderHeatmap(routerPositions, roomZones, canvasWidth, canvasHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(canvasWidth, canvasHeight);

  for (let py = 0; py < canvasHeight; py++) {
    for (let px = 0; px < canvasWidth; px++) {
      let maxSignal = -Infinity;
      for (const router of routerPositions) {
        const dx = px - router.x;
        const dy = py - router.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let wallCrossings = 0;
        for (const zone of roomZones) {
          const pts = zone.points || [];
          if (pts.length < 2) continue;
          for (let i = 0; i < pts.length; i++) {
            const j = (i + 1) % pts.length;
            if (lineIntersects(router.x, router.y, px, py, pts[i].x, pts[i].y, pts[j].x, pts[j].y)) {
              wallCrossings++;
            }
          }
        }

        const signal = router.power - FREE_SPACE_LOSS * Math.log10(Math.max(dist, 1)) * 20 - wallCrossings * WALL_ATTENUATION;
        if (signal > maxSignal) maxSignal = signal;
      }

      const norm = Math.max(0, Math.min(1, (Math.max(maxSignal, -90) + 90) / 60));
      const idx = (py * canvasWidth + px) * 4;
      imageData.data[idx] = Math.round(100 + norm * 0);
      imageData.data[idx + 1] = Math.round(100 + norm * 122);
      imageData.data[idx + 2] = Math.round(200 + norm * 55);
      imageData.data[idx + 3] = Math.round(norm * 120);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL();
}

export default function useNetworkHeatmap() {
  const cache = useRef({});

  const generateHeatmap = useCallback((routers, zones, width, height) => {
    if (routers.length === 0) return null;
    const key = `${JSON.stringify(routers)}_${width}_${height}`;
    if (cache.current[key]) return cache.current[key];

    const imgSrc = renderHeatmap(routers, zones, width, height);
    const img = new window.Image();
    img.src = imgSrc;
    cache.current[key] = img;
    return img;
  }, []);

  const clearCache = useCallback(() => { cache.current = {}; }, []);

  return { generateHeatmap, clearCache };
}
