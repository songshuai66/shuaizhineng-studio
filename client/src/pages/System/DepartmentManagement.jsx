import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, Switch, Space,
  message, Popconfirm, Typography, Row, Col, TreeSelect,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  ApartmentOutlined, ReloadOutlined, PlusSquareOutlined,
  HolderOutlined, CaretRightOutlined,
} from '@ant-design/icons';
import { DndContext, useDraggable, useDroppable, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core';
import request from '../../utils/request';

const { Text } = Typography;

function buildTreeData(list, parentId) {
  return list
    .filter(d => d.parent_id === parentId)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map(d => ({
      title: d.name, value: d.id, key: String(d.id),
      children: buildTreeData(list, d.id),
      ...d,
    }));
}

function buildVisibleList(treeNodes, expandedIds, depth = 0) {
  const result = [];
  treeNodes.forEach(node => {
    const hasChildren = node.children && node.children.length > 0;
    result.push({ ...node, _depth: depth, _hasChildren: hasChildren, _expanded: expandedIds.has(node.id) });
    if (hasChildren && expandedIds.has(node.id)) {
      result.push(...buildVisibleList(node.children, expandedIds, depth + 1));
    }
  });
  return result;
}

function collectParentIds(nodes) {
  const ids = [];
  nodes.forEach(n => {
    if (n.children && n.children.length > 0) {
      ids.push(n.id);
      ids.push(...collectParentIds(n.children));
    }
  });
  return ids;
}

// 单行拖拽项
const DraggableRow = ({ id, item, onToggleExpand, onEdit, onCreateChild, onDelete, onToggleStatus }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id });

  const rowStyle = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.35 : 1,
    background: isOver ? '#e6f4ff' : undefined,
    borderBottom: '1px solid #f0f0f0',
  };

  return (
    <tr
      ref={(node) => { setNodeRef(node); setDropRef(node); }}
      style={rowStyle}
      {...attributes}
    >
      {/* 拖拽手柄 */}
      <td style={{ width: 36, textAlign: 'center', padding: '8px', borderBottom: 'inherit' }} {...listeners}>
        <HolderOutlined style={{ color: '#bfbfbf', cursor: 'grab', fontSize: 14 }} />
      </td>
      {/* 部门名称 */}
      <td style={{ padding: '8px', borderBottom: 'inherit' }}>
        <span style={{ paddingLeft: (item._depth || 0) * 24 }}>
          {item._hasChildren ? (
            <CaretRightOutlined
              rotate={item._expanded ? 90 : 0}
              onClick={() => onToggleExpand(item.id)}
              style={{ marginRight: 6, color: '#007AFF', cursor: 'pointer', transition: 'transform 0.2s', fontSize: 12 }}
            />
          ) : (
            <span style={{ display: 'inline-block', width: 18, marginRight: 6 }} />
          )}
          <ApartmentOutlined style={{ color: item._hasChildren ? '#007AFF' : '#bfbfbf', marginRight: 6 }} />
          <Text strong={item._depth === 0}>{item.name}</Text>
        </span>
      </td>
      {/* 描述 */}
      <td style={{ padding: '8px', borderBottom: 'inherit', maxWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        <Text type="secondary">{item.description || '-'}</Text>
      </td>
      {/* 用户数 */}
      <td style={{ width: 80, textAlign: 'center', padding: '8px', borderBottom: 'inherit' }}>{item.user_count || 0}</td>
      {/* 状态 */}
      <td style={{ width: 80, textAlign: 'center', padding: '8px', borderBottom: 'inherit' }}>
        <Switch checked={item.status !== 0} size="small" onChange={() => onToggleStatus(item)} />
      </td>
      {/* 操作 */}
      <td style={{ width: 160, padding: '8px', borderBottom: 'inherit' }}>
        <Space size={0}>
          <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(item)} />
          <Button type="text" size="small" icon={<PlusSquareOutlined />} onClick={() => onCreateChild(item.id)} />
          <Popconfirm title="确定删除此部门？" onConfirm={() => onDelete(item.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      </td>
    </tr>
  );
};

const DepartmentManagement = ({ embedded }) => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [form] = Form.useForm();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/departments');
      setDepartments(res.data || []);
    } catch { message.error('获取部门列表失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const treeData = useMemo(() => buildTreeData(departments, null), [departments]);

  useEffect(() => {
    setExpandedIds(new Set(collectParentIds(treeData)));
  }, [treeData]);

  const flatData = useMemo(
    () => buildVisibleList(treeData, expandedIds),
    [treeData, expandedIds],
  );

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const openCreate = (parentId) => {
    setEditingDept(null);
    setModalOpen(true);
    setTimeout(() => {
      form.resetFields();
      form.setFieldsValue({ parent_id: parentId || null, status: true });
    }, 0);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    form.setFieldsValue({
      name: dept.name,
      parent_id: dept.parent_id || null,
      description: dept.description || '',
      status: dept.status !== 0,
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const data = { ...values, status: values.status ? 1 : 0 };
      if (editingDept) {
        await request.put(`/departments/${editingDept.id}`, data);
        message.success('更新成功');
      } else {
        await request.post('/departments', data);
        message.success('创建成功');
      }
      setModalOpen(false);
      setEditingDept(null);
      fetchData();
    } catch (e) {
      if (e.errorFields) return;
      message.error(e.message || '保存失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/departments/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (e) {
      message.error(e.message || '删除失败');
    }
  };

  const handleToggleStatus = async (dept) => {
    try {
      const newStatus = dept.status !== 0 ? 0 : 1;
      await request.put(`/departments/${dept.id}`, { status: newStatus });
      message.success(newStatus ? '已启用' : '已禁用');
      fetchData();
    } catch (e) {
      message.error(e.message || '操作失败');
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeItem = flatData.find(d => d.id === active.id);
    const overItem = flatData.find(d => d.id === over.id);
    if (!activeItem || !overItem) return;

    const activeParent = String(activeItem.parent_id ?? '__root__');
    const overParent = String(overItem.parent_id ?? '__root__');
    if (activeParent !== overParent) return;

    const siblings = departments
      .filter(d => String(d.parent_id ?? '__root__') === activeParent)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));

    const activeIdx = siblings.findIndex(d => d.id === active.id);
    const overIdx = siblings.findIndex(d => d.id === over.id);
    if (activeIdx === -1 || overIdx === -1) return;

    const reordered = [...siblings];
    reordered.splice(activeIdx, 1);
    reordered.splice(overIdx, 0, activeItem);

    try {
      await Promise.all(
        reordered.map((item, idx) => request.put(`/departments/${item.id}`, { sort_order: idx }))
      );
      fetchData();
    } catch { message.error('排序保存失败'); }
  };

  const getTreeSelectData = () => {
    if (!editingDept) return treeData;
    function filterOut(id, nodes) {
      return nodes
        .filter(n => n.id !== id)
        .map(n => ({ ...n, children: filterOut(id, n.children || []) }));
    }
    return filterOut(editingDept.id, treeData);
  };

  const content = (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <Table
        dataSource={[]}
        rowKey="id"
        pagination={false}
        loading={loading}
        locale={{ emptyText: '暂无部门' }}
        columns={[
          { title: '', width: 36 },
          { title: '部门名称' },
          { title: '描述' },
          { title: '用户数', width: 80 },
          { title: '状态', width: 80 },
          { title: '操作', width: 160 },
        ]}
        components={{
          body: {
            wrapper: ({ children, ...rest }) => (
              <tbody {...rest}>
                {flatData.map((item) => (
                  <DraggableRow
                    key={item.id}
                    id={item.id}
                    item={item}
                    onToggleExpand={toggleExpand}
                    onEdit={openEdit}
                    onCreateChild={openCreate}
                    onDelete={handleDelete}
                    onToggleStatus={handleToggleStatus}
                  />
                ))}
                {flatData.length === 0 && children}
              </tbody>
            ),
          },
        }}
      />
    </DndContext>
  );

  return (
    <div>
      {embedded ? (
        <div>
          <div style={{ marginBottom: 12, textAlign: 'right' }}>
            <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate(null)} style={{ marginLeft: 8 }}>新增部门</Button>
          </div>
          {content}
        </div>
      ) : (
        <Card
          title={<Space><ApartmentOutlined /><span>部门管理</span></Space>}
          extra={
            <Space>
              <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate(null)}>新增顶级部门</Button>
            </Space>
          }
        >
          {content}
        </Card>
      )}

      <Modal
        title={editingDept ? '编辑部门' : '新增部门'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditingDept(null); }}
        width={520}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="部门名称" rules={[{ required: true, message: '请输入部门名称' }]}>
            <Input placeholder="请输入部门名称" />
          </Form.Item>
          <Form.Item name="parent_id" label="上级部门">
            <TreeSelect
              placeholder="选择上级部门（留空为顶级部门）"
              allowClear
              treeDefaultExpandAll
              treeData={getTreeSelectData()}
            />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="部门描述" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="status" label="启用状态" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default DepartmentManagement;
