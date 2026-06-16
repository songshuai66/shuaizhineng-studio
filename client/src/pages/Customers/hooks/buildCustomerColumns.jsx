import React from 'react';
import { Space, Tag, Typography, Button, Tooltip, Popconfirm, Popover, Spin, Timeline } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined, UserOutlined, ClockCircleOutlined, MessageOutlined, DollarOutlined, BlockOutlined, ProjectOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { formatPhone } from '../../../utils/format';

const { Text } = Typography;

/**
 * 根据 customer_field_configs 中的配置动态生成表格列定义。
 * 列标题/顺序/显隐以「设置 > 字段显示 > 客户池」的配置为准。
 *
 * @param {Object}   opts
 * @param {Array}    opts.fieldConfigs   - useCustomerFieldConfig 返回的 apiExtFields（已按该页面的 display_order 排序）
 * @param {Object}   opts.context        - 页面上下文（sortBy/sortDir/logs/followStatusColorMap/handlers...）
 * @param {string}   opts.page           - 'pool' | 'mine'
 * @param {number}   opts.pageNum        - 当前页码（MyCustomers 的序号列需要）
 * @param {number}   opts.pageSize       - 每页条数
 */
export function buildCustomerColumns({ fieldConfigs, context, page = 'pool', pageNum = 1, pageSize = 20 }) {
  const {
    sortBy, sortDir,
    followStatusColorMap,
    fetchLogs, setShowAllLogs, logs, logsLoading, showAllLogs,
    onFollowUpClick,
    handleView, handleEdit, handleDelete,
    activeTab,
    dataScope = 'self',
  } = context;

  // ============ 渲染器注册表：field_key → 特殊渲染逻辑 ============
  const SPECIAL_RENDERERS = {
    name: (val) => (
      <Space>
        <UserOutlined style={{ color: '#007AFF' }} />
        <Text strong>{val || '-'}</Text>
      </Space>
    ),

    phone: (val) => formatPhone(val) || '-',

    follow_status: (val, record) => (
      <Popover
        trigger="hover"
        placement="bottom"
        onOpenChange={(visible) => { if (visible && fetchLogs) { fetchLogs(record.id); setShowAllLogs?.(false); } }}
        content={
          <div style={{ width: 320, maxHeight: 400, overflow: 'auto' }}>
            <div style={{ marginBottom: 12, fontWeight: 600, fontSize: 14 }}>
              <ClockCircleOutlined style={{ marginRight: 6 }} />跟进记录
            </div>
            {logsLoading ? (
              <div style={{ textAlign: 'center', padding: 20 }}><Spin size="small" /></div>
            ) : (
              logs?.length > 0 ? (
                <>
                  <Timeline
                    items={(showAllLogs ? logs : logs.slice(0, 3)).map((log) => ({
                      color: log.old_status ? 'blue' : 'green',
                      children: (
                        <div style={{ paddingBottom: 4 }}>
                          <div style={{ fontWeight: 500, fontSize: 13 }}>{log.new_status}</div>
                          {log.old_status && (
                            <div style={{ color: '#999', fontSize: 12 }}>从「{log.old_status}」变更</div>
                          )}
                          {log.remark && (
                            <div style={{ color: '#666', fontSize: 12, marginTop: 2 }}>{log.remark}</div>
                          )}
                          <div style={{ color: '#999', fontSize: 11, marginTop: 2 }}>
                            {log.operator_name || '系统'}
                            {log.manager_name && <span style={{ color: '#007AFF' }}>（经理：{log.manager_name}）</span>}
                            {' · '}{dayjs(log.created_at).format('MM-DD HH:mm')}
                          </div>
                        </div>
                      ),
                    }))}
                  />
                  {logs?.length > 3 && !showAllLogs && (
                    <div style={{ color: '#999', fontSize: 12, textAlign: 'center', paddingTop: 4 }}>
                      仅显示最近 3 条，共 {logs.length} 条记录{' '}
                      <a onClick={() => setShowAllLogs(true)}>查看全部</a>
                    </div>
                  )}
                  {showAllLogs && (
                    <div style={{ textAlign: 'center', paddingTop: 4 }}>
                      <a onClick={() => setShowAllLogs(false)}>收起</a>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ color: '#999', textAlign: 'center', padding: 20 }}>暂无跟进记录</div>
              )
            )}
          </div>
        }
      >
        <Tag
          color={followStatusColorMap?.[val] || 'default'}
          style={{ cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); onFollowUpClick?.(record); }}
        >
          {val || '未跟进'}
        </Tag>
      </Popover>
    ),

    service_status: (val) => val ? <Tag color="blue">{val}</Tag> : <Text type="secondary">-</Text>,

    created_at: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-',
    updated_at: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-',
    last_follow_time: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : <Text type="secondary">-</Text>,

    customer_demand: (val) => <Text ellipsis={{ tooltip: val }}>{val || '-'}</Text>,

    customer_manager_name: (val) => {
      if (!val) return <Text type="secondary">-</Text>;
      return (
        <Tag
          color="blue"
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            context.onManagerHistoryClick?.(record);
          }}
        >
          {val}
        </Tag>
      );
    },

    last_manager_name: (val, record) => {
      if (!val) return <Text type="secondary">-</Text>;
      return (
        <Tag
          color="blue"
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            context.onManagerHistoryClick?.(record);
          }}
        >
          {val}
        </Tag>
      );
    },
  };

  // ============ 字段是否应该出现在表格中 ============
  function isTableField(field) {
    // 系统自动填充字段（不在表格中展示）
    const EXCLUDED = new Set(['customer_manager_id', 'tenant_id', 'ext_data', 'password', 'appointment_on', 'appointment_status']);
    if (EXCLUDED.has(field.field_key)) return false;
    // 只在表单中展示、不在列表展示的（可通过 section 或 page_config 判断）
    if (field.section === 'hidden') return false;
    return true;
  }

  // ============ 默认宽度映射 ============
  const DEFAULT_WIDTHS = {
    name: 110, phone: 140, follow_status: 130,
    business_category: 100, creator_name: 100, customer_manager_name: 100,
    created_at: 160, updated_at: 160, customer_demand: 200,
    community: 140, house_area: 90, address: 200, remark: 200,
    service_status: 100, last_follow_time: 150,
  };

  // ============ 可排序字段 ============
  const SORTABLE_FIELDS = new Set(['name', 'follow_status', 'created_at', 'updated_at']);

  // ============ 生成列 ============
  const columns = [];

  // 第一列统一用序号
  columns.push({
    title: '序号',
    key: 'index',
    width: 60,
    render: (_text, _record, index) => (pageNum - 1) * pageSize + index + 1,
  });

  // 从 fieldConfigs 动态生成数据列
  (fieldConfigs || []).forEach((field) => {
    if (!isTableField(field)) return;

    const fk = field.field_key;
    const label = field.field_label || field.name || fk;
    const width = DEFAULT_WIDTHS[fk] || 120;
    const renderer = SPECIAL_RENDERERS[fk];
    const isSortable = SORTABLE_FIELDS.has(fk);

    const col = {
      title: label,
      dataIndex: fk,
      key: fk,
      width,
      render: renderer || ((val) => val != null ? String(val) : '-'),
    };

    if (isSortable) {
      col.sorter = true;
      col.columnKey = fk;
      col.sortOrder = sortBy === fk ? (sortDir === 'ASC' ? 'ascend' : 'descend') : null;
    }

    if (fk === 'customer_demand' || fk === 'community' || fk === 'address' || fk === 'remark') {
      col.ellipsis = true;
    }

    // 我的客户"已成交"tab下的 service_status 条件展示已在 fieldConfigs 的 visible 中控制
    columns.push(col);
  });

  // 操作列
  if (page === 'pool') {
    columns.push({
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="查看详情">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleView?.(record)} />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => handleEdit?.(record)} />
          </Tooltip>
          <Popconfirm title="确定删除该客户？" onConfirm={() => handleDelete?.(record.id)}>
            <Tooltip title="删除">
              <Button type="text" danger size="small" icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    });
  } else {
    const showSalesAdvisor = dataScope !== 'self';
    columns.push({
      title: '操作',
      key: 'action',
      width: showSalesAdvisor ? 160 : 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="查看详情">
            <Button type="text" size="small" icon={<EyeOutlined />} onClick={() => handleView?.(record)} />
          </Tooltip>
          <Tooltip title="跟进">
            <Button type="text" size="small" icon={<MessageOutlined />} onClick={() => onFollowUpClick?.(record)} />
          </Tooltip>
          {activeTab === '已成交' ? (
            <Tooltip title="创建项目">
              <Button type="text" size="small" icon={<ProjectOutlined />}
                onClick={() => window.open(`/projects/list?customer_id=${record.id}&action=create`, '_blank')} />
            </Tooltip>
          ) : (
            <>
              <Tooltip title="快速报价">
                <Button type="text" size="small" icon={<DollarOutlined />} onClick={() => { window.location.href = `/designs/quick-quote?customer_id=${record.id}`; }} />
              </Tooltip>
              <Tooltip title="方案设计">
                <Button type="text" size="small" icon={<BlockOutlined />} onClick={() => window.open(`/designs/list?customer_id=${record.id}`, '_blank')} />
              </Tooltip>
            </>
          )}
        </Space>
      ),
    });
  }

  return columns;
}
