import React from 'react';
import { Modal, Upload, Button, Table, Tag, Select, Spin, Space, Tooltip } from 'antd';
import {
  PictureOutlined, ThunderboltOutlined, CheckCircleOutlined,
  ExclamationCircleOutlined, CloseCircleOutlined,
} from '@ant-design/icons';
import { renderVariantAttrs } from '../utils/variantAttrs';

export default function BatchImageModal({
  visible, onClose,
  imageMatchResults, setImageMatchResults,
  imageUploading, imageBinding,
  aiConfigReady, aiMatching,
  allProducts,
  handleImageUpload, handleImageBind, handleAIMatch,
}) {
  return (
    <Modal
      title="批量传图 — 自动匹配产品"
      open={visible}
      onCancel={() => { onClose(); setImageMatchResults([]); }}
      width={800}
      footer={imageMatchResults.length > 0 ? [
        <Button key="cancel" onClick={() => { onClose(); setImageMatchResults([]); }}>取消</Button>,
        <Button key="bind" type="primary" loading={imageBinding} onClick={handleImageBind}>确认绑定</Button>,
      ] : null}
    >
      {imageMatchResults.length === 0 ? (
        <Upload.Dragger
          accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,.svg"
          multiple
          beforeUpload={(file, fileList) => {
            handleImageUpload(fileList);
            return false;
          }}
          showUploadList={false}
          disabled={imageUploading}
        >
          <p className="ant-upload-drag-icon" style={{ fontSize: 48, marginBottom: 12 }}>
            <PictureOutlined style={{ color: '#007AFF' }} />
          </p>
          <p className="ant-upload-text" style={{ fontSize: 16, fontWeight: 500 }}>点击或拖拽图片到此处</p>
          <p className="ant-upload-hint">支持 jpg / png / webp / svg，一次最多 50 张</p>
          {imageUploading && <Spin style={{ marginTop: 12 }} />}
        </Upload.Dragger>
      ) : (
        <div>
          <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Space size={8}>
              <span style={{ fontSize: 13, color: '#86868b' }}>匹配结果：{imageMatchResults.length} 张图片</span>
              {aiConfigReady && (
                <Button
                  type="default"
                  size="small"
                  loading={aiMatching}
                  icon={<ThunderboltOutlined />}
                  onClick={handleAIMatch}
                >
                  AI 智能匹配
                </Button>
              )}
            </Space>
            <span style={{ fontSize: 12, color: '#86868b' }}>
              <Tag color="green" style={{ fontSize: 10 }}>高匹配</Tag>
              <Tag color="orange" style={{ fontSize: 10 }}>中匹配</Tag>
              <Tag color="red" style={{ fontSize: 10 }}>未匹配</Tag>
            </span>
          </div>
          <Table
            dataSource={imageMatchResults}
            rowKey="filename"
            size="small"
            pagination={false}
            style={{ maxHeight: 400, overflow: 'auto' }}
            columns={[
              {
                title: '图片', width: 70,
                render: (_, r) => (
                  <img src={r.url} alt="" style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover' }} />
                ),
              },
              {
                title: '文件名', dataIndex: 'originalName', width: 180, ellipsis: true,
                render: v => <span style={{ fontSize: 12 }}>{v}</span>,
              },
              {
                title: '匹配状态', dataIndex: 'confidence', width: 90,
                render: (v) => {
                  if (v === 'high') return <Tag icon={<CheckCircleOutlined />} color="success">高匹配</Tag>;
                  if (v === 'medium') return <Tag icon={<ExclamationCircleOutlined />} color="warning">中匹配</Tag>;
                  return <Tag icon={<CloseCircleOutlined />} color="error">未匹配</Tag>;
                },
              },
              {
                title: '匹配产品', width: 200,
                render: (_, r) => {
                  const product = r.manualProduct || r.matchedProduct;
                  if (r.manualProduct === null) {
                    return (
                      <Select
                        showSearch
                        size="small"
                        placeholder="手动选择产品..."
                        style={{ width: '100%' }}
                        filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                        onChange={(id) => {
                          const p = allProducts.find(x => x.id === id);
                          setImageMatchResults(prev => prev.map(m =>
                            m.filename === r.filename ? { ...m, manualProduct: p || null } : m
                          ));
                        }}
                      >
                        {allProducts.map(p => {
                          const attrs = (() => {
                            try {
                              return typeof p.variant_attrs === 'string'
                                ? JSON.parse(p.variant_attrs)
                                : (p.variant_attrs || {});
                            } catch { return {}; }
                          })();
                          const specEntries = Object.entries(attrs).filter(([, v]) => v);
                          return (
                            <Select.Option key={p.id} value={p.id}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                                <span>{p.name}{p.model ? ` (${p.model})` : ''}</span>
                                {specEntries.slice(0, 4).map(([k, v]) => (
                                  <Tag key={k} color="geekblue" style={{ fontSize: 10, margin: 0, padding: '0 4px', lineHeight: '16px' }}>{v}</Tag>
                                ))}
                              </div>
                            </Select.Option>
                          );
                        })}
                      </Select>
                    );
                  }
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 13 }}>{product?.name}</span>
                        {product?.model && <span style={{ fontSize: 11, color: '#86868b' }}>{product.model}</span>}
                        {r._aiReasoning && (
                          <Tooltip title={r._aiReasoning}>
                            <Tag color="purple" style={{ fontSize: 10, lineHeight: '16px', padding: '0 4px', margin: 0 }}>AI</Tag>
                          </Tooltip>
                        )}
                      </div>
                      {renderVariantAttrs(product)}
                      {r.confidence && (
                        <Button type="link" size="small" onClick={() => {
                          setImageMatchResults(prev => prev.map(m =>
                            m.filename === r.filename ? { ...m, manualProduct: null, matchedProduct: null, score: 0, confidence: 'low' } : m
                          ));
                        }}>修改</Button>
                      )}
                    </div>
                  );
                },
              },
            ]}
          />
        </div>
      )}
    </Modal>
  );
}
