import { useState, useEffect } from 'react';
import { Upload, Button, Select, message, Popconfirm, Card, Image, Row, Col, Space, Empty, Tag, Input } from 'antd';
import { UploadOutlined, DeleteOutlined } from '@ant-design/icons';
import request from '../../utils/request';

const CATEGORIES = ['封面背景','封面Logo','客厅','主卧','次卧','厨房','卫浴','书房','阳台','入户','餐厅','安防系统','照明系统','窗帘遮阳','影音娱乐','网络覆盖','封底','其他'];

export default function ExportImageLibrary() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const fetchImages = async () => {
    setLoading(true);
    try {
      const params = filterCat ? { category: filterCat } : {};
      const res = await request.get('/export-images', { params });
      setImages(res.data?.list || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  };

  useEffect(() => { fetchImages(); }, [filterCat]);

  // Note: we DON'T use beforeUpload. We use customRequest to handle multiple files
  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const uploadRes = await request.post('/designs/upload-intro-image', fd, { headers: { 'Content-Type': undefined } });
      const url = uploadRes?.data?.data?.url || uploadRes?.data?.url || '';
      await request.post('/export-images', { name: file.name.replace(/\.[^.]+$/, ''), url, category: '其他' });
      message.success(`${file.name} 上传成功`);
      fetchImages();
      onSuccess();
    } catch { message.error(`${file.name} 上传失败`); onError(); }
  };

  const handleSaveName = async (id) => {
    if (!editName.trim()) { setEditingId(null); return; }
    await request.put(`/export-images/${id}`, { name: editName.trim() }).catch(() => {});
    setImages(prev => prev.map(i => i.id === id ? { ...i, name: editName.trim() } : i));
    setEditingId(null);
  };

  const handleCategoryChange = async (id, cat) => {
    await request.put(`/export-images/${id}`, { category: cat }).catch(() => {});
    setImages(prev => prev.map(i => i.id === id ? { ...i, category: cat } : i));
  };

  const handleDelete = async (id) => {
    await request.delete(`/export-images/${id}`).catch(() => {});
    setImages(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div data-dev="素材库 | export_image_library">
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Upload
            multiple
            showUploadList={false}
            customRequest={handleUpload}
          >
            <Button type="primary" icon={<UploadOutlined />}>批量上传</Button>
          </Upload>
          <Select
            placeholder="筛选分组"
            value={filterCat || undefined}
            onChange={setFilterCat}
            allowClear
            style={{ width: 140 }}
            options={CATEGORIES.map(c => ({ label: c, value: c }))}
          />
          <Tag color="blue">{images.length} 张图片</Tag>
        </Space>
      </Card>

      {images.length === 0 ? (
        <Empty description="暂无图片，点击上传" />
      ) : (
        <Row gutter={[12, 12]}>
          {images.map(img => (
            <Col key={img.id} xs={12} sm={8} md={6} lg={4}>
              <Card
                size="small"
                hoverable
                style={{ borderRadius: 8, overflow: 'hidden' }}
                cover={
                  <div style={{ height: 120, overflow: 'hidden', background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Image
                      src={img.url}
                      alt={img.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      preview={{ mask: '查看' }}
                      fallback="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCA0OCA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHJ4PSI4IiBmaWxsPSIjZjBmMGYwIi8+PHBhdGggZD0iTTI0IDE2VjMyTTE2IDI0SDMyIiBzdHJva2U9IiNjY2MiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+"
                    />
                  </div>
                }
                actions={[
                  <Popconfirm key="del" title="确定删除？" onConfirm={() => handleDelete(img.id)}>
                    <DeleteOutlined style={{ color: '#ff4d4f' }} />
                  </Popconfirm>
                ]}
              >
                {editingId === img.id ? (
                  <Input
                    size="small"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onPressEnter={() => handleSaveName(img.id)}
                    onBlur={() => handleSaveName(img.id)}
                    autoFocus
                  />
                ) : (
                  <div
                    style={{ fontSize: 12, fontWeight: 500, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                    onClick={() => { setEditingId(img.id); setEditName(img.name); }}
                  >
                    {img.name || '未命名'}
                  </div>
                )}
                <Select
                  size="small"
                  value={img.category || '其他'}
                  style={{ width: '100%', marginTop: 4 }}
                  onChange={val => handleCategoryChange(img.id, val)}
                  options={CATEGORIES.map(c => ({ label: c, value: c }))}
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
