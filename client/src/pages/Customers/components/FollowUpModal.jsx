import React, { useEffect, useRef } from 'react';
import { Modal, Card, Row, Col, Space, Tag, Typography, Button, Divider, Timeline, Input, Select } from 'antd';
import { MessageOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { formatPhone } from '../../../utils/format';

const { Text } = Typography;

export function FollowUpModal({
  followUpVisible, setFollowUpVisible,
  followUpCustomer, followUpLogs,
  followUpContent, setFollowUpContent,
  followUpStatus, setFollowUpStatus,
  followUpSubmitting,
  followStatusColorMap, statusInfoNodes,
  handleAddFollowUp,
}) {
  const timelineRef = useRef(null);
  useEffect(() => {
    if (timelineRef.current) {
      timelineRef.current.scrollTop = timelineRef.current.scrollHeight;
    }
  }, [followUpLogs]);

  return (
    <Modal
      title="跟进详情"
      open={followUpVisible}
      onCancel={() => setFollowUpVisible(false)}
      footer={null}
      width={560}
      data-dev="我的客户 > 跟进弹窗 | follow_up_modal"
    >
      <Card size="small" style={{ background: '#fafafa', marginBottom: 16 }}>
        <Row gutter={[0, 4]}>
          <Col span={24}>
            <Space size={12}>
              <Text strong style={{ fontSize: 16 }}>{followUpCustomer?.name}</Text>
              <Text type="secondary">{formatPhone(followUpCustomer?.phone)}</Text>
              <Tag color={followStatusColorMap[followUpCustomer?.follow_status] || 'default'}>
                {followUpCustomer?.follow_status || '未跟进'}
              </Tag>
            </Space>
          </Col>
          <Col span={24}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              距上次跟进：
              {followUpCustomer?.last_follow_time
                ? (() => { const d = dayjs().diff(dayjs(followUpCustomer.last_follow_time), 'day'); return d === 0 ? '今天' : `${d} 天前`; })()
                : '从未跟进'}
            </Text>
          </Col>
        </Row>
      </Card>

      <div style={{ marginBottom: 0 }}>
        <Text strong style={{ fontSize: 14 }} data-dev="我的客户 > 跟进弹窗 > 跟进记录标题 | follow_up_history_title">跟进记录</Text>
        {followUpLogs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 24, color: '#999' }}>暂无跟进记录</div>
        ) : (
          <div ref={timelineRef} style={{ maxHeight: 220, overflow: 'auto', marginTop: 8 }}>
            <Timeline
              items={followUpLogs.map((log) => ({
                color: followStatusColorMap[log.new_status] || 'blue',
                children: (
                  <div key={log.id}>
                    <div style={{ marginBottom: 4 }}>
                      <Text style={{ fontSize: 12 }} type="secondary">
                        {log.created_at ? dayjs(log.created_at).format('YYYY-MM-DD HH:mm') : ''}
                        {log.operator_name ? ` · ${log.operator_name}` : ''}
                        {log.manager_name ? <span style={{ color: '#007AFF' }}>（经理：{log.manager_name}）</span> : ''}
                      </Text>
                    </div>
                    <Tag color={followStatusColorMap[log.new_status] || 'default'} style={{ marginBottom: 4 }}>{log.new_status}</Tag>
                    {log.remark && <div><Text>{log.remark}</Text></div>}
                  </div>
                ),
              }))}
            />
          </div>
        )}
      </div>

      <Divider style={{ margin: '4px 0' }} />
      <div data-dev="我的客户 > 跟进弹窗 > 新增跟进 | follow_up_add" style={{ background: '#fafafa', borderRadius: 8, padding: 16 }}>
        <Row justify="space-between" align="middle" style={{ marginBottom: 12 }}>
          <Col>
            <Text strong style={{ fontSize: 14 }}>新增跟进</Text>
          </Col>
          <Col>
            <Select
              size="small"
              value={followUpStatus || undefined}
              onChange={setFollowUpStatus}
              style={{ width: 160 }}
              placeholder="选择跟进状态"
              options={(statusInfoNodes['follow_status'] || []).map(n => ({ label: n.node_name, value: n.node_name }))}
              data-dev="我的客户 > 跟进弹窗 > 跟进状态选择 | follow_up_status"
            />
          </Col>
        </Row>
        <Input.TextArea
          value={followUpContent}
          onChange={(e) => setFollowUpContent(e.target.value)}
          rows={3}
          placeholder="请输入跟进内容..."
          style={{ marginBottom: 12, background: '#fff' }}
          data-dev="我的客户 > 跟进弹窗 > 跟进内容输入 | follow_up_content"
        />
        <Row justify="end">
          <Col>
            <Button
              type="primary"
              icon={<MessageOutlined />}
              onClick={handleAddFollowUp}
              loading={followUpSubmitting}
              data-dev="我的客户 > 跟进弹窗 > 提交跟进按钮 | follow_up_submit"
            >
              提交跟进
            </Button>
          </Col>
        </Row>
      </div>
    </Modal>
  );
}
