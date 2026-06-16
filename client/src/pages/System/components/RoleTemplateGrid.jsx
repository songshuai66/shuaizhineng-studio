import React from 'react';
import { Card, Row, Col, Button, Space, Typography, Tag, Tooltip } from 'antd';
import {
  CopyOutlined, EditOutlined, FileTextOutlined, DeleteOutlined, SafetyOutlined,
} from '@ant-design/icons';
import { migratePermissions } from '../constants/permissionTree';

const { Text } = Typography;

const RoleTemplateGrid = ({ templateRoles, onEdit, onDetail, onCopy, onDelete }) => {
  return (
    <Row gutter={[16, 16]}>
      {templateRoles.map(t => {
        const perms = migratePermissions(t.permissions);
        const isSystem = t.is_system !== 0; // 防御：未设 is_system 的模板默认视为系统模板
        return (
          <Col span={8} key={t.id}>
            <Card
              size="small"
              title={
                <Space>
                  <SafetyOutlined style={{ color: isSystem ? '#faad14' : '#007AFF' }} />
                  {t.name}
                </Space>
              }
              extra={
                <Space size={0}>
                  <Tooltip title="编辑">
                    <Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(t)} />
                  </Tooltip>
                  <Tooltip title="详情">
                    <Button type="text" size="small" icon={<FileTextOutlined />} onClick={() => onDetail(t)} />
                  </Tooltip>
                  <Tooltip title="复制创建">
                    <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => onCopy(t)} />
                  </Tooltip>
                  {!isSystem && (
                    <Tooltip title="删除">
                      <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => onDelete(t)} />
                    </Tooltip>
                  )}
                </Space>
              }
            >
              <p><Text type="secondary">{t.description}</Text></p>
              <Space>
                <Tag color={isSystem ? 'gold' : 'blue'}>{isSystem ? '系统模板' : '自定义模板'}</Tag>
                <Text type="secondary" style={{ fontSize: 12 }}>已授权 {perms.length} 项权限</Text>
              </Space>
            </Card>
          </Col>
        );
      })}
    </Row>
  );
};

export default RoleTemplateGrid;
