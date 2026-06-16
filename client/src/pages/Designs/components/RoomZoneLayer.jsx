import React, { useState } from 'react';
import { Layer, Line, Text } from 'react-konva';

function getCenter(points) {
  if (!points || points.length === 0) return null;
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

export default function RoomZoneLayer({
  zones = [],
  selectedId,
  onSelectZone,
  visible = true,
  toPixel,
}) {
  const [hoveredId, setHoveredId] = useState(null);

  if (!visible) return null;

  return (
    <Layer>
      {zones.map(zone => {
        const points = (zone.points || []).flatMap(p => {
          const pix = toPixel ? toPixel(p.x, p.y) : { x: p.x, y: p.y };
          return [pix.x, pix.y];
        });
        const isSelected = selectedId === zone.id;
        const isHovered = hoveredId === zone.id;
        const center = getCenter(zone.points || []);
        const pixCenter = toPixel && center ? toPixel(center.x, center.y) : center;

        return (
          <React.Fragment key={zone.id}>
            <Line
              points={points}
              closed
              fill={zone.color || '#007AFF'}
              opacity={isHovered ? 0.30 : (zone.opacity || 0.15)}
              stroke={isSelected || isHovered ? (zone.color || '#007AFF') : 'transparent'}
              strokeWidth={isSelected ? 2 : (isHovered ? 1.5 : 0)}
              onClick={() => onSelectZone?.(zone.id)}
              onTap={() => onSelectZone?.(zone.id)}
              onMouseEnter={() => setHoveredId(zone.id)}
              onMouseLeave={() => setHoveredId(null)}
              hitStrokeWidth={20}
            />
            {zone.room_name && pixCenter && (
              <Text
                x={pixCenter.x - 30}
                y={pixCenter.y - 10}
                text={zone.room_name}
                fontSize={13}
                fontStyle={isHovered ? 'bold' : 'normal'}
                fill={zone.color || '#007AFF'}
                onClick={() => onSelectZone?.(zone.id)}
                onTap={() => onSelectZone?.(zone.id)}
                onMouseEnter={() => setHoveredId(zone.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            )}
          </React.Fragment>
        );
      })}
    </Layer>
  );
}
