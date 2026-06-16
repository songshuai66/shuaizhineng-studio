import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Image, Input, Select, Switch, Tag, Form, Breadcrumb, Button, Upload, message, Table, Popconfirm, Space, Modal } from 'antd';
import { HomeOutlined, UploadOutlined, EditOutlined, DeleteOutlined, HolderOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';

export default function ProductIcons() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form] = Form.useForm();
  const dragRef = React.useRef(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/product-icons');
      const list = (res.data || res || {}).list || [];
      setData(list);
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    (async () => {
      try {
        const res = await request.get('/product-categories');
        setCategories((res.data || res || {}).list || []);
      } catch { /* ignore */ }
    })();
  }, []);

  const saveOrder = async (list) => {
    setData(list);
    try {
      await request.post('/product-icons/reorder', { ids: list.map(d => d.id) });
    } catch { message.error('排序保存失败'); fetchData(); }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editItem) {
        await request.put(`/product-icons/${editItem.id}`, values);
      } else {
        await request.post('/product-icons', values);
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
    await request.delete(`/product-icons/${id}`);
    message.success('删除成功');
    fetchData();
  };

  const openAdd = () => { setEditItem(null); form.resetFields(); setModalOpen(true); };
  const openEdit = (record) => { setEditItem(record); form.setFieldsValue(record); setModalOpen(true); };

  const handleUpload = (file) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('files', file);
    request.post('/product-images/upload', formData, { headers: { 'Content-Type': undefined } })
      .then(res => {
        const files = res.data?.files || (res.data?.data?.files) || [];
        if (files.length > 0) {
          form.setFieldsValue({ icon_url: files[0].url });
          message.success('图标上传成功');
        }
      })
      .catch(() => message.error('上传失败'))
      .finally(() => setUploading(false));
    return false;
  };

  const onDragStart = (e, index) => {
    dragRef.current = index;
    e.dataTransfer.effectAllowed = 'move';
    e.target.style.opacity = '0.4';
  };

  const onDragEnd = (e) => {
    e.target.style.opacity = '1';
  };

  const onDragOver = (e, index) => {
    e.preventDefault();
  };

  const onDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = dragRef.current;
    if (dragIndex == null || dragIndex === dropIndex) return;
    const list = [...data];
    const [moved] = list.splice(dragIndex, 1);
    list.splice(dropIndex, 0, moved);
    dragRef.current = null;
    saveOrder(list);
  };

  const columns = useMemo(() => [
    {
      title: '', width: 36, align: 'center',
      render: () => <HolderOutlined style={{ cursor: 'grab', color: '#bbb', fontSize: 14 }} />,
    },
    { title: '序号', render: (_, __, i) => i + 1, width: 54, align: 'center' },
    {
      title: '图标预览', dataIndex: 'icon_url', width: 100, align: 'center',
      render: v => v ? <Image src={v} width={48} height={48} style={{ objectFit: 'contain', borderRadius: 6 }} preview={false} /> : '-',
    },
    { title: '图标名称', dataIndex: 'name', width: 150 },
    { title: '所属分类', dataIndex: 'category_name', width: 120, render: v => v || <span style={{ color: '#c7c7cc' }}>-</span> },
    { title: '尺寸', dataIndex: 'size', width: 72, render: v => v || '56x56' },
    { title: '描述', dataIndex: 'description', width: 180, ellipsis: true, render: v => v || '-' },
    { title: '状态', dataIndex: 'status', width: 72, render: v => v === 1 ? <Tag color="green">启用</Tag> : <Tag color="red">禁用</Tag> },
    { title: '创建时间', dataIndex: 'created_at', width: 150, render: v => v || '-' },
    {
      title: '操作', width: 120,
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ], [categories]);

  return (
    <div>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <><HomeOutlined /> 首页</> },
          { title: <a onClick={() => navigate('/products/list')} data-dev="产品图标 > 导航 > 产品管理 | products">产品管理</a> },
          { title: '点位图图标库' },
        ]}
      />
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<UploadOutlined />} onClick={openAdd}>新增图标</Button>
      </div>
      <Table
        dataSource={data}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 20 }}
        size="small"
        onRow={(record, index) => ({
          draggable: true,
          onDragStart: (e) => onDragStart(e, index),
          onDragEnd,
          onDragOver: (e) => onDragOver(e, index),
          onDrop: (e) => onDrop(e, index),
          style: { cursor: 'grab' },
        })}
      />
      <Modal
        title={editItem ? '编辑图标' : '新增图标'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); setEditItem(null); }}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="图标名称" rules={[{ required: true, message: '请输入图标名称' }]}>
            <Input placeholder="请输入图标名称" />
          </Form.Item>
          <Form.Item label="上传图标">
            <Upload
              accept=".jpg,.jpeg,.png,.gif,.svg,.webp,.bmp"
              maxCount={1} showUploadList={false}
              beforeUpload={handleUpload}
            >
              <Button icon={<UploadOutlined />} loading={uploading}>选择文件上传</Button>
            </Upload>
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.icon_url !== cur.icon_url}>
            {({ getFieldValue }) => {
              const url = getFieldValue('icon_url');
              if (!url) return null;
              return <Form.Item label="预览"><Image src={url} width={56} height={56} style={{ objectFit: 'contain', borderRadius: 6, border: '1px solid #f0f0f0' }} /></Form.Item>;
            }}
          </Form.Item>
          <Form.Item name="icon_url" label="图标地址" rules={[{ required: true, message: '请上传图标或输入URL' }]}>
            <Input placeholder="上传后自动填入，也可手动输入URL" />
          </Form.Item>
          <Form.Item name="category_id" label="所属分类" rules={[{ required: true, message: '请选择所属分类' }]}>
            <Select placeholder="选择产品分类" options={categories.map(c => ({ label: c.name, value: c.id }))} />
          </Form.Item>
          <Form.Item name="size" label="尺寸">
            <Input placeholder="如: 56x56, 48x48" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="图标用途说明" />
          </Form.Item>
          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}>
            <Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
