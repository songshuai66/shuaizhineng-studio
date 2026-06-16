import React from 'react';
import { Layer, Group, Text } from 'react-konva';
import DeviceIcon from './DeviceIcon';

export default function DeviceLayer({
  devices = [],
  iconSize = 48,
  hideModel = false,
  selectedId,
  onSelectDevice,
  onDeviceDragEnd,
  visible = true,
  highlightRoom,
  viewCategories,
  toPixel,
  toPercent,
}) {
  if (!visible) return null;

  const filteredDevices = viewCategories?.length
    ? devices.filter(d => viewCategories.some(cat => d.category_name?.includes(cat)))
    : devices;

  return (
    <Layer>
      {filteredDevices.map(d => {
        const isSelected = selectedId === d.id;
        const isHighlighted = !highlightRoom || highlightRoom === d.room;

        return (
          <Group key={d.id} x={toPixel(d.x, d.y).x} y={toPixel(d.x, d.y).y}
            draggable
            opacity={isHighlighted ? 1 : 0.25}
            onClick={() => onSelectDevice?.(d.id, 'device')}
            onTap={() => onSelectDevice?.(d.id, 'device')}
            onDragEnd={(e) => {
              const pct = toPercent(e.target.x(), e.target.y());
              onDeviceDragEnd?.(d.id, pct.x, pct.y);
            }}
          >
            <DeviceIcon device={d} size={iconSize} isHighlighted={isSelected} />
            {!hideModel && (
              <Text text={d.model || d.name || ''}
                fontSize={9} fill="#86868b"
                y={iconSize / 2 + 2}
                width={iconSize * 1.5} x={-iconSize * 0.75}
                align="center" />
            )}
          </Group>
        );
      })}
    </Layer>
  );
}
