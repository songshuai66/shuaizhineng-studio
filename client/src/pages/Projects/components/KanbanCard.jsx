import React from 'react';
import { Card, Tag, Space, Tooltip, Progress, Dropdown } from 'antd';
import { TeamOutlined, DollarOutlined, CalendarOutlined, EnvironmentOutlined, UserOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { statusConfig, allStatuses } from '../config/statusConfig';

export default function KanbanCard({ project, compact, configMap, customers, users, stageOrderMap, openDetail, changeProjectStatus, onOpenTicket }) {
  const blConfig = configMap[project.business_line] || { color: '#999', bg: '#fafafa' };
  const stConfig = statusConfig[project.status] || statusConfig['待启动'];
  const customer = customers.find(c => c.id === project.customer_id);
  const manager = users.find(u => u.id === project.manager_id);

  const progressPercent = (() => {
    if (project.status === '已验收' || project.status === '已结算') return 100;
    if (project.status === '已完工') return 90;
    const stages = Object.keys(stageOrderMap);
    const total = stages.length;
    if (!total) return 0;
    const curOrder = stageOrderMap[project.current_stage] ?? -1;
    if (curOrder < 0) return project.status === '待启动' ? 0 : 30;
    return Math.round((curOrder / total) * 85);
  })();

  return (
    <Card
      key={project.id}
      size="small"
      style={{
        marginBottom: compact ? 0 : 10,
        borderLeft: `4px solid ${blConfig.color}`,
        background: stConfig.bg,
        cursor: 'pointer',
        transition: 'all 0.2s',
        ...(compact ? { width: 220, flexShrink: 0 } : {}),
      }}
      hoverable
      styles={{ body: { padding: compact ? '8px 10px' : '10px 12px' } }}
      onClick={() => openDetail(project)}
      data-dev={`项目看板 > 看板 > 项目卡片 | kanban:card:${project.id}`}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: compact ? 4 : 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: compact ? 12 : 13, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {project.name}
          </div>
          {!compact && <div style={{ fontSize: 11, color: '#888' }}>{project.project_no}</div>}
        </div>
        {project.status === '已验收' && (
          <ToolOutlined
            style={{ color: '#1890ff', fontSize: compact ? 14 : 16, cursor: 'pointer', flexShrink: 0, marginRight: 4 }}
            onClick={(e) => { e.stopPropagation(); onOpenTicket?.(project); }}
            data-dev={`项目看板 > 卡片 > 创建售后工单 | kanban:create-ticket:${project.id}`}
          />
        )}
        <Dropdown
          menu={{
            items: allStatuses.filter(s => s !== project.status).map(s => ({
              key: s,
              label: <span><Tag color={statusConfig[s].color} style={{ marginRight: 4 }}>{s}</Tag> 移动到此</span>,
              onClick: (e) => { e.domEvent.stopPropagation(); changeProjectStatus(project.id, s); },
            })),
          }}
          trigger={['click']}
        >
          <Tag
            color={stConfig.color}
            style={{ cursor: 'pointer', flexShrink: 0, fontSize: compact ? 10 : 12 }}
            onClick={(e) => e.stopPropagation()}
            data-dev={`项目看板 > 卡片 > 状态标签 | kanban:status:${project.status}`}
          >
            {project.status} ▾
          </Tag>
        </Dropdown>
      </div>

      {compact ? (
        <div style={{ fontSize: 11, color: '#666' }}>
          {customer && <span>{customer.name}</span>}
          {project.contract_price > 0 && <span style={{ marginLeft: 8, color: '#fa8c16', fontWeight: 500 }}>¥{Number(project.contract_price).toLocaleString()}</span>}
        </div>
      ) : (
        <>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>
            <Space size={4} wrap>
              {customer && <span><TeamOutlined /> {customer.name}</span>}
              {manager && <span><UserOutlined /> {manager.display_name || manager.username}</span>}
            </Space>
          </div>
          {project.address && (
            <div style={{ fontSize: 11, color: '#999', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <EnvironmentOutlined /> {project.address}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
            <span style={{ color: '#fa8c16', fontWeight: 500 }}>
              <DollarOutlined /> ¥{Number(project.contract_price || 0).toLocaleString()}
            </span>
            {project.start_on && (
              <span style={{ color: '#999', fontSize: 11 }}>
                <CalendarOutlined /> {dayjs(project.start_on).format('MM/DD')}
              </span>
            )}
          </div>
          <Progress
            percent={progressPercent}
            size="small"
            strokeColor={blConfig.color}
            showInfo={false}
            style={{ marginTop: 6, marginBottom: 0 }}
          />
        </>
      )}
    </Card>
  );
}
