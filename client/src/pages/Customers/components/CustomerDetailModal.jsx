import React, { useEffect, useState } from 'react';
import { Modal, Descriptions, Tag, Row, Col, Space, Button, Typography, Card, Table } from 'antd';
import { EyeOutlined, EditOutlined, UserOutlined, PhoneOutlined, ClockCircleOutlined, PaperClipOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { formatDetailValue } from '../hooks/useFieldHelpers';
import { useAttachments } from '../hooks/useAttachments';
import { CustomerRelations } from './CustomerRelations';
import request from '../../../utils/request';
import AttachmentPreview from '../../../components/AttachmentPreview';
import { formatPhone } from '../../../utils/format';

const { Text, Title } = Typography;

export function CustomerDetailModal({
  detailVisible, currentRecord, setDetailVisible, handleEdit,
  basicExtraFields, houseExtraFields, extendExtraFields,
  optionsMap,
  categoryConfigs, statusInfoNodes, followStatusColorMap,
  getDisplayConfigNow,
}) {
  const [relations, setRelations] = useState(null);

  const att = useAttachments(currentRecord?.id, detailVisible);

  useEffect(() => {
    if (detailVisible && currentRecord?.id) {
      request.get(`/customers/${currentRecord.id}/relations`).then(res => {
        if (res?.code === 200) setRelations(res.data);
      }).catch(() => {});
    } else {
      setRelations(null);
    }
  }, [detailVisible, currentRecord?.id]);

  return (
    <Modal
      title={
        <Space>
          <EyeOutlined />
          <span>客户详情</span>
          <Tag color="blue">KH{currentRecord ? String(currentRecord.id).padStart(4, '0') : ''}</Tag>
        </Space>
      }
      open={detailVisible}
      onCancel={() => setDetailVisible(false)}
      footer={[
        <Button key="close" onClick={() => setDetailVisible(false)} data-dev="客户池 > 详情 > 关闭按钮">关闭</Button>,
        <Button key="edit" type="primary" icon={<EditOutlined />} onClick={() => {
          setDetailVisible(false);
          handleEdit(currentRecord);
        }} data-dev="客户池 > 详情 > 编辑按钮">编辑</Button>,
      ]}
      width={800}
    >
      {currentRecord && (() => {
        const displayConfig = getDisplayConfigNow();

        return (
          <div>
            {/* 基本信息 */}
            <Descriptions column={3} size="small" bordered style={{ marginBottom: 0 }}>
              <Descriptions.Item label={<span data-dev="客户池 > 详情 > 客户姓名 | name">客户姓名</span>}>
                <Space><UserOutlined style={{ color: '#007AFF' }} /><Text strong>{currentRecord.name}</Text></Space>
              </Descriptions.Item>
              <Descriptions.Item label={<span data-dev="客户池 > 详情 > 电话 | phone">电话</span>}>
                <Space><PhoneOutlined style={{ color: '#52c41a' }} /><Text>{formatPhone(currentRecord.phone) || '-'}</Text></Space>
              </Descriptions.Item>
              <Descriptions.Item label={<span data-dev="客户池 > 详情 > 业务类别 | business_category">业务类别</span>}>
                <Text>{currentRecord.business_category || '-'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label={<span data-dev="客户池 > 详情 > 客户经理 | customer_manager_name">客户经理</span>}>
                <Text>{currentRecord.customer_manager_name || '-'}</Text>
              </Descriptions.Item>
              {basicExtraFields.map(f => (
                <Descriptions.Item key={f.field_key} label={<span data-dev={`客户池 > 详情 > ${f.section || '基本信息'} > ${f.name} | ${f.field_key}`}>{f.name}</span>}>
                  {formatDetailValue(f, currentRecord[f.field_key], optionsMap)}
                </Descriptions.Item>
              ))}
            </Descriptions>

            {/* 房屋信息 */}
            {houseExtraFields.length > 0 && (
              <Descriptions column={3} size="small" bordered style={{ marginTop: 16 }}>
                {houseExtraFields.map(f => (
                  <Descriptions.Item key={f.field_key} label={<span data-dev={`客户池 > 详情 > 房屋信息 > ${f.name} | ${f.field_key}`}>{f.name}</span>}>
                    {formatDetailValue(f, currentRecord[f.field_key], optionsMap)}
                  </Descriptions.Item>
                ))}
              </Descriptions>
            )}

            {/* 状态信息 */}
            <Descriptions column={3} size="small" bordered style={{ marginTop: 16 }}>
              {(() => {
                const pt = 'follow_status';
                const cfg = categoryConfigs[pt];
                if (!cfg || cfg.visible === 0) return null;
                const nodes = statusInfoNodes[pt] || [];
                if (nodes.length === 0) return null;
                if (displayConfig['follow_status']?.display === false) return null;
                const val = currentRecord['follow_status'];
                return (
                  <Descriptions.Item key={pt} label={<span data-dev="客户池 > 详情 > 跟进状态 | follow_status">跟进状态</span>}>
                    {val ? <Tag color={followStatusColorMap[val]}>{val}</Tag> : '-'}
                  </Descriptions.Item>
                );
              })()}
            </Descriptions>

            {/* 拓展信息 */}
            <Descriptions column={2} size="small" bordered style={{ marginTop: 16 }}>
              {extendExtraFields.map(f => (
                <Descriptions.Item key={f.field_key} label={<span data-dev={`客户池 > 详情 > 拓展信息 > ${f.name} | ${f.field_key}`}>{f.name}</span>}>
                  {formatDetailValue(f, currentRecord[f.field_key], optionsMap)}
                </Descriptions.Item>
              ))}
              <Descriptions.Item label={<span data-dev="客户池 > 详情 > 客户需求 | customer_demand">客户需求</span>} span={2}>
                {(() => {
                  const demand = currentRecord.customer_demand;
                  if (!demand) return '-';
                  if (Array.isArray(demand)) {
                    return demand.length === 0 ? '-' : (
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {demand.map((item, i) => (
                          <li key={i} style={{ textDecoration: item.checked ? 'line-through' : 'none', color: item.checked ? '#999' : 'inherit' }}>
                            {item.text}
                            {item.note ? <div style={{ fontSize: 11, color: '#888' }}>{item.note}</div> : null}
                          </li>
                        ))}
                      </ul>
                    );
                  }
                  return String(demand);
                })()}
              </Descriptions.Item>
            </Descriptions>

            {/* 附件列表 */}
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Title level={5} style={{ margin: 0 }} data-dev="客户池 > 详情 > 附件列表 | attachments">
                  <PaperClipOutlined style={{ marginRight: 6 }} />附件列表
                </Title>
                {att.renderUploader()}
              </div>
              <Table
                columns={att.attachmentColumns}
                dataSource={att.attachments}
                rowKey="id"
                size="small"
                pagination={false}
                loading={att.attachmentsLoading}
                locale={{ emptyText: '暂无附件' }}
              />
            </div>

            <Row gutter={24} style={{ marginTop: 16, padding: '8px 0', color: '#999', fontSize: 12 }}>
              <Col span={12}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                创建：{currentRecord.created_at ? dayjs(currentRecord.created_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Col>
              <Col span={12}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                更新：{currentRecord.updated_at ? dayjs(currentRecord.updated_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Col>
            </Row>
          </div>
        );
      })()}

      <CustomerRelations relations={relations} pagePrefix="客户池" />

      <AttachmentPreview open={att.previewVisible} attachment={att.previewAttachment} onClose={() => att.setPreviewVisible(false)} />
    </Modal>
  );
}
