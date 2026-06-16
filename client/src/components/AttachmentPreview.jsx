import { Modal, Image, Button, Typography, Space } from 'antd';
import { DownloadOutlined, FileOutlined } from '@ant-design/icons';

const { Text } = Typography;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp'];
const PDF_TYPE = 'application/pdf';

export default function AttachmentPreview({ open, attachment, onClose }) {
  if (!attachment) return null;

  const isImage = IMAGE_TYPES.includes(attachment.mime_type);
  const isPdf = attachment.mime_type === PDF_TYPE;

  return (
    <Modal
      title={attachment.remark || attachment.file_name}
      open={open}
      onCancel={onClose}
      footer={
        <Space>
          <Button icon={<DownloadOutlined />} href={attachment.file_path} target="_blank">下载</Button>
          <Button onClick={onClose}>关闭</Button>
        </Space>
      }
      width={isImage ? 'auto' : 900}
      style={{ top: 30 }}
      styles={{ body: { padding: isImage ? 0 : 24, display: 'flex', justifyContent: 'center' } }}
    >
      {isImage ? (
        <Image src={attachment.file_path} alt={attachment.file_name} style={{ maxWidth: '80vw', maxHeight: '70vh' }} />
      ) : isPdf ? (
        <iframe src={attachment.file_path} style={{ width: '100%', height: '70vh', border: 'none' }} title={attachment.file_name} />
      ) : (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <FileOutlined style={{ fontSize: 64, color: '#d9d9d9' }} />
          <div style={{ marginTop: 16 }}><Text type="secondary">{attachment.file_name}</Text></div>
          <div style={{ marginTop: 8 }}>
            <Text type="secondary">{attachment.file_size ? `${(attachment.file_size / 1024).toFixed(1)} KB` : ''}</Text>
          </div>
          <div style={{ marginTop: 16 }}>
            <Button type="primary" icon={<DownloadOutlined />} href={attachment.file_path} target="_blank">下载文件</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
