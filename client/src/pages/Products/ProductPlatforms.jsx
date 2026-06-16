import React, { useState, useEffect, useRef } from 'react';
import { Input, Switch, Form, Upload, Card, Row, Col, Spin, Empty, Button, Popconfirm, Space, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, HolderOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import SimpleCrudPage from '../../components/SimpleCrudPage';

function IconField({ form, editItem }) {
  const [iconUrl, setIconUrl] = useState('');

  useEffect(() => {
    setIconUrl(editItem?.icon_url || '');
  }, [editItem]);

  const handleChange = (info) => {
    if (info.file.status === 'done') {
      const url = info.file.response?.data?.url || info.file.response?.url;
      if (url) {
        info.file.url = url;
        info.file.thumbUrl = url;
        setIconUrl(url);
        form.setFieldValue('icon_url', url);
      }
    }
  };

  return (
    <>
      <Form.Item name="icon_url" hidden>
        <Input />
      </Form.Item>
      <Form.Item label="平台图标">
        <Upload
          name="file"
          action="/api/platforms/upload-icon"
          listType="picture-card"
          maxCount={1}
          showUploadList={{ showPreviewIcon: false }}
          onChange={handleChange}
          headers={{ Authorization: `Bearer ${localStorage.getItem('token')}` }}
          data-dev="平台管理 > 弹窗 > 图标上传 | icon_upload"
        >
          {iconUrl ? (
            <img src={iconUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 6 }} />
          ) : (
            <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>
          )}
        </Upload>
      </Form.Item>
    </>
  );
}

function PlatformCardList({ data, loading, openEdit, handleDelete, fetchData }) {
  const dragRef = useRef(null);
  const [list, setList] = useState([]);

  useEffect(() => { setList(data); }, [data]);

  const saveOrder = async (newList) => {
    setList(newList);
    try {
      await request.post('/platforms/reorder', { ids: newList.map(d => d.id) });
    } catch (err) {
      console.error('reorder failed', err);
      message.error('排序保存失败');
      fetchData();
    }
  };

  const onDragStart = (e, index) => { dragRef.current = index; e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e) => { e.preventDefault(); };
  const onDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = dragRef.current;
    if (dragIndex == null || dragIndex === dropIndex) return;
    const next = [...list];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIndex, 0, moved);
    dragRef.current = null;
    saveOrder(next);
  };

  const toggleStatus = async (item, checked) => {
    try {
      await request.put(`/platforms/${item.id}`, { ...item, status: checked ? 1 : 0 });
      message.success(checked ? '已启用' : '已禁用');
      fetchData();
    } catch {
      message.error('操作失败');
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  if (list.length === 0) return <Empty description="暂无平台" style={{ padding: 40 }} />;

  return (
    <Row gutter={[16, 16]}>
      {list.map((item, idx) => (
        <Col xs={24} sm={12} md={8} lg={6} xl={4} xxl={3} key={item.id}>
          <Card
            hoverable
            draggable
            onDragStart={(e) => onDragStart(e, idx)}
            onDragEnd={() => {}}
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, idx)}
            style={{ borderRadius: 14, overflow: 'hidden', cursor: 'grab' }}
            styles={{ body: { padding: 0 } }}
            data-dev={`平台管理 > 平台卡片 > ${item.name} | platform_card`}
          >
            <div
              style={{
                aspectRatio: '1 / 1',
                background: '#f0f7ff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <HolderOutlined style={{ position: 'absolute', top: 8, left: 8, color: '#91caff', fontSize: 14 }} />
              {item.icon_url ? (
                <img src={item.icon_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: 24 }} />
              ) : (
                <div style={{ fontSize: 48, color: '#91caff', fontWeight: 300 }}>{item.name?.[0] || '?'}</div>
              )}
            </div>
            <div style={{ padding: '12px 16px' }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 10 }}>{item.name}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Space size={4}>
                  <span style={{ fontSize: 12, color: '#aeaeb2' }}>启用</span>
                  <Switch
                    size="small"
                    checked={item.status === 1}
                    onChange={checked => toggleStatus(item, checked)}
                    data-dev={`平台管理 > 平台卡片 > 状态开关 | ${item.name}`}
                  />
                </Space>
                <Space size={0}>
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEdit(item)}
                    data-dev="平台管理 > 平台卡片 > 编辑 | edit"
                  />
                  <Popconfirm title="确定删除？" onConfirm={() => handleDelete(item.id)}>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      data-dev="平台管理 > 平台卡片 > 删除 | delete"
                    />
                  </Popconfirm>
                </Space>
              </div>
            </div>
          </Card>
        </Col>
      ))}
    </Row>
  );
}

export default function ProductPlatforms() {
  return (
    <SimpleCrudPage
      apiPath="/platforms"
      title="平台管理"
      addLabel="新增平台"
      modalTitle={{ add: '新增平台', edit: '编辑平台' }}
      columns={[]}
      renderList={(props) => <PlatformCardList {...props} />}
      renderForm={(form, editItem) => (
        <>
          <Form.Item name="name" label="平台名称" rules={[{ required: true, message: '请输入平台名称' }]}>
            <Input placeholder="如: 米家、HomeKit、华为鸿蒙" data-dev="平台管理 > 弹窗 > 名称 | name" />
          </Form.Item>

          <IconField form={form} editItem={editItem} />

          <Form.Item name="status" label="状态" valuePropName="checked" initialValue={1} getValueFromEvent={v => v ? 1 : 0}>
            <Switch checkedChildren="启用" unCheckedChildren="禁用" defaultChecked />
          </Form.Item>
        </>
      )}
    />
  );
}
