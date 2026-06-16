import { Badge } from 'antd';

export default function StageColumn({ stageName, projects, renderCard }) {
  const isEmpty = projects.length === 0;
  return (
    <div
      key={stageName}
      style={{
        flex: isEmpty ? '0 0 auto' : '1 1 200px',
        minWidth: isEmpty ? 140 : 230,
        maxWidth: isEmpty ? 180 : 330,
        transition: 'all 0.3s',
      }}
      data-dev={`项目看板 > 阶段列 | kanban:stage:${stageName}`}
    >
      <div style={{
        background: isEmpty ? '#fafafa' : 'linear-gradient(135deg, #e8f4fd, #f0f5ff)',
        borderRadius: '8px 8px 0 0', padding: isEmpty ? '8px 12px' : '10px 14px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        borderLeft: `4px solid ${isEmpty ? '#d9d9d9' : '#007AFF'}`,
        borderBottom: `2px solid ${isEmpty ? '#e8e8e8' : '#007AFF'}`,
      }}>
        <span style={{ fontWeight: isEmpty ? 500 : 700, fontSize: isEmpty ? 12 : 14, color: isEmpty ? '#999' : '#007AFF' }}>{stageName}</span>
        {!isEmpty && <Badge count={projects.length} style={{ backgroundColor: '#007AFF' }} />}
      </div>
      <div style={{
        minHeight: isEmpty ? 60 : 200, maxHeight: isEmpty ? 120 : 'calc(100vh - 380px)', overflowY: 'auto',
        padding: isEmpty ? '6px 4px' : '8px 6px', background: isEmpty ? '#fafafa' : '#fafbfc',
        borderRadius: '0 0 8px 8px',
      }}>
        {isEmpty ? (
          <div style={{ textAlign: 'center', padding: 12, color: '#d9d9d9', fontSize: 11 }}>暂无</div>
        ) : (
          projects.map(p => renderCard(p))
        )}
      </div>
    </div>
  );
}
