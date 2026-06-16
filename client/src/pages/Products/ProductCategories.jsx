import React, { useState, useEffect, useCallback } from 'react';
import {
  Card, Button, message, Modal, Form, Input,
  Select, Switch, Space, Breadcrumb, Empty, Spin,
} from 'antd';
import {
  PlusOutlined, HomeOutlined, ApartmentOutlined,
} from '@ant-design/icons';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';
import SortableCategoryRow from './components/SortableCategoryRow';
import { useCategoryTree } from './hooks/useCategoryTree';

export default function ProductCategories() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [parentId, setParentId] = useState(null);
  const [form] = Form.useForm();

  const [expandedKeys, setExpandedKeys] = useState(new Set());

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/product-categories');
      const result = res.data || res || {};
      setData(result.list || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const ids = new Set();
    data.forEach(item => {
      if (data.some(c => (c.parent_id || 0) === item.id)) {
        ids.add(item.id);
      }
    });
    setExpandedKeys(ids);
  }, [data]);

  const handleToggleExpand = (id) => {
    setExpandedKeys(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleStatusChange = async (id, checked) => {
    try {
      await request.put(`/product-categories/${id}`, { status: checked ? 1 : 0 });
      message.success(checked ? '已启用' : '已禁用');
      fetchData();
    } catch { message.error('操作失败'); }
  };

  const { treeData, flatList } = useCategoryTree(data, expandedKeys);

  const getChildCount = (id) => {
    let count = 0;
    for (const item of data) {
      if ((item.parent_id || 0) === id) count++;
    }
    return count;
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = flatList.findIndex(item => item.id === active.id);
    const newIndex = flatList.findIndex(item => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...flatList];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    const items = reordered.map((item, i) => ({ id: item.id, sort_order: i }));
    try {
      await request.put('/product-categories/sort', { items });
      fetchData();
    } catch { message.error('排序更新失败'); }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (values.parent_id == null) values.parent_id = 0;
      if (editItem) {
        await request.put(`/product-categories/${editItem.id}`, values);
        message.success('更新成功');
      } else {
        await request.post('/product-categories', values);
        message.success('添加成功');
      }
      setModalOpen(false);
      form.resetFields();
      setEditItem(null);
      setParentId(null);
      fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/product-categories/${id}`);
      message.success('删除成功');
      fetchData();
    } catch { message.error('删除失败'); }
  };

  const openAdd = (pId = null) => {
    setEditItem(null);
    setParentId(pId);
    form.resetFields();
    form.setFieldsValue({ parent_id: pId || 0 });
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditItem(record);
    setParentId(record.parent_id || 0);
    form.setFieldsValue({ ...record, parent_id: record.parent_id || 0 });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    form.resetFields();
    setEditItem(null);
    setParentId(null);
  };

  const getParentOptions = () => {
    const editId = editItem?.id;
    const options = [{ label: '无（顶级分类）', value: 0 }];
    data
      .filter(c => c.id !== editId)
      .forEach(c => options.push({ label: c.name, value: c.id }));
    return options;
  };

  const rootCount = data.filter(c => (c.parent_id || 0) === 0).length;

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <style>{'.category-row-enter { animation: fadeSlideIn 0.3s ease both; } @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }'}</style>

      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <><HomeOutlined /> 首页</> },
          { title: <a onClick={() => navigate('/products/list')}>产品管理</a> },
          { title: '产品分类' },
        ]}
      />

      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1d1d1f', letterSpacing: '-0.3px' }}>
            产品分类
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#86868b' }}>
            {rootCount} 个顶级分类，共 {data.length} 个分类 · 拖拽手柄可排序
          </p>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openAdd(null)}
          style={{ borderRadius: 12, height: 38, paddingInline: 20, fontWeight: 500 }}
          data-dev="产品分类 > 操作 > 新增顶级分类 | add_root">
          新增顶级分类
        </Button>
      </div>

      <Card
        style={{ borderRadius: 16, border: '1px solid #f0f0f5', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}
        styles={{ body: { padding: '16px 18px' } }}
      >
        <Spin spinning={loading}>
          {treeData.length === 0 ? (
            <Empty
              image={<ApartmentOutlined style={{ fontSize: 48, color: '#c7c7cc' }} />}
              description={<span style={{ color: '#86868b' }}>暂无分类，点击「新增顶级分类」开始</span>}
              style={{ padding: '60px 0' }}
            />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={flatList.map(item => item.id)} strategy={verticalListSortingStrategy}>
                <div style={{ position: 'relative' }}>
                  {flatList.map((item, i) => (
                    <div key={item.id} className="category-row-enter" style={{ animationDelay: `${i * 0.03}s` }}>
                      <SortableCategoryRow
                        node={item}
                        depth={item._depth || 0}
                        onAddChild={openAdd}
                        onEdit={openEdit}
                        onDelete={handleDelete}
                        onToggle={handleToggleExpand}
                        isExpanded={expandedKeys.has(item.id)}
                        onStatusChange={handleStatusChange}
                        childrenCount={getChildCount(item.id)}
                      />
                    </div>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </Spin>
      </Card>

      <Modal
        title={editItem ? '编辑分类' : (parentId ? '添加子分类' : '新增顶级分类')}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={closeModal}
        destroyOnHidden
        okText="确认"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="分类名称" rules={[{ required: true, message: '请输入分类名称' }]}>
            <Input placeholder="请输入分类名称" data-dev="产品分类 > 弹窗 > 分类名称 | name" />
          </Form.Item>
          <Form.Item name="parent_id" label="上级分类">
            <Select placeholder="无（顶级分类）" options={getParentOptions()} data-dev="产品分类 > 弹窗 > 上级分类 | parent_id" />
          </Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}>
            <Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
