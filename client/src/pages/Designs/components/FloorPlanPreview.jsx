import React from 'react';

const FloorPlanPreview = ({ visible, previewImage, onClose }) => {
  if (!visible) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      zIndex: 10000, background: 'rgba(0,0,0,0.95)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      cursor: 'zoom-out',
    }} onClick={onClose}>
      {previewImage ? (
        <img src={previewImage} alt="画布预览"
          style={{ maxWidth: '96vw', maxHeight: '96vh', objectFit: 'contain', borderRadius: 4 }}
          onClick={e => e.stopPropagation()} />
      ) : (
        <span style={{ color: '#fff', fontSize: 14 }}>加载中…</span>
      )}
      <div style={{ position: 'absolute', top: 20, right: 24, color: '#fff', fontSize: 28, cursor: 'pointer', lineHeight: 1 }}
        onClick={onClose}>✕</div>
    </div>
  );
};

export default FloorPlanPreview;
