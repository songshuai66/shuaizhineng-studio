import React from 'react';

const UploadZone = ({ uploadDragOver, setUploadDragOver, onUploadPlan }) => {
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setUploadDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setUploadDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setUploadDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) onUploadPlan(file);
  };

  const handleClick = () => {
    const input = document.getElementById('floorplan-upload-input');
    if (input) input.click();
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) onUploadPlan(e.target.files[0]);
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0,
        zIndex: 5, cursor: 'pointer',
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <div style={{
        width: 120, height: 120, borderRadius: '50%',
        background: uploadDragOver ? 'rgba(0,122,255,0.08)' : 'rgba(0,0,0,0.03)',
        border: `2px solid ${uploadDragOver ? 'rgba(0,122,255,0.25)' : 'rgba(0,0,0,0.08)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: uploadDragOver ? 'scale(1.06)' : 'scale(1)',
        marginBottom: 24,
      }}>
        <svg width="52" height="52" viewBox="0 0 52 52" fill="none"
          style={{ transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)', opacity: uploadDragOver ? 1 : 0.6 }}>
          <rect x="4" y="4" width="44" height="44" rx="1"
            stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="1.8" fill="none" />
          <line x1="4" y1="26" x2="48" y2="26"
            stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1="28" y1="4" x2="28" y2="26"
            stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M 18 26 Q 18 18 26 18" stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="1.2" fill="none" />
          <path d="M 38 18 Q 38 12 44 12" stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="1.2" fill="none" />
          <line x1="6" y1="34" x2="6" y2="40" stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="2" strokeLinecap="round" />
          <line x1="46" y1="8" x2="46" y2="16" stroke={uploadDragOver ? '#007AFF' : '#86868b'} strokeWidth="2" strokeLinecap="round" />
          <g opacity={uploadDragOver ? 0.7 : 0.3}>
            <line x1="26" y1="22" x2="26" y2="30" stroke="#007AFF" strokeWidth="1" />
            <line x1="22" y1="26" x2="30" y2="26" stroke="#007AFF" strokeWidth="1" />
          </g>
        </svg>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: 16, fontWeight: 600, color: uploadDragOver ? '#007AFF' : '#1d1d1f',
          marginBottom: 6, letterSpacing: '-0.01em', transition: 'color 0.35s',
        }}>
          {uploadDragOver ? '释放以上传户型图' : '上传户型图'}
        </div>
        <div style={{ fontSize: 13, color: '#86868b', lineHeight: 1.6, maxWidth: 240, margin: '0 auto' }}>
          拖拽图片到此处，或<span style={{ color: '#007AFF', cursor: 'pointer' }}>点击选择文件</span>
        </div>
        <div style={{
          fontSize: 11, color: '#b0b0b5', marginTop: 10,
          padding: '4px 12px', borderRadius: 10,
          background: 'rgba(0,0,0,0.03)', display: 'inline-block',
        }}>
          支持 JPG / PNG，建议清晰户型图
        </div>
      </div>
      <input
        id="floorplan-upload-input"
        type="file" accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
    </div>
  );
};

export default UploadZone;
