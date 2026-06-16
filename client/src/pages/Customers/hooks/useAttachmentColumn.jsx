import { useState } from 'react';
import { Button, Tooltip, Typography } from 'antd';
import { PaperClipOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

const { Text } = Typography;

export function useAttachmentColumn() {
  const [attachmentCounts, setAttachmentCounts] = useState({});
  const [attachmentsModalVisible, setAttachmentsModalVisible] = useState(false);
  const [attachmentsCustomerId, setAttachmentsCustomerId] = useState(null);
  const [listPreviewVisible, setListPreviewVisible] = useState(false);
  const [listPreviewFile, setListPreviewFile] = useState(null);

  const fetchAttachmentCounts = async (ids) => {
    if (!ids || ids.length === 0) return;
    try {
      const res = await request.get('/customers/attachments/counts', { params: { ids: ids.join(',') } });
      if (res?.code === 200) setAttachmentCounts(res.data);
    } catch {}
  };

  const attachmentColumn = {
    title: '附件',
    dataIndex: 'attachments',
    key: 'attachments',
    width: 70,
    align: 'center',
    render: (_, record) => {
      const count = attachmentCounts[record.id] || 0;
      if (count === 0) return <Text type="secondary" style={{ fontSize: 12 }}>-</Text>;
      const handleClick = async () => {
        const res = await request.get(`/customers/${record.id}/attachments`);
        const list = res?.data?.list || [];
        if (list.length === 1) {
          setListPreviewFile(list[0]);
          setListPreviewVisible(true);
        } else {
          setAttachmentsCustomerId(record.id);
          setAttachmentsModalVisible(true);
        }
      };
      return (
        <Tooltip title={count === 1 ? '点击预览' : `${count}个附件，点击查看`}>
          <Button type="text" size="small" icon={<PaperClipOutlined style={{ color: '#1677ff' }} />}
            onClick={handleClick}>{count}</Button>
        </Tooltip>
      );
    },
  };

  return {
    attachmentCounts, attachmentColumn, fetchAttachmentCounts,
    attachmentModalProps: {
      customerId: attachmentsCustomerId,
      open: attachmentsModalVisible,
      onClose: () => setAttachmentsModalVisible(false),
    },
    previewProps: {
      open: listPreviewVisible,
      attachment: listPreviewFile,
      onClose: () => setListPreviewVisible(false),
    },
  };
}
