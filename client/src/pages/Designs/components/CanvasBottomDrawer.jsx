import React, { useState } from 'react';
import { Tooltip } from 'antd';
import FloorManager from './FloorManager';
import ProductSelectorPanel from './ProductSelectorPanel';
import ModelLibrary from './ModelLibrary';
import FloorPlanSettings from './FloorPlanSettings';

const TABS = [
  { key: 'products', label: '产品选择', icon: '🛒' },
  { key: 'floors', label: '楼层房间', icon: '🏠' },
  { key: 'models', label: '模型库', icon: '✨' },
  { key: 'settings', label: '底图设置', icon: '⚙' },
];

export default function CanvasBottomDrawer(props) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('products');

  return (
    <div style={{ display: 'flex', flexShrink: 0 }} data-dev="设计方案 > 左侧侧边栏 | canvas_sidebar">
      {!collapsed && (
        <>
          {/* 竖排图标 Tab 列 */}
          <div style={{
            width: 40, background: '#fafafa', borderRight: '1px solid #f0f0f0',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            paddingTop: 8, gap: 2, flexShrink: 0,
          }}>
            {TABS.map(t => (
              <Tooltip key={t.key} title={t.label} placement="right">
                <button onClick={() => setActiveTab(t.key)} aria-label={t.label}
                  style={{
                    width: 34, height: 34, borderRadius: 8, border: 'none',
                    cursor: 'pointer', fontSize: 16,
                    background: activeTab === t.key ? '#e8f2ff' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    position: 'relative',
                  }}>
                  {t.icon}
                  {activeTab === t.key && (
                    <div style={{
                      position: 'absolute', left: -2, top: 8, bottom: 8,
                      width: 3, background: '#007AFF', borderRadius: '0 3px 3px 0',
                    }} />
                  )}
                </button>
              </Tooltip>
            ))}
          </div>

          {/* 内容区 */}
          <div style={{
            width: 260, background: '#fff',
            display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%',
          }}>
            <div style={{ flex: 1, overflow: 'auto' }}>
              {activeTab === 'products' && <ProductSelectorPanel {...props} />}
              {activeTab === 'floors' && (
                <div style={{ padding: '8px 12px' }}><FloorManager {...props} /></div>
              )}
              {activeTab === 'models' && (
                <div style={{ padding: '8px 12px' }}><ModelLibrary {...props} /></div>
              )}
              {activeTab === 'settings' && (
                <div style={{ padding: '8px 12px' }}><FloorPlanSettings {...props} /></div>
              )}
            </div>
          </div>
        </>
      )}

      {/* 折叠按钮 */}
      <div onClick={() => setCollapsed(!collapsed)}
        style={{
          width: 18, background: '#fafafa', borderRight: collapsed ? 'none' : '1px solid #e5e5ea',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', color: '#aeaeb2', fontSize: 10, flexShrink: 0,
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#f0f0f3'; e.currentTarget.style.color = '#007AFF'; }}
        onMouseLeave={e => { e.currentTarget.style.background = '#fafafa'; e.currentTarget.style.color = '#aeaeb2'; }}
        title={collapsed ? '展开侧边栏' : '收起侧边栏'}
      >
        {collapsed ? '▶' : '◀'}
      </div>
    </div>
  );
}
