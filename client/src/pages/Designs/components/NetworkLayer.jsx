import React from 'react';
import { Layer, Image as KonvaImage, Line, Circle, Group } from 'react-konva';

export default function NetworkLayer({
  networkElements = [],
  heatmapImage,
  selectedId,
  onSelectElement,
  visible = true,
  canvasWidth = 800,
  canvasHeight = 600,
}) {
  if (!visible) return null;

  const devices = networkElements.filter(e => e.element_type !== 'cable');
  const cables = networkElements.filter(e => e.element_type === 'cable');

  return (
    <Layer>
      {heatmapImage && (
        <KonvaImage image={heatmapImage} x={0} y={0}
          width={canvasWidth} height={canvasHeight} opacity={0.4} listening={false} />
      )}

      {cables.map(cable => {
        const { from, to } = cable.config || {};
        if (!from || !to) return null;
        return (
          <Line key={cable.id}
            points={[from.x, from.y, to.x, to.y]}
            stroke={selectedId === cable.id ? '#007AFF' : '#af52de'}
            strokeWidth={selectedId === cable.id ? 2 : 1}
            dash={[6, 4]} lineCap="round"
            onClick={() => onSelectElement?.(cable.id)}
            onTap={() => onSelectElement?.(cable.id)}
            hitStrokeWidth={10} />
        );
      })}

      {devices.map(d => {
        const { x, y } = d.config || {};
        const isSelected = selectedId === d.id;
        return (
          <Group key={d.id} x={x - 14} y={y - 14}
            onClick={() => onSelectElement?.(d.id)}
            onTap={() => onSelectElement?.(d.id)}>
            <Circle radius={14} fill={isSelected ? '#007AFF' : '#af52de'} opacity={0.2} />
            <Circle radius={14} stroke={isSelected ? '#007AFF' : '#af52de'} strokeWidth={2} />
          </Group>
        );
      })}
    </Layer>
  );
}
