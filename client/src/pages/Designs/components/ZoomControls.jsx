import React from 'react';
import { Tooltip } from 'antd';
import { MinusOutlined, PlusOutlined, ExpandOutlined } from '@ant-design/icons';

const ZoomControls = ({ zoomScale, canvasControlRef }) => {
  const pct = Math.round(zoomScale * 100);

  return (
    <div style={{
      position: 'absolute', bottom: 12, right: 12, zIndex: 100,
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    }}>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 2,
        background: 'rgba(255,255,255,0.94)', backdropFilter: 'blur(10px)',
        borderRadius: 10, padding: '4px 4px',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        border: '1px solid rgba(0,0,0,0.06)',
      }}>
        <Tooltip title="放大" placement="left">
          <button onClick={() => canvasControlRef.current?.zoomIn()} aria-label="放大"
            style={btnStyle}>
            <PlusOutlined />
          </button>
        </Tooltip>
        <Tooltip title="适应画布" placement="left">
          <button onClick={() => canvasControlRef.current?.zoomCenter()} aria-label="适应画布"
            style={btnStyle}>
            <ExpandOutlined />
          </button>
        </Tooltip>
        <Tooltip title="缩小" placement="left">
          <button onClick={() => canvasControlRef.current?.zoomOut()} aria-label="缩小"
            style={btnStyle}>
            <MinusOutlined />
          </button>
        </Tooltip>
      </div>
      <Tooltip title="重置为100%" placement="left">
        <button
          onClick={() => canvasControlRef.current?.zoomReset()}
          aria-label="重置缩放为100%"
          style={{
            fontSize: 11, color: '#86868b', cursor: 'pointer',
            userSelect: 'none', fontWeight: 500, border: 'none',
            background: 'rgba(255,255,255,0.85)', borderRadius: 6,
            padding: '1px 6px',
          }}>
          {pct}%
        </button>
      </Tooltip>
    </div>
  );
};

const btnStyle = {
  width: 38, height: 38, borderRadius: 8, border: 'none',
  cursor: 'pointer', background: 'transparent',
  color: '#1d1d1f', fontSize: 15,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
};

export default ZoomControls;
