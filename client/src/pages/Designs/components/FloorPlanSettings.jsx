import React from 'react';
import { Upload, Slider } from 'antd';
import { UploadOutlined } from '@ant-design/icons';

export default function FloorPlanSettings({
  floorPlanUrl,
  maskOpacity, setMaskOpacity,
  autoFit, setAutoFit,
  roomZones = [],
  selectedZone,
  onUpdateZone,
  onDeleteZone,
  onUploadPlan,
}) {
  const url = floorPlanUrl || '';
  const fileName = url ? decodeURIComponent(url.split('/').pop() || '') : '';

  return (
    <div data-dev="设计方案 > 底图设置 | floor_plan_settings">
      {/* ===== 户型图设置 ===== */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>户型图</div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{
            width: 56, height: 40, borderRadius: 6, overflow: 'hidden',
            background: '#f0f0f0', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {url ? (
              <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 18 }}>🏠</span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: 11, fontWeight: 500,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {fileName || '未上传户型图'}
            </div>
          </div>
          <Upload accept="image/*" maxCount={1}
            beforeUpload={(file) => { onUploadPlan(file); return false; }}
            showUploadList={false}>
            <button style={{
              border: '1px solid #d9d9d9', background: '#fff', borderRadius: 4,
              padding: '3px 10px', fontSize: 11, cursor: 'pointer', whiteSpace: 'nowrap',
            }}><UploadOutlined /> 上传</button>
          </Upload>
        </div>

        <div style={{ marginBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
            <span>蒙版不透明度</span><span style={{ color: '#86868b' }}>{maskOpacity}%</span>
          </div>
          <Slider size="small" min={0} max={100} value={maskOpacity}
            onChange={setMaskOpacity} style={{ margin: 0 }} />
        </div>
      </div>

      {/* ===== 房间区域设置 ===== */}
      <div>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>房间区域</div>

        {selectedZone ? (
          <div style={{ background: '#fafafa', borderRadius: 8, padding: 10, marginBottom: 8 }}>
            <div style={{ fontSize: 11, color: '#86868b', marginBottom: 6 }}>
              选中：<b style={{ color: '#1d1d1f' }}>{selectedZone.room_name}</b>
            </div>
            <div style={{ marginBottom: 6 }}>
              <input placeholder="区域名称" value={selectedZone.room_name || ''}
                onChange={e => onUpdateZone(selectedZone.id, { room_name: e.target.value })}
                style={{ width: '100%', border: '1px solid #e5e5ea', borderRadius: 4, padding: '4px 8px', fontSize: 12 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 11 }}>颜色</span>
              <input type="color" value={selectedZone.color || '#007AFF'}
                onChange={e => onUpdateZone(selectedZone.id, { color: e.target.value })}
                style={{ width: 28, height: 28, border: 'none', cursor: 'pointer', borderRadius: 4 }} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                <span>透明度</span><span style={{ color: '#86868b' }}>{Math.round((selectedZone.opacity || 0.15) * 100)}%</span>
              </div>
              <Slider size="small" min={0} max={80} value={(selectedZone.opacity || 0.15) * 100}
                onChange={v => onUpdateZone(selectedZone.id, { opacity: v / 100 })} style={{ margin: 0 }} />
            </div>
            <button onClick={() => onDeleteZone?.(selectedZone.id)}
              style={{ marginTop: 8, border: '1px solid #ff3b30', color: '#ff3b30', background: '#fff', borderRadius: 4, padding: '2px 10px', fontSize: 11, cursor: 'pointer', width: '100%' }}>
              删除区域
            </button>
          </div>
        ) : (
          <div style={{ fontSize: 11, color: '#aeaeb2', marginBottom: 8 }}>点击画布上的房间区域可编辑</div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {roomZones.map(z => (
            <span key={z.id} style={{
              background: `${z.color || '#007AFF'}15`, border: `1px solid ${z.color || '#007AFF'}30`,
              borderRadius: 10, padding: '2px 8px', fontSize: 10,
            }}>{z.room_name}</span>
          ))}
          {roomZones.length === 0 && (
            <span style={{ fontSize: 11, color: '#aeaeb2' }}>暂无区域</span>
          )}
        </div>
      </div>
    </div>
  );
}
