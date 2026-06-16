import React from 'react';
import { Layer, Line, Group, Circle } from 'react-konva';

export default function WiringLayer({
  wires = [],
  selectedId,
  onSelectWire,
  visible = true,
}) {
  if (!visible) return null;

  return (
    <Layer>
      {wires.map(wire => {
        const { from, to, controlOffset = 30 } = wire.config || {};
        if (!from || !to) return null;
        const isSelected = selectedId === wire.id;

        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const perpX = -dy / len;
        const perpY = dx / len;

        const cp1 = { x: from.x + perpX * controlOffset, y: from.y + perpY * controlOffset };
        const cp2 = { x: to.x + perpX * controlOffset, y: to.y + perpY * controlOffset };

        return (
          <Group key={wire.id}>
            <Line
              points={[from.x, from.y, cp1.x, cp1.y, cp2.x, cp2.y, to.x, to.y]}
              tension={0.5}
              bezier
              stroke={isSelected ? '#007AFF' : '#34c759'}
              strokeWidth={isSelected ? 2.5 : 1.5}
              lineCap="round"
              onClick={() => onSelectWire?.(wire.id)}
              onTap={() => onSelectWire?.(wire.id)}
              hitStrokeWidth={12}
            />
            <Circle x={from.x} y={from.y} radius={4} fill="#34c759" listening={false} />
            <Circle x={to.x} y={to.y} radius={4} fill="#ff9500" listening={false} />
          </Group>
        );
      })}
    </Layer>
  );
}
