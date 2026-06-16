import React from 'react';
import { Tooltip } from 'antd';

const LAYER_TOOLS = {
  device: [
    { key: 'move', icon: '🖐', label: '选择/移动/放置' },
    { key: 'region', icon: '📐', label: '画房间区域' },
    { key: 'delete', icon: '🗑', label: '删除' },
  ],
  light: [
    { key: 'placeLight', icon: '💡', label: '放置灯光模型' },
    { key: 'adjust', icon: '🔆', label: '调节光效' },
    { key: 'drawStrip', icon: '✏️', label: '绘制灯带' },
    { key: 'delete', icon: '🗑', label: '删除' },
  ],
  wire: [
    { key: 'drawCurve', icon: '🔗', label: '绘制贝塞尔曲线' },
    { key: 'deleteWire', icon: '🗑', label: '删除连线' },
  ],
  network: [
    { key: 'placeRouter', icon: '🌐', label: '放置路由/AP' },
    { key: 'drawCable', icon: '〰', label: '画网线' },
    { key: 'delete', icon: '🗑', label: '删除' },
  ],
  dimension: [
    { key: 'placeRuler', icon: '📏', label: '放置标尺' },
    { key: 'autoDim', icon: '📋', label: '自动标注' },
    { key: 'deleteDim', icon: '🗑', label: '删除标注' },
  ],
};

export default function CanvasToolbar({ activeLayer = 'device', activeTool, setActiveTool, interactionMode }) {
  const tools = LAYER_TOOLS[activeLayer] || LAYER_TOOLS.device;

  return (
    <div style={{
      position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
      zIndex: 50, display: 'flex', flexDirection: 'column', gap: 2,
      background: '#fff', borderRadius: 12, padding: 4,
      boxShadow: '0 4px 16px rgba(0,0,0,0.08)', border: '1px solid #e5e5ea',
      opacity: interactionMode === 'placing' ? 0.4 : 1,
      pointerEvents: interactionMode === 'placing' ? 'none' : 'auto',
    }} data-dev="设计方案 > 左侧工具条 | canvas_toolbar">
      {tools.map(t => (
        <Tooltip key={t.key} title={t.label} placement="right">
          <button onClick={() => setActiveTool(t.key)}
            style={{
              width: 38, height: 38, borderRadius: 8, border: 'none', cursor: 'pointer',
              background: activeTool === t.key ? '#e8f2ff' : 'transparent',
              color: activeTool === t.key ? '#007AFF' : '#86868b',
              fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
              position: 'relative', transition: 'all 0.15s',
            }}>
            {t.icon}
            {activeTool === t.key && (
              <div style={{ position: 'absolute', left: -1, top: 8, bottom: 8, width: 3, background: '#007AFF', borderRadius: '0 3px 3px 0' }} />
            )}
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
