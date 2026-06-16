import { useState, useEffect, useCallback } from 'react';
import { Card, Upload, Button, Input, Typography, Image, message, Popconfirm, Space, Tag } from 'antd';
import { UploadOutlined, DeleteOutlined, LinkOutlined, FilePdfOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

const { Text } = Typography;

export default function NodeFileUpload({ projectId, nodeId }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [url360, setUrl360] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchFiles = useCallback(async () => {
    if (!projectId || !nodeId) return;
    setLoading(true);
    try {
      const res = await request.get('/project-node-files', { params: { project_id: projectId, node_id: nodeId } });
      setFiles(res.data?.list || []);
    } catch { message.error('加载文件失败'); }
    setLoading(false);
  }, [projectId, nodeId]);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('project_id', projectId);
      formData.append('node_id', nodeId);
      formData.append('file_type', 'image');
      const res = await request.post('/project-node-files', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.code === 200) { onSuccess(res.data, file); fetchFiles(); } else onError(new Error(res.message));
    } catch (e) { onError(e); }
    setUploading(false);
  };

  const handleAdd360Link = async () => {
    if (!url360.trim()) return;
    try {
      await request.post('/project-node-files', { project_id: projectId, node_id: nodeId, file_type: '360_link', file_name: '360全景链接', file_path: url360.trim() });
      setUrl360('');
      message.success('360链接已保存');
      fetchFiles();
    } catch { message.error('保存失败'); }
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/project-node-files/${id}`);
      fetchFiles();
    } catch { message.error('删除失败'); }
  };

  const imageFiles = files.filter(f => f.file_type === 'image' || f.file_type === 'pdf');
  const linkFiles = files.filter(f => f.file_type === '360_link');

  return (
    <Card size="small" title="节点资料" loading={loading} data-dev="施工进度 > 节点资料 | schedule:files"
      extra={<Text type="secondary" style={{ fontSize: 12 }}>{files.length} 个文件</Text>}>
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <Upload customRequest={handleUpload} showUploadList={false} accept="image/*,.pdf" data-dev="files:upload">
          <Button icon={<UploadOutlined />} loading={uploading} size="small">上传图片/文件</Button>
        </Upload>

        <Space.Compact style={{ width: '100%' }}>
          <Input size="small" placeholder="输入360全景链接..." prefix={<LinkOutlined />} value={url360} onChange={e => setUrl360(e.target.value)} onPressEnter={handleAdd360Link} data-dev="files:360-input" />
          <Button size="small" onClick={handleAdd360Link}>保存</Button>
        </Space.Compact>

        {imageFiles.length > 0 && (
          <Image.PreviewGroup>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {imageFiles.map(f => f.file_type === 'pdf' ? (
                <Tag key={f.id} icon={<FilePdfOutlined />} closable onClose={() => handleDelete(f.id)} style={{ cursor: 'pointer' }} onClick={() => window.open(f.file_path, '_blank')}>{f.file_name}</Tag>
              ) : (
                <div key={f.id} style={{ position: 'relative' }}>
                  <Image src={f.file_path} width={80} height={80} style={{ objectFit: 'cover', borderRadius: 4 }} />
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(f.id)} style={{ position: 'absolute', top: -4, right: -4, background: '#fff', borderRadius: '50%', padding: 0 }} />
                </div>
              ))}
            </div>
          </Image.PreviewGroup>
        )}

        {linkFiles.map(f => (
          <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag icon={<LinkOutlined />} color="blue">{f.file_name}</Tag>
            <Button type="link" size="small" onClick={() => window.open(f.file_path, '_blank')}>查看</Button>
            <Popconfirm title="确定删除？" onConfirm={() => handleDelete(f.id)}><Button type="text" size="small" danger icon={<DeleteOutlined />} /></Popconfirm>
          </div>
        ))}
      </Space>
    </Card>
  );
}
