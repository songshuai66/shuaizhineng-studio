import { useState, useEffect } from 'react';
import { Rect, Group, Image as KonvaImage, Text } from 'react-konva';
import { getCatStyle } from '../constants';

export function useImage(url) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    if (!url) { setImage(null); return; }
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setImage(img);
    img.onerror = () => setImage(null);
    img.src = url;
  }, [url]);
  return image;
}

function getCategoryColor(catName) {
  const cs = getCatStyle(catName);
  return cs?.color || '#86868b';
}

function getCategoryIcon(catName) {
  const map = {
    '智能灯泡': '💡', '智能灯带': '💡', '智能吸顶灯': '💡',
    '智能开关': '🔘', '智能门锁': '🔐', '智能摄像头': '📷',
    '传感器': '📡', '智能门铃': '🔔', '智能窗帘电机': '🪟',
    '智能百叶窗': '🪟', '空气净化器': '🏠', '温湿度传感器': '🌡️',
    '空调伴侣': '❄️', '新风系统': '🌬️', '智能音箱': '🔊',
    '智能电视': '📺', '智能投影': '📽️', '路由器': '📶',
    '网关': '🌐', 'Mesh组网': '📶',
  };
  return map[catName] || '📦';
}

// Per-device icon: "Blueprint Pin" style — rounded square badge with shadow depth
function DeviceIcon({ device, size, isHighlighted }) {
  const img = useImage(device.image_path || '');
  const color = getCategoryColor(device.category_name);
  const half = size / 2;
  const pad = 2;
  const radius = Math.round(size * 0.22); // pill-rounded corners
  const borderWidth = isHighlighted ? 3 : 2.5;

  return (
    <Group>
      {/* Outer glow when highlighted */}
      {isHighlighted && (
        <Rect x={-half - 4} y={-half - 4}
          width={size + 8} height={size + 8}
          cornerRadius={radius + 4}
          fill="rgba(0,122,255,0.08)"
          stroke="rgba(0,122,255,0.2)" strokeWidth={1.5} listening={false} />
      )}
      {/* Main badge */}
      <Rect x={-half} y={-half} width={size} height={size}
        cornerRadius={radius}
        fill="white"
        stroke={isHighlighted ? '#007AFF' : color}
        strokeWidth={borderWidth}
        shadowColor={isHighlighted ? 'rgba(0,122,255,0.3)' : 'rgba(0,0,0,0.18)'}
        shadowBlur={isHighlighted ? 10 : 7} shadowOffsetY={2} />
      {/* Content: product image or emoji fallback */}
      {img ? (
        <KonvaImage image={img}
          x={-half + pad + 1} y={-half + pad + 1}
          width={size - (pad + 1) * 2} height={size - (pad + 1) * 2}
          cornerRadius={radius - pad - 1} listening={false} />
      ) : (
        <Text x={-half} y={-half}
          text={getCategoryIcon(device.category_name)}
          fontSize={size * 0.45} width={size} height={size}
          align="center" verticalAlign="middle" listening={false} />
      )}
    </Group>
  );
}

export default DeviceIcon;
