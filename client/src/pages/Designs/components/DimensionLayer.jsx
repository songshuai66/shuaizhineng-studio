import React from 'react';
import { Layer, Line, Text, Group } from 'react-konva';

export default function DimensionLayer({
  dimensions = [],
  scaleRatio,
  selectedId,
  onSelectDimension,
  visible = true,
}) {
  if (!visible) return null;

  return (
    <Layer>
      {dimensions.filter(d => d.element_type === 'ruler').map(ruler => {
        const { x1, y1, x2, y2, realMeters } = ruler.config || {};
        if (x1 == null) return null;
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);
        const label = realMeters ? `${realMeters}m` : `${Math.round(len)}px`;

        return (
          <Group key={ruler.id}>
            <Line points={[x1, y1, x2, y2]} stroke="#ff3b30" strokeWidth={2} />
            <Text x={(x1 + x2) / 2 - 20} y={(y1 + y2) / 2 - 18}
              text={label} fontSize={11} fill="#ff3b30"
              onClick={() => onSelectDimension?.(ruler.id)}
              onTap={() => onSelectDimension?.(ruler.id)} />
            <Line points={[x1, y1 - 8, x1, y1 + 8]} stroke="#ff3b30" strokeWidth={1.5} />
            <Line points={[x2, y2 - 8, x2, y2 + 8]} stroke="#ff3b30" strokeWidth={1.5} />
          </Group>
        );
      })}

      {scaleRatio > 0 && dimensions.filter(d => d.element_type === 'auto_dim').map(dim => {
        const { x, y, text } = dim.config || {};
        return (
          <Text key={dim.id} x={x} y={y} text={text}
            fontSize={10} fill="#ff3b30" fontStyle="bold"
            onClick={() => onSelectDimension?.(dim.id)}
            onTap={() => onSelectDimension?.(dim.id)} />
        );
      })}
    </Layer>
  );
}
