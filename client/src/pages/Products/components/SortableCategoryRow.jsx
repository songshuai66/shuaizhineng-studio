import React from 'react';
import { Button, Space, Switch, Tooltip, Popconfirm } from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  FolderOutlined, HolderOutlined, CaretDownOutlined, CaretRightOutlined,
} from '@ant-design/icons';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const TREE_INDENT = 32;

export default function SortableCategoryRow({ node, depth, onAddChild, onEdit, onDelete, onToggle, isExpanded, onStatusChange, childrenCount }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: node.id });

  const hasChildren = childrenCount > 0;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    marginLeft: depth * TREE_INDENT,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <div
        style={{
          display: 'flex', alignItems: 'center', padding: '10px 14px',
          marginBottom: 3, borderRadius: 12,
          background: '#fff',
          border: '1px solid #f0f0f5',
          transition: 'all 0.2s ease',
          cursor: 'default',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = '#f8f8fc';
          e.currentTarget.style.borderColor = '#e0e0ec';
          e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = '#fff';
          e.currentTarget.style.borderColor = '#f0f0f5';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        {depth > 0 && (
          <span
            style={{
              position: 'absolute', left: -TREE_INDENT / 2 - 4, top: '50%',
              width: 16, height: 1, background: '#d9d9e8',
            }}
          />
        )}

        <span
          {...listeners}
          style={{ cursor: 'grab', color: '#c7c7cc', marginRight: 10, display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#8e8e93'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#c7c7cc'; }}
          data-dev="产品分类 > 列表 > 拖拽手柄 | drag_handle"
        >
          <HolderOutlined style={{ fontSize: 14 }} />
        </span>

        {hasChildren ? (
          <span
            onClick={() => onToggle(node.id)}
            style={{ cursor: 'pointer', color: '#8e8e93', marginRight: 6, display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#007AFF'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#8e8e93'; }}
            data-dev="产品分类 > 列表 > 展开折叠 | toggle_expand"
          >
            {isExpanded ? <CaretDownOutlined style={{ fontSize: 12 }} /> : <CaretRightOutlined style={{ fontSize: 12 }} />}
          </span>
        ) : (
          <span style={{ width: 18, marginRight: 6, flexShrink: 0 }} />
        )}

        <FolderOutlined style={{ color: '#007AFF', fontSize: 16, marginRight: 12, flexShrink: 0 }} />

        <span style={{ fontWeight: 500, flex: 1, fontSize: 14, color: '#1d1d1f' }}>{node.name}</span>

        {hasChildren && (
          <span style={{ fontSize: 11, color: '#aeaeb2', background: '#f2f2f7', borderRadius: 10, padding: '1px 8px', marginRight: 12 }}>
            {childrenCount} 个子类
          </span>
        )}

        <Switch
          size="small"
          checked={node.status !== 0}
          onChange={(checked) => onStatusChange(node.id, checked)}
          style={{ marginRight: 10 }}
          data-dev="产品分类 > 列表 > 启用开关 | status_toggle"
        />

        <Space size={4}>
          <Tooltip title="添加子分类">
            <Button type="text" size="small" icon={<PlusOutlined />}
              onClick={() => onAddChild(node.id)}
              data-dev="产品分类 > 列表 > 添加子类 | add_child"
            />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />}
              onClick={() => onEdit(node)}
              data-dev="产品分类 > 列表 > 编辑 | edit"
            />
          </Tooltip>
          <Popconfirm title="确定删除？子分类也将一并删除" onConfirm={() => onDelete(node.id)}>
            <Tooltip title="删除">
              <Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev="产品分类 > 列表 > 删除 | delete" />
            </Tooltip>
          </Popconfirm>
        </Space>
      </div>
    </div>
  );
}
