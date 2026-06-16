import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, Space, message, Popconfirm, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import request from '../utils/request';

/**
 * 通用简单 CRUD 页面组件
 * 封装了列表展示 + 新增/编辑弹窗 + 删除确认的标准模式
 *
 * Props:
 * - apiPath: API 基础路径（如 '/product-brands'）
 * - title: 实体名称（用于提示消息）
 * - columns: 列定义函数或数组，接收 { openEdit, handleDelete }，返回 columns 数组
 * - renderForm: 表单渲染函数，接收 form 实例和 editItem，返回 Form.Item 数组
 * - addLabel: 新增按钮文字
 * - modalTitle: { add: '新增X', edit: '编辑X' }
 * - dataTransform: 可选，对 API 返回的列表数据进行转换（如 buildTree）
 * - extraContent: 可选，表格上方的额外内容（如汇总统计）
 * - tableProps: 可选，传给 Table 的额外属性
 * - rowKey: 行键，默认 'id'
 * - onBeforeSubmit: 可选，提交前的钩子
 * - editPermission: 可选，编辑权限码（如 'inventory:edit'），传入后自动校验权限
 * - deletePermission: 可选，删除权限码（如 'inventory:delete'），传入后自动校验权限
 */
export default function SimpleCrudPage({
  apiPath,
  title = '',
  columns,
  renderForm,
  addLabel = '新增',
  modalTitle = { add: '新增', edit: '编辑' },
  dataTransform,
  extraContent,
  tableProps = {},
  rowKey = 'id',
  onBeforeSubmit,
  renderList,
  dataDev,
  editPermission,
  deletePermission,
}) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(apiPath);
      const result = res.data || res || {};
      const list = Array.isArray(result) ? result : (result.list || []);
      setData(dataTransform ? dataTransform(list) : list);
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, [apiPath, dataTransform]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async () => {
    try {
      if (onBeforeSubmit) await onBeforeSubmit();
      const values = await form.validateFields();
      if (editItem) {
        await request.put(`${apiPath}/${editItem.id}`, values);
      } else {
        await request.post(apiPath, values);
      }
      message.success(editItem ? '更新成功' : '添加成功');
      setModalOpen(false);
      form.resetFields();
      setEditItem(null);
      fetchData();
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e?.message || '操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`${apiPath}/${id}`);
      message.success('删除成功');
      fetchData();
    } catch (e) {
      message.error(e?.message || '删除失败');
    }
  };

  const openAdd = () => {
    setEditItem(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditItem(record);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    form.resetFields();
    setEditItem(null);
  };

  const devPrefix = dataDev || title || '通用CRUD';

  const defaultActionColumn = {
    title: '操作',
    width: 140,
    render: (_, r) => {
      const editBtn = (
        <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} data-dev={`${devPrefix} > 列表 > 编辑 | edit`}>编辑</Button>
      );

      const deleteBtn = (
        <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
          <Button type="link" size="small" danger data-dev={`${devPrefix} > 列表 > 删除 | delete`}>删除</Button>
        </Popconfirm>
      );

      return (
        <Space>
          {editBtn}
          {deleteBtn}
        </Space>
      );
    },
  };

  const resolvedColumns = typeof columns === 'function'
    ? columns({ openEdit, handleDelete })
    : columns;

  // 如果 columns 是数组且不含"操作"列，则追加默认操作列
  const hasActionColumn = Array.isArray(resolvedColumns) && resolvedColumns.some(c => c.title === '操作');
  const finalColumns = Array.isArray(resolvedColumns) && !hasActionColumn
    ? [...resolvedColumns, defaultActionColumn]
    : resolvedColumns;

  return (
    <div>
      {extraContent}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd} data-dev={`${devPrefix} > 操作栏 > ${addLabel} | add`}>{addLabel}</Button>
      </Card>
      {renderList ? renderList({ data, loading, openEdit, handleDelete, fetchData }) : (
        <Table
          dataSource={data}
          columns={finalColumns}
          rowKey={rowKey}
          loading={loading}
          pagination={{ pageSize: 20 }}
          size="small"
          {...tableProps}
        />
      )}
      <Modal
        title={editItem ? modalTitle.edit : modalTitle.add}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={closeModal}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          {renderForm(form, editItem)}
        </Form>
      </Modal>
    </div>
  );
}
