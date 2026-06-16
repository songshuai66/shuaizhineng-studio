import { useState, useEffect } from 'react';
import { Button, Input, Tooltip, Table, message } from 'antd';
import { PaperClipOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { Upload } from 'antd';
import dayjs from 'dayjs';
import request from '../../../utils/request';

export function useAttachments(customerId, isVisible) {
  const [attachments, setAttachments] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [editingRemarkId, setEditingRemarkId] = useState(null);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [pendingRemarks, setPendingRemarks] = useState({});
  const [uploadingUid, setUploadingUid] = useState(null);

  const fetchAttachments = () => {
    if (!customerId) return;
    setAttachmentsLoading(true);
    request.get(`/customers/${customerId}/attachments`)
      .then(res => { if (res?.code === 200) setAttachments(res.data?.list || []); })
      .catch(() => {})
      .finally(() => setAttachmentsLoading(false));
  };

  useEffect(() => {
    if (isVisible && customerId) {
      fetchAttachments();
    } else {
      setAttachments([]);
    }
  }, [isVisible, customerId]);

  const handleUploadWithRemark = async (file) => {
    setUploadingUid(file.uid);
    try {
      const fd = new FormData();
      fd.append('file', file.originFileObj || file);
      fd.append('remark', pendingRemarks[file.uid] || '');
      await request.post(`/customers/${customerId}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      message.success('上传成功');
      setPendingFiles(prev => prev.filter(f => f.uid !== file.uid));
      setPendingRemarks(prev => { const n = { ...prev }; delete n[file.uid]; return n; });
      fetchAttachments();
    } catch (e) {
      message.error('上传失败');
    } finally {
      setUploadingUid(null);
    }
  };

  const handleDeleteAttachment = async (id) => {
    try {
      await request.delete(`/customers/${customerId}/attachments/${id}`);
      message.success('已删除');
      fetchAttachments();
    } catch (e) {
      message.error('删除失败');
    }
  };

  const handleSaveRemark = async (id) => {
    try {
      await request.put(`/customers/${customerId}/attachments/${id}`, { remark: remarkDraft });
      message.success('备注已更新');
      setEditingRemarkId(null);
      fetchAttachments();
    } catch (e) {
      message.error('更新失败');
    }
  };

  const attachmentColumns = [
    {
      title: '文件名', dataIndex: 'file_name', width: 200,
      render: (text, record) => (
        <a onClick={() => { setPreviewAttachment(record); setPreviewVisible(true); }} style={{ cursor: 'pointer' }}>
          <PaperClipOutlined style={{ marginRight: 4 }} />{text}
        </a>
      ),
    },
    {
      title: '备注', dataIndex: 'remark', width: 160,
      render: (text, record) => {
        if (editingRemarkId === record.id) {
          return (
            <Input size="small" value={remarkDraft}
              onChange={e => setRemarkDraft(e.target.value)}
              onPressEnter={() => handleSaveRemark(record.id)}
              onBlur={() => handleSaveRemark(record.id)} autoFocus />
          );
        }
        return (
          <span onClick={() => { setEditingRemarkId(record.id); setRemarkDraft(text || ''); }}
            style={{ cursor: 'pointer', color: text ? 'inherit' : '#bbb', minWidth: 60, display: 'inline-block' }}>
            {text || '点击添加备注'}
          </span>
        );
      },
    },
    {
      title: '大小', dataIndex: 'file_size', width: 80, align: 'center',
      render: v => v ? `${(v / 1024).toFixed(1)} KB` : '-',
    },
    {
      title: '上传时间', dataIndex: 'created_at', width: 140, align: 'center',
      render: v => v ? dayjs(v).format('MM-DD HH:mm') : '-',
    },
    {
      title: '操作', width: 80, align: 'center',
      render: (_, record) => (
        <Tooltip title="删除">
          <Button type="text" size="small" danger icon={<DeleteOutlined />}
            onClick={() => handleDeleteAttachment(record.id)} />
        </Tooltip>
      ),
    },
  ];

  const renderUploader = (extraProps = {}) => (
    <Upload
      fileList={pendingFiles}
      beforeUpload={(file) => { setPendingFiles(prev => [...prev, file]); return false; }}
      onRemove={(file) => { setPendingFiles(prev => prev.filter(f => f.uid !== file.uid)); setPendingRemarks(prev => { const n = { ...prev }; delete n[file.uid]; return n; }); }}
      multiple accept="*"
      itemRender={(originNode, file) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}>
          <span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
          <Input size="small" placeholder="备注名称" style={{ width: 120 }}
            value={pendingRemarks[file.uid] || ''}
            onChange={e => setPendingRemarks(prev => ({ ...prev, [file.uid]: e.target.value }))} />
          <Button size="small" type="primary" icon={<UploadOutlined />}
            loading={uploadingUid === file.uid}
            onClick={() => handleUploadWithRemark(file)}>上传</Button>
          {originNode}
        </div>
      )}
      {...extraProps}
    >
      <Button icon={<UploadOutlined />} size="small">选择附件</Button>
    </Upload>
  );

  return {
    attachments,
    attachmentsLoading,
    editingRemarkId,
    remarkDraft,
    previewVisible,
    setPreviewVisible,
    previewAttachment,
    attachmentColumns,
    renderUploader,
  };
}
