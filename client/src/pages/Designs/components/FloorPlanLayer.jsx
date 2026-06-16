import React from 'react';
import { Layer, Image as KonvaImage, Rect } from 'react-konva';
import { useImage } from './DeviceIcon';

export default function FloorPlanLayer({
  floorPlanUrl,
  floorPlanInfo,
  maskOpacity = 30,
  darkOverlay = false,
  visible = true,
  canvasWidth = 800,
  canvasHeight = 600,
}) {
  const image = useImage(floorPlanUrl || '');

  if (!visible) return null;

  return (
    <Layer listening={false}>
      {darkOverlay ? (
        <Rect x={0} y={0} width={canvasWidth} height={canvasHeight} fill="black" opacity={0.55} />
      ) : (
        <Rect x={0} y={0} width={canvasWidth} height={canvasHeight} fill="#f5f5f7" />
      )}

      {image && floorPlanInfo && (
        <>
          <KonvaImage image={image}
            x={floorPlanInfo.x} y={floorPlanInfo.y}
            width={floorPlanInfo.width} height={floorPlanInfo.height}
            opacity={darkOverlay ? 0.15 : (1 - maskOpacity / 100)} />
          {!darkOverlay && (
            <Rect x={floorPlanInfo.x} y={floorPlanInfo.y}
              width={floorPlanInfo.width} height={floorPlanInfo.height}
              fill="white" opacity={maskOpacity / 100} />
          )}
        </>
      )}

      {image && !floorPlanInfo && (() => {
        const maxW = canvasWidth * 0.9;
        const maxH = canvasHeight * 0.9;
        const scale = Math.min(maxW / image.naturalWidth, maxH / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        return (
          <KonvaImage image={image}
            x={(canvasWidth - w) / 2} y={(canvasHeight - h) / 2}
            width={w} height={h}
            opacity={darkOverlay ? 0.15 : (1 - maskOpacity / 100)} />
        );
      })()}
    </Layer>
  );
}
