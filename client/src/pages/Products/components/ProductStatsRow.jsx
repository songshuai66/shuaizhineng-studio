import React from 'react';
import { Row, Col } from 'antd';

const STAT_CARDS = [
  { key: 'total', label: '产品总数', bg: '#f5f5f7', color: '#1d1d1f', calc: (d) => d.filter(i => i._rowType !== 'group' && i.status !== 2).length },
  { key: 'active', label: '在售产品', bg: '#f0fdf4', color: '#52c41a', calc: (d) => d.filter(i => i._rowType !== 'group' && i.status === 1).length },
  { key: 'noImg', label: '缺图产品', bg: '#fff7ed', color: '#faad14', calc: (d) => d.filter(i => i._rowType !== 'group' && !i.image_path).length },
  { key: 'stockWarn', label: '库存预警', bg: '#fef2f2', color: '#ff4d4f', calc: (d) => d.filter(i => i._rowType !== 'group' && typeof i.stock === 'number' && i.stock <= 10 && i.stock >= 0).length },
];

export default function ProductStatsRow({ flattenedData, activeKey, onCardClick }) {
  return (
    <Row gutter={16} style={{ marginBottom: 16 }}>
      {STAT_CARDS.map(card => {
        const isActive = activeKey === card.key;
        return (
          <Col key={card.key} xs={12} sm={6}>
            <div
              data-dev={`产品列表 > 统计 | ${card.label}`}
              onClick={() => onCardClick?.(card.key)}
              style={{
                background: card.bg, borderRadius: 12, padding: '16px 20px',
                cursor: 'pointer', transition: 'all 0.2s',
                boxShadow: isActive ? `0 0 0 2px #fff, 0 0 0 4px ${card.color}` : 'none',
                transform: isActive ? 'scale(1.02)' : 'none',
              }}
            >
              <div style={{ fontSize: 13, color: '#86868b', marginBottom: 4 }}>{card.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: card.color }}>{card.calc(flattenedData || [])}</div>
            </div>
          </Col>
        );
      })}
    </Row>
  );
}
