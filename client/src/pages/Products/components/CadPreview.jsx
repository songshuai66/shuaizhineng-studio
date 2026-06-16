import React, { useRef, useEffect, useState } from 'react';
import { Tag, Spin } from 'antd';
import { FileOutlined } from '@ant-design/icons';

const IMG_EXT = /\.(jpg|jpeg|png|gif|svg|webp|bmp)$/i;
const DXF_EXT = /\.dxf$/i;

function renderDxfOnCanvas(canvas, dxf) {
  const ctx = canvas.getContext('2d');
  const entities = dxf.entities || [];
  if (entities.length === 0) return false;

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const collect = (x, y) => {
    if (isFinite(x)) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
    if (isFinite(y)) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  };

  for (const e of entities) {
    switch (e.type) {
      case 'LINE': collect(e.vertices?.[0]?.x, e.vertices?.[0]?.y); collect(e.vertices?.[1]?.x, e.vertices?.[1]?.y); break;
      case 'CIRCLE': collect(e.x + e.r, e.y); collect(e.x - e.r, e.y); collect(e.x, e.y + e.r); collect(e.x, e.y - e.r); break;
      case 'ARC': collect(e.x + e.r, e.y); collect(e.x - e.r, e.y); collect(e.x, e.y + e.r); collect(e.x, e.y - e.r); break;
      case 'LWPOLYLINE': case 'POLYLINE':
        if (e.vertices) e.vertices.forEach(v => collect(v.x, v.y));
        break;
      case 'INSERT': if (e.x !== undefined && e.y !== undefined) collect(e.x, e.y); break;
      case 'TEXT': case 'MTEXT': if (e.x !== undefined && e.y !== undefined) collect(e.x, e.y); break;
      default: break;
    }
  }

  if (!isFinite(minX)) return false;
  const w = maxX - minX || 1;
  const h = maxY - minY || 1;
  const pad = Math.max(w, h) * 0.08;
  const scale = Math.min((canvas.width - pad * 2) / w, (canvas.height - pad * 2) / h);
  const tx = (canvas.width - w * scale) / 2 - minX * scale;
  const ty = (canvas.height - h * scale) / 2 - minY * scale;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#1677ff';
  ctx.lineWidth = 1.2;
  ctx.fillStyle = '#1677ff';
  ctx.font = `${Math.max(6, 6 / scale)}px sans-serif`;

  for (const e of entities) {
    ctx.beginPath();
    switch (e.type) {
      case 'LINE':
        if (e.vertices?.length >= 2) {
          ctx.moveTo(e.vertices[0].x * scale + tx, e.vertices[0].y * scale + ty);
          ctx.lineTo(e.vertices[1].x * scale + tx, e.vertices[1].y * scale + ty);
        }
        break;
      case 'CIRCLE':
        ctx.arc(e.x * scale + tx, e.y * scale + ty, e.r * scale, 0, Math.PI * 2);
        break;
      case 'ARC':
        ctx.arc(e.x * scale + tx, e.y * scale + ty, e.r * scale, e.startAngle || 0, e.endAngle || Math.PI * 2);
        break;
      case 'LWPOLYLINE': case 'POLYLINE':
        if (e.vertices?.length) {
          ctx.moveTo(e.vertices[0].x * scale + tx, e.vertices[0].y * scale + ty);
          for (let i = 1; i < e.vertices.length; i++)
            ctx.lineTo(e.vertices[i].x * scale + tx, e.vertices[i].y * scale + ty);
          if (e.shape && e.vertices.length > 2) ctx.closePath();
        }
        break;
      case 'TEXT': case 'MTEXT':
        if (e.text) {
          ctx.fillText(e.text.slice(0, 4), e.x * scale + tx, (e.y || 0) * scale + ty);
        }
        break;
      default: break;
    }
    ctx.stroke();
  }
  return true;
}

export default function CadPreview({ url, width = 48, height = 48 }) {
  const canvasRef = useRef(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (!url) { setState('empty'); return; }
    if (IMG_EXT.test(url)) { setState('image'); return; }

    let cancelled = false;
    fetch(url)
      .then(r => r.text())
      .then(text => {
        if (cancelled) return;
        // Check if it's a valid DXF
        if (!/^\s*0\s*\n\s*SECTION/i.test(text.slice(0, 500))) {
          setState('cad-block');
          return;
        }
        import('dxf-parser').then(mod => {
          if (cancelled) return;
          const parser = new mod.DxfParser();
          const dxf = parser.parseSync(text);
          const canvas = canvasRef.current;
          if (canvas && renderDxfOnCanvas(canvas, dxf)) {
            setState('rendered');
          } else {
            setState('cad-block');
          }
        }).catch(() => {
          if (!cancelled) setState('cad-block');
        });
      })
      .catch(() => { if (!cancelled) setState('cad-block'); });
    return () => { cancelled = true; };
  }, [url]);

  if (state === 'empty') return <span style={{ color: '#c7c7cc', fontSize: 12 }}>-</span>;
  if (state === 'loading') return <Spin size="small" />;

  if (state === 'image') {
    return <img src={url} alt="" style={{ width, height, objectFit: 'contain', borderRadius: 6 }} />;
  }

  if (state === 'cad-block') {
    const name = (url || '').split('/').pop().replace(/\.[^.]+$/, '');
    return (
      <div style={{ width, height, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 6, background: '#e6f4ff', border: '1px solid #91caff' }}>
        <FileOutlined style={{ fontSize: 18, color: '#1677ff' }} />
        <span style={{ fontSize: 8, color: '#1677ff', marginTop: 2, maxWidth: width - 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
      </div>
    );
  }

  return <canvas ref={canvasRef} width={width * 2} height={height * 2} style={{ width, height, borderRadius: 6 }} />;
}
