import React from 'react';
import { Modal, Upload, Button, Space, Spin, Typography } from 'antd';
import { ImportOutlined, ExportOutlined } from '@ant-design/icons';

export default function ImportModal({
  visible, onClose,
  uploading,
  handleDownloadTemplate, handleImport,
}) {
  return (
    <Modal
      title="导入产品"
      open={visible}
      onCancel={onClose}
      footer={null}
      width={520}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={16}>
        <div style={{ background: '#f6f8fa', borderRadius: 8, padding: 16 }}>
          <Typography.Text strong>导入说明：</Typography.Text>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: '#666', fontSize: 13 }}>
            <li>支持 .xlsx / .xls 格式</li>
            <li>表头需包含：产品名称、型号、类别、品牌 等字段</li>
            <li>产品名称为必填，其余字段可留空</li>
          </ul>
        </div>
        <Button icon={<ExportOutlined />} onClick={handleDownloadTemplate}>下载导入模板</Button>
        <Upload.Dragger
          accept=".xlsx,.xls"
          maxCount={1}
          beforeUpload={handleImport}
          showUploadList={false}
          disabled={uploading}
        >
          <p className="ant-upload-drag-icon" style={{ fontSize: 32, marginBottom: 8 }}>
            <ImportOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽 Excel 文件到此处</p>
          <p className="ant-upload-hint" style={{ color: '#999' }}>仅支持 .xlsx / .xls 格式</p>
        </Upload.Dragger>
        {uploading && <div style={{ textAlign: 'center' }}><Spin /> <Typography.Text type="secondary">正在导入...</Typography.Text></div>}
      </Space>
    </Modal>
  );
}
