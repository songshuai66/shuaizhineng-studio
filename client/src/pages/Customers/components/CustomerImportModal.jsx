import React from 'react';
import { Modal, Space, Typography, Button, Spin } from 'antd';
import { ExportOutlined, ImportOutlined } from '@ant-design/icons';
import Dragger from 'antd/es/upload/Dragger';

const { Text } = Typography;

export function CustomerImportModal({
  importVisible, setImportVisible,
  importUploading, handleDownloadTemplate, handleImport,
}) {
  return (
    <Modal
      title="导入客户"
      open={importVisible}
      onCancel={() => setImportVisible(false)}
      footer={null}
      width={520}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={16}>
        <div style={{ background: '#f6f8fa', borderRadius: 8, padding: 16 }}>
          <Text strong>导入说明：</Text>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: '#666', fontSize: 13 }}>
            <li>支持 .xlsx / .xls 格式</li>
            <li>表头需包含：客户姓名、电话、项目类别 等字段</li>
            <li>客户姓名为必填，其余字段可留空</li>
          </ul>
        </div>
        <Button icon={<ExportOutlined />} onClick={handleDownloadTemplate} data-dev="客户池 > 导入弹窗 > 下载导入模板按钮">下载导入模板</Button>
        <Dragger
          accept=".xlsx,.xls"
          maxCount={1}
          beforeUpload={handleImport}
          showUploadList={false}
          disabled={importUploading}
        >
          <p className="ant-upload-drag-icon" style={{ fontSize: 32, marginBottom: 8 }}>
            <ImportOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽 Excel 文件到此处</p>
          <p className="ant-upload-hint" style={{ color: '#999' }}>仅支持 .xlsx / .xls 格式</p>
        </Dragger>
        {importUploading && <div style={{ textAlign: 'center' }}><Spin /> <Text type="secondary">正在导入...</Text></div>}
      </Space>
    </Modal>
  );
}
