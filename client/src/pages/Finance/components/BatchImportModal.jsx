import React, { useState } from 'react';
import { Modal, Upload, Button, Table, message, Space } from 'antd';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';

const TEMPLATE_DATA = [
  { type: '收入', category: '合同收款', amount: 10000, description: '示例', transaction_on: '2026-05-19' },
  { type: '支出', category: '采购付款', amount: 5000, description: '示例', transaction_on: '2026-05-19' },
];

export default function BatchImportModal({ open, onOk, onCancel }) {
  const [records, setRecords] = useState([]);
  const [fileList, setFileList] = useState([]);

  const handleUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws);
        if (data.length === 0) { message.warning('文件无数据'); return; }
        setRecords(data);
        setFileList([file]);
      } catch (err) {
        message.error('文件解析失败，请检查格式');
      }
    };
    reader.readAsBinaryString(file);
    return false;
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet(TEMPLATE_DATA);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '收支记录');
    XLSX.writeFile(wb, '收支导入模板.xlsx');
  };

  const handleSubmit = () => {
    if (records.length === 0) { message.warning('请先上传文件'); return; }
    onOk(records);
    setRecords([]);
    setFileList([]);
  };

  const cols = records.length > 0 ? Object.keys(records[0]).map(k => ({ title: k, dataIndex: k, ellipsis: true })) : [];

  return (
    <Modal title="批量导入" open={open} onOk={handleSubmit} onCancel={() => { onCancel(); setRecords([]); setFileList([]); }} destroyOnHidden width={700}>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<DownloadOutlined />} onClick={downloadTemplate} data-dev="批量导入 > 操作 | 下载模板">下载模板</Button>
        <Upload accept=".xlsx,.xls,.csv" fileList={fileList} beforeUpload={handleUpload} onRemove={() => { setFileList([]); setRecords([]); }} maxCount={1}>
          <Button icon={<UploadOutlined />} data-dev="批量导入 > 操作 | 上传文件">上传文件</Button>
        </Upload>
      </Space>
      {records.length > 0 && (
        <div>
          <p style={{ marginBottom: 8 }}>预览（共 {records.length} 条）</p>
          <Table dataSource={records} columns={cols} rowKey={(_, i) => i} size="small" scroll={{ x: 600 }} pagination={false} />
        </div>
      )}
    </Modal>
  );
}
