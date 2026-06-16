import React, { useMemo } from 'react';
import { Layer, Image as KonvaImage } from 'react-konva';

export default function LightEffectLayer({
  lightElements = [],
  renderLight,
  visible = true,
}) {
  if (!visible) return null;

  const renderedLights = useMemo(() =>
    lightElements.map(el => {
      const { shape, params, x, y, size = 120 } = el.config || {};
      const img = renderLight?.(shape, params, size);
      return { ...el, img, x, y, size };
    }).filter(l => l.img),
    [lightElements, renderLight]
  );

  return (
    <Layer>
      {renderedLights.map(light => (
        <KonvaImage
          key={light.id}
          image={light.img}
          x={light.x - light.size / 2}
          y={light.y - light.size / 2}
          width={light.size}
          height={light.size}
          listening={false}
        />
      ))}
    </Layer>
  );
}
