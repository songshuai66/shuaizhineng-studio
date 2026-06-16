import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Row, Col, Upload, Button, Typography, Tag, message } from 'antd';
import { UserOutlined, PhoneOutlined, InfoCircleOutlined, HomeOutlined, FlagOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { renderFormField } from '../hooks/useFieldHelpers';
import ChecklistInput from '../../../components/ChecklistInput';
import request from '../../../utils/request';
import { formatPhone } from '../../../utils/format';

const { Text } = Typography;

function chunkFields(fields, size = 3) {
  const result = [];
  for (let i = 0; i < fields.length; i += size) {
    result.push(fields.slice(i, i + size));
  }
  return result;
}

export function CustomerFormModal({
  editingId, modalVisible, form, handleModalOk, setModalVisible,
  // 表单字段（统一传入扁平数组，内部自动分组）
  basicVisibleFields = [],
  houseVisibleFields = [],
  extendVisibleFields = [],
  editContextFields = [],
  statusInfoNodes,
  optionsMap = {},
  formDisplayConfig = {},
  // 页面差异化
  pagePrefix = '客户池',
  getDisplayConfigNow,
  categoryConfigs,
  pendingFilesRef,
}) {
  const [formRemarks, setFormRemarks] = useState({});
  const [existingAttachments, setExistingAttachments] = useState([]);

  useEffect(() => {
    if (editingId && modalVisible) {
      request.get(`/customers/${editingId}/attachments`)
        .then(res => { if (res?.code === 200) setExistingAttachments(res.data?.list || []); })
        .catch(() => {});
    } else {
      setExistingAttachments([]);
    }
  }, [editingId, modalVisible]);

  const handleDeleteExisting = async (id) => {
    try {
      await request.delete(`/customers/${editingId}/attachments/${id}`);
      message.success('已删除');
      setExistingAttachments(prev => prev.filter(a => a.id !== id));
    } catch (e) {
      message.error('删除失败');
    }
  };

  const showField = (key) => {
    const cfg = formDisplayConfig[key];
    return cfg ? cfg.display !== false : true;
  };

  return (
    <Modal
      title={editingId ? '编辑客户' : '新增客户'}
      open={modalVisible}
      data-dev={`${pagePrefix} > ${editingId ? '编辑' : '新增'}客户弹窗`}
      onOk={handleModalOk}
      onCancel={() => setModalVisible(false)}
      width={900}
      style={{ top: 30 }}
      destroyOnHidden
    >
      <Form form={form} layout="vertical">
        {/* 基本信息 */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#007AFF' }} />
            <InfoCircleOutlined style={{ color: '#007AFF', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>基本信息</Text>
          </div>
          {chunkFields(basicVisibleFields).map((group, gi) => (
            <Row gutter={16} key={`basic-ext-${gi}`}>
              {group.map((field) => (
                <Col span={8} key={field.field_key}>
                  {renderFormField(field, optionsMap, pagePrefix)}
                </Col>
              ))}
            </Row>
          ))}
        </div>

        {/* 房屋信息（硬编码：小区、户号、地址） */}
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#34C759' }} />
            <HomeOutlined style={{ color: '#34C759', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>房屋信息</Text>
          </div>
          {chunkFields(houseVisibleFields).map((group, gi) => (
            <Row gutter={16} key={`house-ext-${gi}`}>
              {group.map((field) => (
                <Col span={8} key={field.field_key}>
                  {renderFormField(field, optionsMap, pagePrefix)}
                </Col>
              ))}
            </Row>
          ))}
        </div>

        {/* 状态信息 */}
        {editingId && (
        <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px 2px', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#FF9500' }} />
            <FlagOutlined style={{ color: '#FF9500', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>状态信息</Text>
          </div>
          <Row gutter={16}>
          {(() => {
            const pt = 'follow_status';
            const displayConfig = getDisplayConfigNow ? getDisplayConfigNow() : formDisplayConfig;
            if (categoryConfigs) {
              const cfg = categoryConfigs[pt];
              if (!cfg || cfg.visible === 0) return null;
            }
            const nodes = statusInfoNodes?.[pt] || [];
            if (nodes.length === 0) return null;
            if (displayConfig['follow_status']?.display === false) return null;
            const rules = categoryConfigs?.[pt]?.required === 1 ? [{ required: true, message: '请选择跟进状态' }] : [];
            return (
              <Col span={8} key={pt}>
                <Form.Item name="follow_status" label={<span data-dev={`${pagePrefix} > 新增/编辑 > 状态信息 > 跟进状态 | follow_status`}>跟进状态</span>} rules={rules}>
                  <Select
                    placeholder="请选择跟进状态"
                    allowClear
                    options={nodes.map(n => ({ label: n.node_name || n.label, value: n.node_name || n.value }))}
                  />
                </Form.Item>
              </Col>
            );
          })()}
          {/* 丢单原因（仅跟进状态=已丢单时显示） */}
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.follow_status !== cur.follow_status}>
            {({ getFieldValue }) => {
              if (getFieldValue('follow_status') !== '已丢单') return null;
              const opts = optionsMap['lost_reason'] || [];
              return (
                <Col span={8}>
                  <Form.Item name="lost_reason" label={<span data-dev={`${pagePrefix} > 新增/编辑 > 状态信息 > 丢单原因 | lost_reason`}>丢单原因</span>}>
                    <Select placeholder="请选择丢单原因" options={opts} allowClear />
                  </Form.Item>
                </Col>
              );
            }}
          </Form.Item>
          {editContextFields.map(field => (
            <Col span={8} key={field.field_key}>
              {renderFormField(field, optionsMap)}
            </Col>
          ))}
        </Row>
        </div>)}

        {/* 拓展信息 */}
        <div style={{ background: '#fafafa', borderRadius: 10, border: '1px solid #f0f0f0', padding: '20px 20px 8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ width: 4, height: 18, borderRadius: 2, background: '#5856D6' }} />
            <FileTextOutlined style={{ color: '#5856D6', fontSize: 16 }} />
            <Text strong style={{ fontSize: 14 }}>拓展信息</Text>
          </div>
          {chunkFields(extendVisibleFields).map((group, gi) => (
            <Row gutter={16} key={`extra-group-${gi}`}>
              {group.map((field) => (
                <Col span={8} key={field.field_key}>
                  {renderFormField(field, optionsMap, pagePrefix)}
                </Col>
              ))}
            </Row>
          ))}
          {/* 客户需求 + 附件上传，永远在最末行 */}
          {(showField('customer_demand') || showField('attachments')) && (
            <Row gutter={16} style={{ marginTop: 8 }}>
              {showField('customer_demand') && (
                <Col span={12}>
                  <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px' }}>
                    <Form.Item name="customer_demand" label={<span data-dev={`${pagePrefix} > 新增/编辑 > 拓展信息 > 客户需求 | customer_demand`}>客户需求</span>}>
                      <ChecklistInput placeholder="添加新事项（回车确认）..." />
                    </Form.Item>
                  </div>
                </Col>
              )}
              {showField('attachments') && (
                <Col span={showField('customer_demand') ? 12 : 24}>
                  <div style={{ background: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0', padding: '10px 14px' }}>
                    <Text type="secondary" style={{ fontSize: 13, marginBottom: 4, display: 'block' }}>附件上传</Text>
                    <Upload
                      beforeUpload={() => false}
                      multiple maxCount={10}
                      data-dev={`${pagePrefix} > 新增/编辑 > 拓展信息 > 附件上传 | attachments`}
                      onChange={info => {
                        if (pendingFilesRef) {
                          pendingFilesRef.current = info.fileList
                            .filter(f => f.status !== 'error')
                            .map(f => ({ file: f, remark: formRemarks[f.uid] || '' }));
                        }
                      }}
                      accept="*"
                      itemRender={(originNode, file) => (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}>
                          <Input size="small" placeholder="备注名称" style={{ width: 160 }}
                            value={formRemarks[file.uid] || ''}
                            onChange={e => {
                              const v = e.target.value;
                              setFormRemarks(prev => {
                                const next = { ...prev, [file.uid]: v };
                                if (pendingFilesRef?.current) {
                                  pendingFilesRef.current = pendingFilesRef.current.map(item =>
                                    item.file?.uid === file.uid ? { ...item, remark: v } : item
                                  );
                                }
                                return next;
                              });
                            }} />
                          {originNode}
                        </div>
                      )}
                    >
                      <Button icon={<UploadOutlined />}>上传文件</Button>
                    </Upload>
                    {existingAttachments.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        {existingAttachments.map(a => (
                          <Tag key={a.id} closable onClose={() => handleDeleteExisting(a.id)} style={{ marginBottom: 4 }}>
                            {a.file_name}
                          </Tag>
                        ))}
                      </div>
                    )}
                  </div>
                </Col>
              )}
            </Row>
          )}
        </div>
      </Form>
    </Modal>
  );
}
