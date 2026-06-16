import React from 'react';
import { Card, Tag, Row, Col, Typography } from 'antd';
import { DollarOutlined, TeamOutlined, PhoneOutlined, EnvironmentOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function ScheduleProjectInfoCard({ projectInfo, customer, users, realCurrentNode, totalActualCost, configMap }) {
  return (
    <Card size="small" data-dev="施工进度 > 项目基本信息 | schedule:project-info" style={{ marginBottom: 16 }} styles={{ body: { padding: '16px 20px' } }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ width: 4, height: 48, borderRadius: 2, background: (configMap[projectInfo.business_line]?.color || '#007AFF') || '#007AFF', flexShrink: 0, marginTop: 2 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <Text strong style={{ fontSize: 16 }}>{projectInfo.name}</Text>
            <Tag color={projectInfo.status === '进行中' ? 'processing' : 'default'}>{projectInfo.status}</Tag>
            <Tag color={(configMap[projectInfo.business_line]?.color || '#007AFF') || 'default'}>{projectInfo.business_line || '-'}</Tag>
            {realCurrentNode && <Tag color="blue">{realCurrentNode.name}</Tag>}
          </div>
          <Row gutter={[24, 8]}>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><TeamOutlined style={{ marginRight: 4 }} />客户</span><div style={{ fontSize: 13, fontWeight: 500 }}>{projectInfo.customer_name || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><PhoneOutlined style={{ marginRight: 4 }} />电话</span><div style={{ fontSize: 13, fontWeight: 500 }}>{customer?.phone || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>小区</span><div style={{ fontSize: 13, fontWeight: 500 }}>{customer?.community || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>户号</span><div style={{ fontSize: 13, fontWeight: 500 }}>{customer?.house_number || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>装修风格</span><div style={{ fontSize: 13, fontWeight: 500 }}>{customer?.decoration_style || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>建筑面积(㎡)</span><div style={{ fontSize: 13, fontWeight: 500 }}>{customer?.house_area || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><EnvironmentOutlined style={{ marginRight: 4 }} />项目地址</span><div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{projectInfo.address || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>项目描述</span><div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{projectInfo.description || '-'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><DollarOutlined style={{ marginRight: 4 }} />合同金额</span><div style={{ fontSize: 14, fontWeight: 700, color: '#fa8c16' }}>¥{Number(projectInfo.contract_price || 0).toLocaleString()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>设计费</span><div style={{ fontSize: 13, fontWeight: 500 }}>¥{Number(projectInfo.design_price || 0).toLocaleString()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>施工费</span><div style={{ fontSize: 13, fontWeight: 500 }}>¥{Number(projectInfo.construction_price || 0).toLocaleString()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>总金额</span><div style={{ fontSize: 13, fontWeight: 500 }}>¥{Number(projectInfo.total_price || 0).toLocaleString()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><DollarOutlined style={{ marginRight: 4 }} />实际成本</span><div style={{ fontSize: 14, fontWeight: 700, color: totalActualCost > Number(projectInfo.contract_price || 0) ? '#FF3B30' : '#34C759' }}>¥{totalActualCost.toLocaleString()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}><ClockCircleOutlined style={{ marginRight: 4 }} />周期</span><div style={{ fontSize: 13, fontWeight: 500 }}>{projectInfo.start_on ? dayjs(projectInfo.start_on).format('YYYY-MM-DD') : '?'} ~ {projectInfo.expected_end_on ? dayjs(projectInfo.expected_end_on).format('YYYY-MM-DD') : '?'}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>项目经理</span><div style={{ fontSize: 13, fontWeight: 500 }}>{(() => { const u = users.find(x => x.id === projectInfo.manager_id); return u ? (u.display_name || u.username) : '-'; })()}</div></Col>
            <Col span={6}><span style={{ fontSize: 12, color: '#999' }}>设计师</span><div style={{ fontSize: 13, fontWeight: 500 }}>{(() => { const u = users.find(x => x.id === projectInfo.designer_id); return u ? (u.display_name || u.username) : '-'; })()}</div></Col>
          </Row>
        </div>
      </div>
    </Card>
  );
}
