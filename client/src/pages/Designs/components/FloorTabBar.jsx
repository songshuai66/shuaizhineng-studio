/**
 * 楼层切换 Tab 栏 — CanvasDesign 顶部楼层选择器
 * 仅当楼层数 > 1 时显示
 */
export default function FloorTabBar({ floors, currentFloorId, onSelectFloor, onAddFloor }) {
  if (!floors || floors.length <= 1) return null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 4, padding: '4px 12px',
      background: '#fafafa', borderBottom: '1px solid #e5e5ea',
    }} data-dev="设计方案 > 楼层切换 | floor_tabs">
      {floors.map(f => (
        <button key={f.id} onClick={() => onSelectFloor?.(f.id)}
          style={{
            padding: '3px 14px', borderRadius: 6, border: 'none', cursor: 'pointer',
            fontSize: 12, fontWeight: currentFloorId === f.id ? 600 : 400,
            background: currentFloorId === f.id ? '#007AFF' : '#f0f0f3',
            color: currentFloorId === f.id ? '#fff' : '#86868b',
            transition: 'all 0.12s',
          }}>
          {f.name}
        </button>
      ))}
      <div style={{ flex: 1 }} />
      <button onClick={() => { const name = `${floors.length + 1}F`; onAddFloor(name); }}
        style={{ border: '1px dashed #d1d1d6', background: 'transparent', borderRadius: 6, padding: '2px 10px', fontSize: 11, cursor: 'pointer', color: '#aeaeb2' }}>
        + 楼层
      </button>
    </div>
  );
}
