import React from 'react';
import { Card, Steps } from 'antd';

export default function ScheduleSteps({ nodes, activeNode, activeIndex, currentIndex, onNodeClick }) {
  if (nodes.length === 0) return null;

  return (
    <Card size="small" style={{ marginBottom: 16 }} data-dev="施工进度 > 步骤条 | schedule:steps">
      <Steps
        current={activeIndex >= 0 ? activeIndex : 0}
        status={currentIndex >= 0 ? 'process' : 'wait'}
        size="small"
        items={nodes.map(n => {
          const isActive = n.id === activeNode?.id;
          return {
            title: (
              <span
                onClick={(e) => { e.stopPropagation(); onNodeClick(n.id); }}
                style={{
                  cursor: 'pointer', userSelect: 'none', display: 'inline-block',
                  padding: '2px 6px', borderRadius: 4,
                  color: isActive ? '#007AFF' : undefined,
                  fontWeight: isActive ? 600 : undefined,
                  background: isActive ? '#e8f4fd' : undefined,
                }}
              >{n.name}</span>
            ),
            status: n.status === '已完成' ? 'finish'
              : (n.status === '进行中' || n.status === '暂停中') ? 'process' : 'wait',
          };
        })}
      />
    </Card>
  );
}
