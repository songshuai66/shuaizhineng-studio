import { Button, Select, Space } from 'antd';
import { UndoOutlined, RedoOutlined, ExportOutlined } from '@ant-design/icons';

const LAYER_TABS = [
  { key: 'device', label: '设备布局', dotColor: '#007AFF' },
  { key: 'light', label: '灯光布局', dotColor: '#ff9500' },
  { key: 'wire', label: '开关连线', dotColor: '#34c759' },
  { key: 'network', label: '网络示意', dotColor: '#af52de' },
  { key: 'dimension', label: '尺寸标注', dotColor: '#ff3b30' },
];

export default function CanvasTopBar({
  canUndo, canRedo, onUndo, onRedo,
  designTitle, onSave, saving,
  activeLayer, setActiveLayer,
  viewOptions, currentView, setCurrentView,
  onExport,
  onNewDesign,
  onDesignInfoClick,
  onExit,
}) {
  return (
    <div style={{
      height: 48, display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px',
      background: '#fff', borderBottom: '1px solid #e5e5ea', zIndex: 100,
    }} data-dev="设计方案 > 顶部操作栏 | canvas_topbar">
      {/* 左区 */}
      <Space size={4}>
        <Button size="small" type="text" icon={<UndoOutlined />} disabled={!canUndo} onClick={onUndo} />
        <Button size="small" type="text" icon={<RedoOutlined />} disabled={!canRedo} onClick={onRedo} />
      </Space>
      <div style={{ width: 1, height: 24, background: '#e5e5ea' }} />
      <span
        onClick={onDesignInfoClick}
        style={{
          fontSize: 13, color: '#1d1d1f', background: '#f5f5f7',
          padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
          border: '1px solid transparent', whiteSpace: 'nowrap',
          maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis',
          transition: 'border-color 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.borderColor = '#007AFF'}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'transparent'}
        title="点击编辑方案信息"
      >
        {designTitle || '未命名方案'} ▾
      </span>
      <Button size="small" onClick={onNewDesign}>新建方案</Button>

      <div style={{ flex: 1 }} />

      {/* 图层Tab居中 */}
      <div style={{ display: 'flex', background: '#f5f5f7', borderRadius: 8, padding: 2, gap: 1 }}>
        {LAYER_TABS.map(t => (
          <button key={t.key} onClick={() => setActiveLayer(t.key)}
            style={{
              padding: '4px 12px', borderRadius: 6, border: 'none', cursor: 'pointer',
              fontFamily: 'inherit', fontSize: 12.5, fontWeight: activeLayer === t.key ? 600 : 400,
              background: activeLayer === t.key ? '#fff' : 'transparent',
              color: activeLayer === t.key ? '#1d1d1f' : '#86868b',
              boxShadow: activeLayer === t.key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              transition: 'all 0.15s',
            }}>
            <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: t.dotColor, marginRight: 4, verticalAlign: 'middle' }} />
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      {/* 右区 */}
      <Button size="small" type="primary" onClick={onSave} loading={saving}>保存</Button>
      <Button size="small" onClick={onExit}>退出</Button>
      <Button size="small" icon={<ExportOutlined />} onClick={onExport}>导出</Button>
      <Select size="small" value={currentView} onChange={setCurrentView} style={{ width: 100 }} options={viewOptions} />
    </div>
  );
}
