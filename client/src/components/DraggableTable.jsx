import React, { useState } from 'react';
import { Table } from 'antd';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { HolderOutlined } from '@ant-design/icons';

const DraggableHandle = ({ id }) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { listeners, attributes } = useSortable({ id });
  return (
    <HolderOutlined style={{ color: '#999', cursor: 'grab', fontSize: 16, touchAction: 'none' }} {...attributes} {...listeners} />
  );
};

const DraggableRow = (props) => {
  const key = props['data-row-key'];
  if (key == null || props.className?.includes('ant-table-expanded-row')) {
    return <tr {...props} />;
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { setNodeRef, transform, transition, isDragging } = useSortable({ id: String(key) });
  const style = {
    ...props.style,
    transform: CSS.Transform.toString(transform),
    transition: transition || 'transform 200ms ease',
    ...(isDragging ? { opacity: 0 } : {}),
  };
  return <tr {...props} ref={setNodeRef} style={style} />;
};

const DraggableTable = ({ dataSource, rowKey, onSortEnd, showDragHandle, ...tableProps }) => {
  const [activeId, setActiveId] = useState(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const rowKeyFn = rowKey || 'id';

  const handleDragStart = ({ active }) => {
    setActiveId(active.id);
  };

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null);
    if (active.id !== over?.id) {
      const oldIndex = dataSource.findIndex(item => String(item[rowKeyFn]) === String(active.id));
      const newIndex = dataSource.findIndex(item => String(item[rowKeyFn]) === String(over.id));
      if (oldIndex !== -1 && newIndex !== -1) {
        onSortEnd(oldIndex, newIndex);
      }
    }
  };

  const columns = showDragHandle ? [
    {
      title: '',
      dataIndex: '_drag',
      width: 32,
      render: (_, record) => <DraggableHandle id={String(record[rowKeyFn])} />,
      className: 'drag-handle-col',
    },
    ...(tableProps.columns || []),
  ] : tableProps.columns;

  const activeItem = activeId ? dataSource.find(item => String(item[rowKeyFn]) === String(activeId)) : null;

  const renderRow = (item) => (
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <tbody>
        <tr style={{ display: 'flex', alignItems: 'center', background: '#e6f4ff', boxShadow: '0 4px 16px rgba(0,122,255,0.2)', borderRadius: 6 }}>
          {showDragHandle && <td style={{ width: 32, padding: '12px 8px', textAlign: 'center' }}><HolderOutlined style={{ color: '#999', fontSize: 16 }} /></td>}
          {columns.filter(c => c.dataIndex !== '_drag').map((col, i) => (
            <td key={i} style={{ padding: '12px 8px', flex: col.width ? 'none' : 1, width: col.width, textAlign: col.align || 'left' }}>
              {col.render ? col.render(item[col.dataIndex], item, 0) : item[col.dataIndex]}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <SortableContext items={dataSource.map(item => String(item[rowKeyFn]))} strategy={verticalListSortingStrategy}>
        <Table
          {...tableProps}
          columns={columns}
          dataSource={dataSource}
          rowKey={rowKeyFn}
          components={{ body: { row: DraggableRow } }}
        />
      </SortableContext>
      <DragOverlay dropAnimation={null}>
        {activeItem ? renderRow(activeItem) : null}
      </DragOverlay>
    </DndContext>
  );
};

export default DraggableTable;
