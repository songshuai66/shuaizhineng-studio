import { useState, useEffect } from 'react';
import { Modal, Table, Button, Input, Tooltip, message } from 'antd';
import { PaperClipOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../../utils/request';
import AttachmentPreview from '../../../components/AttachmentPreview';

export default function AttachmentsModal({ customerId, open, onClose }) {
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingRemarkId, setEditingRemarkId] = useState(null);
  const [remarkDraft, setRemarkDraft] = useState('');
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState(null);

  useEffect(() => {
    if (open && customerId) {
      setLoading(true);
      request.get(`/customers/${customerId}/attachments`)
        .then(res => { if (res?.code === 200) setAttachments(res.data?.list || []); })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open, customerId]);

  const handleDelete = async (id) => {
    try {
      await request.delete(`/customers/${customerId}/attachments/${id}`);
      message.success('已删除');
      setAttachments(prev => prev.filter(a => a.id !== id));
    } catch (e) {
      message.error('删除失败');
    }
  };

  const handleSaveRemark = async (id) => {
    try {
      await request.put(`/customers/${customerId}/attachments/${id}`, { remark: remarkDraft });
      message.success('备注已更新');
      setEditingRemarkId(null);
      setAttachments(prev => prev.map(a => a.id === id ? { ...a, remark: remarkDraft } : a));
    } catch (e) {
      message.error('更新失败');
    }
  };

  const columns = [
    {
      title: '文件名', dataIndex: 'file_name',
      render: (text, record) => (
        <a onClick={() => { setPreviewAttachment(record); setPreviewVisible(true); }} style={{ cursor: 'pointer' }}>
          <PaperClipOutlined style={{ marginRight: 4 }} />{text}
        </a>
      ),
    },
    {
      title: '备注', dataIndex: 'remark',
      render: (text, record) => {
        if (editingRemarkId === record.id) {
          return <Input size="small" value={remarkDraft}
            onChange={e => setRemarkDraft(e.target.value)}
            onPressEnter={() => handleSaveRemark(record.id)}
            onBlur={() => handleSaveRemark(record.id)} autoFocus />;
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
      title: '时间', dataIndex: 'created_at', width: 130, align: 'center',
      render: v => v ? dayjs(v).format('MM-DD HH:mm') : '-',
    },
    {
      title: '操作', width: 60, align: 'center',
      render: (_, record) => (
        <Tooltip title="删除">
          <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)} />
        </Tooltip>
      ),
    },
  ];

  return (
    <>
      <Modal
        title={`附件列表`}
        open={open}
        onCancel={onClose}
        footer={<Button onClick={onClose}>关闭</Button>}
        width={700}
      >
        <Table columns={columns} dataSource={attachments} rowKey="id" size="small"
          pagination={false} loading={loading} locale={{ emptyText: '暂无附件' }} />
      </Modal>
      <AttachmentPreview open={previewVisible} attachment={previewAttachment} onClose={() => setPreviewVisible(false)} />
    </>
  );
}
