import React from 'react';
import { Modal, Input } from 'antd';
import request from '../../../utils/request';

export function QuickFollowUpModal({ visible, record, onClose, onSuccess }) {
  const [content, setContent] = React.useState('');

  React.useEffect(() => {
    if (visible) setContent('');
  }, [visible]);

  const submit = async () => {
    if (!content.trim()) return;
    try {
      await request.post(`/customers/${record.id}/logs`, {
        new_status: '跟进中',
        remark: content,
      });
      onSuccess();
      onClose();
    } catch (e) {
      // handled by caller
    }
  };

  return (
    <Modal
      title={`补跟进 — ${record?.name || ''}`}
      open={visible}
      onOk={submit}
      onCancel={onClose}
      okText="提交跟进"
      cancelText="取消"
      destroyOnHidden
    >
      <div style={{ marginBottom: 12, padding: '8px 12px', background: '#fff1f0', borderRadius: 6, color: '#ff3b30', fontSize: 13 }}>
        该客户已超时未跟进，请尽快处理
      </div>
      <Input.TextArea
        rows={4}
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="请输入跟进内容..."
        data-dev="跟进客户 > 补跟进 > 内容 | quick_follow_content"
      />
    </Modal>
  );
}
