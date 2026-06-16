import React from 'react';
import { Card, Upload, Button, Select, Spin, Typography, Empty } from 'antd';
import {
  InboxOutlined, CheckCircleOutlined, CloseCircleOutlined,
  QuestionCircleOutlined, DeleteOutlined, LinkOutlined,
} from '@ant-design/icons';

export default function ProductImageUploadPanel({
  uploading, loading,
  handleUpload,
  matches, setMatches,
  uploadedFiles, setUploadedFiles,
  products,
  saving, handleSaveAll,
  onPreviewImage,
}) {
  return (
    <Card
      size="small"
      style={{ width: 380, flexShrink: 0, borderRadius: 14, overflow: 'hidden' }}
      styles={{ body: { padding: 16, display: 'flex', flexDirection: 'column', height: '100%' } }}
      title={<span style={{ fontSize: 14, fontWeight: 600 }}>批量上传</span>}
    >
      <Upload.Dragger
        accept=".jpg,.jpeg,.png,.gif,.webp,.svg,.bmp"
        multiple
        beforeUpload={handleUpload}
        showUploadList={false}
        disabled={uploading || loading}
        style={{ marginBottom: 16, flexShrink: 0 }}
        data-dev="产品图片 > 批量操作 > 上传区域 | upload"
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined style={{ fontSize: 28, color: '#007AFF' }} />
        </p>
        <p className="ant-upload-text" style={{ fontSize: 13 }}>点击或拖拽图片到此处</p>
        <p className="ant-upload-hint" style={{ fontSize: 11 }}>
          支持 JPG/PNG/GIF/WebP/SVG，单文件 &lt;10MB
        </p>
      </Upload.Dragger>

      {uploading && (
        <div style={{ textAlign: 'center', padding: 12 }}>
          <Spin /> <Typography.Text type="secondary">上传中...</Typography.Text>
        </div>
      )}

      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {matches.length === 0 && !uploading && (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="上传图片后将自动匹配产品"
            style={{ marginTop: 20 }}
          />
        )}
        {matches.map((m, idx) => {
          const score = m.matchScore;
          const matchIcon = score >= 80
            ? <CheckCircleOutlined style={{ color: '#34c759' }} />
            : score >= 40
              ? <QuestionCircleOutlined style={{ color: '#ff9500' }} />
              : <CloseCircleOutlined style={{ color: '#ff3b30' }} />;

          return (
            <div
              key={idx}
              data-dev={`产品图片 > 批量操作 > 匹配项 | match_${idx}`}
              style={{
                display: 'flex', gap: 10, padding: '8px 0',
                borderBottom: '1px solid #f5f5f5',
                alignItems: 'center',
              }}
            >
              <img
                src={m.url}
                alt=""
                data-dev={`产品图片 > 批量操作 > 匹配预览图 | preview_${idx}`}
                style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover', flexShrink: 0, cursor: 'pointer' }}
                onClick={() => onPreviewImage(m.url)}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {m.originalName}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {matchIcon}
                  <Select
                    size="small"
                    value={m.manualProductId}
                    onChange={v => {
                      setMatches(prev => prev.map((sm, si) =>
                        si === idx ? { ...sm, manualProductId: v } : sm));
                    }}
                    placeholder="选择产品..."
                    showSearch
                    filterOption={(input, option) =>
                      (option.label || '').toLowerCase().includes(input.toLowerCase())
                    }
                    style={{ flex: 1, minWidth: 0 }}
                    options={products.map(p => ({
                      label: `${p.name}${p.model ? ' - ' + p.model : ''}`,
                      value: p.id,
                    }))}
                    data-dev={`产品图片 > 批量操作 > 选择产品 | select_${idx}`}
                  />
                </div>
              </div>
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                data-dev={`产品图片 > 批量操作 > 移除匹配 | remove_${idx}`}
                onClick={() => {
                  setMatches(prev => prev.filter((_, si) => si !== idx));
                  setUploadedFiles(prev => prev.filter((_, si) => si !== idx));
                }}
              />
            </div>
          );
        })}
      </div>

      {matches.length > 0 && (
        <Button
          type="primary"
          block
          icon={<LinkOutlined />}
          onClick={handleSaveAll}
          loading={saving}
          style={{ borderRadius: 10, marginTop: 12, flexShrink: 0 }}
          data-dev="产品图片 > 批量操作 > 保存关联 | save"
        >
          保存全部关联 ({matches.filter(m => m.manualProductId).length}/{matches.length})
        </Button>
      )}
    </Card>
  );
}
