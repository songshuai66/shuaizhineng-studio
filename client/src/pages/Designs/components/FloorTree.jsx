import React, { useState } from 'react';
import { Tree, Button, Modal, Input, message, Empty } from 'antd';
import { PlusOutlined, EnvironmentOutlined, BankOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

export default function FloorTree({
  floors = [],
  currentFloorId,
  selectedRoom,
  onSelectFloor,
  onSelectRoom,
  onAddFloor,
  onDeleteFloor,
  onRenameFloor,
  onAddRoom,
  onDeleteRoom,
  onRenameRoom,
  onCreateDefaultFloors,
}) {
  const [renameModal, setRenameModal] = useState({
    visible: false, type: '', title: '', value: '', floorId: null, roomId: null,
  });

  const currentFloor = floors.find(f => f.id === currentFloorId);

  const buildTreeData = () => floors.map(f => ({
    title: f.name,
    key: `floor-${f.id}`,
    icon: <BankOutlined />,
    selectable: true,
    children: (f.rooms || []).map(r => ({
      title: r.name,
      key: `room-${f.id}-${r.id}`,
      icon: <EnvironmentOutlined />,
      selectable: true,
      isLeaf: true,
    })),
  }));

  const handleSelect = (selectedKeys, info) => {
    const key = info.node.key;
    if (key.startsWith('floor-')) {
      const floorId = parseInt(key.replace('floor-', ''), 10);
      onSelectFloor(floorId);
    } else if (key.startsWith('room-')) {
      const parts = key.replace('room-', '').split('-');
      const floorId = parseInt(parts[0], 10);
      const roomId = parts.slice(1).join('-');
      onSelectRoom(floorId, roomId);
    }
  };

  const handleAddFloor = () => {
    const nextNum = floors.length + 1;
    onAddFloor(`${nextNum}F`);
  };

  const handleRenameOk = () => {
    if (!renameModal.value.trim()) { message.warning('名称不能为空'); return; }
    if (renameModal.type === 'floor') {
      onRenameFloor(renameModal.floorId, renameModal.value.trim());
    } else if (renameModal.type === 'room') {
      onRenameRoom(renameModal.floorId, renameModal.roomId, renameModal.value.trim());
    }
    setRenameModal({ visible: false, type: '', title: '', value: '', floorId: null, roomId: null });
  };

  const openRenameFloor = () => {
    if (!currentFloor) return;
    setRenameModal({
      visible: true, type: 'floor', title: '重命名楼层', value: currentFloor.name,
      floorId: currentFloor.id, roomId: null,
    });
  };

  const openAddRoom = () => {
    if (!currentFloor) return;
    setRenameModal({
      visible: true, type: 'room', title: '添加房间', value: '',
      floorId: currentFloor.id, roomId: null,
    });
  };

  const handleDeleteFloor = () => {
    if (!currentFloor) return;
    Modal.confirm({
      title: '确认删除',
      content: `删除「${currentFloor.name}」将同时删除该楼层的所有房间`,
      onOk: () => onDeleteFloor(currentFloor.id),
    });
  };

  if (floors.length === 0) {
    return (
      <div style={{ padding: 16, textAlign: 'center' }} data-dev="设计方案 > 楼层树 | floor_tree">
        <Empty description="暂无楼层数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreateDefaultFloors} style={{ marginTop: 12 }}>
          创建默认楼层
        </Button>
      </div>
    );
  }

  const selectedKeys = [];
  if (currentFloorId) selectedKeys.push(`floor-${currentFloorId}`);
  if (selectedRoom) selectedKeys.push(`room-${selectedRoom.floorId}-${selectedRoom.roomId}`);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }} data-dev="设计方案 > 楼层树 | floor_tree">
      {currentFloor && (
        <div style={{
          padding: '6px 12px', borderBottom: '1px solid #f0f0f0',
          display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#1d1d1f', flex: 1 }}>
            {currentFloor.name}
          </span>
          <Button size="small" type="text" icon={<PlusOutlined />} onClick={openAddRoom} title="添加房间" />
          <Button size="small" type="text" icon={<EditOutlined />} onClick={openRenameFloor} title="重命名" />
          <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={handleDeleteFloor} title="删除" />
        </div>
      )}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px 4px' }}>
        <Tree
          treeData={buildTreeData()}
          showIcon
          defaultExpandAll
          selectedKeys={selectedKeys}
          onSelect={handleSelect}
          blockNode
          style={{ background: 'transparent' }}
        />
      </div>
      <div style={{ padding: '8px 12px', borderTop: '1px solid #f0f0f0' }}>
        <Button block icon={<PlusOutlined />} size="small" onClick={handleAddFloor}>
          添加楼层
        </Button>
      </div>

      <Modal
        title={renameModal.title}
        open={renameModal.visible}
        onOk={handleRenameOk}
        onCancel={() => setRenameModal({ ...renameModal, visible: false })}
        okText="确定"
        cancelText="取消"
      >
        <Input
          value={renameModal.value}
          onChange={e => setRenameModal({ ...renameModal, value: e.target.value })}
          placeholder="请输入名称"
          onPressEnter={handleRenameOk}
        />
      </Modal>
    </div>
  );
}
