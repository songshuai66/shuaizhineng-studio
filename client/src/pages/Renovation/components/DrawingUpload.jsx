import { useState } from 'react';
import { Upload, Button, Select, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import request from '../../../utils/request';
import { DRAWING_TYPES } from '../constants';

export default function DrawingUpload({ planId, onSuccess }) {
  const [drawingType, setDrawingType] = useState(DRAWING_TYPES[0]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('drawing_type', drawingType);

      const data = await request.post(`/renovation-plans/${planId}/drawings`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.code === 200) {
        message.success('上传成功');
        onSuccess?.();
      } else {
        message.error(data.message || '上传失败');
      }
    } catch (e) {
      message.error('上传失败');
    } finally {
      setUploading(false);
    }
    return false;
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <Select value={drawingType} onChange={setDrawingType} style={{ width: 120 }}
        options={DRAWING_TYPES.map(t => ({ label: t, value: t }))} data-dev="装修 > 方案 > 图纸类型 | drawing-type" />
      <Upload beforeUpload={handleUpload} showUploadList={false} accept=".pdf,.jpg,.jpeg,.png,.dwg,.dxf">
        <Button icon={<UploadOutlined />} loading={uploading} data-dev="装修 > 方案 > 上传图纸 | upload-drawing">
          上传图纸
        </Button>
      </Upload>
    </div>
  );
}
