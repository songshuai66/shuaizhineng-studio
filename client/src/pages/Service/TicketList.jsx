import { useState } from 'react';
import { Table, Button, Space, Card, Row, Col, Statistic, Input, Select, message, Segmented } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, ToolOutlined, ClockCircleOutlined, CheckCircleOutlined, FieldTimeOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useTicketData from './hooks/useTicketData';
import useTicketColumns from './hooks/useTicketColumns';
import TicketFormModal from './components/TicketFormModal';
import { SERVICE_TYPES, PRIORITY_OPTIONS, STATUS_OPTIONS } from './constants';
import { useBusinessLineOptions } from '../../hooks/useBusinessLine';

export default function TicketList() {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, resetFilters, refresh } = useTicketData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleView = (record) => { setEditItem(record); setModalOpen(true); };
  const handleEdit = (record) => { setEditItem(record); setModalOpen(true); };
  const handleDelete = async (id) => {
    try { await request.delete(`/service-tickets/${id}`); message.success('删除成功'); refresh(); }
    catch (e) { message.error(e?.message || '删除失败'); }
  };

  const columns = useTicketColumns({ onView: handleView, onEdit: handleEdit, onDelete: handleDelete });

  const displayList = activeTab === 'all' ? list : list.filter(d => d.assigned_to === user.id);

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="总工单" value={summary.total} prefix={<ToolOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="待处理" value={summary.pending} styles={{ content: { color: '#ff9500' } }} prefix={<ClockCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="本月完成" value={summary.completedThisMonth} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ borderRadius: 14 }}>
            <Statistic title="平均处理天数" value={summary.avgDays} suffix="天" prefix={<FieldTimeOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col flex="auto">
            <Space wrap size={12}>
              <Input placeholder="搜索工单编号/标题/客户" prefix={<SearchOutlined />}
                value={filters.keyword} onChange={e => setFilter('keyword', e.target.value)}
                onPressEnter={refresh} style={{ width: 260 }} allowClear data-dev="售后 > 工单列表 > 搜索 | keyword" />
              <Select placeholder="服务类型" value={filters.service_type || undefined} onChange={v => setFilter('service_type', v || '')}
                options={SERVICE_TYPES} allowClear style={{ width: 120 }} data-dev="售后 > 工单列表 > 服务类型筛选 | service_type" />
              <Select placeholder="状态" value={filters.status || undefined} onChange={v => setFilter('status', v || '')}
                options={STATUS_OPTIONS.map(t => ({ label: t, value: t }))} allowClear style={{ width: 110 }} />
              <Select placeholder="优先级" value={filters.priority || undefined} onChange={v => setFilter('priority', v || '')}
                options={PRIORITY_OPTIONS.map(t => ({ label: t, value: t }))} allowClear style={{ width: 100 }} />
              <Select placeholder="业务线" value={filters.business_line || undefined} onChange={v => setFilter('business_line', v || '')}
                options={businessLineOptions} allowClear style={{ width: 140 }} />
            </Space>
          </Col>
          <Col>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={refresh} data-dev="售后 > 工单列表 > 搜索按钮 | search">搜索</Button>
              <Button icon={<ReloadOutlined />} onClick={resetFilters} data-dev="售后 > 工单列表 > 重置 | reset">重置</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card
        title={
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); setModalOpen(true); }}
              data-dev="售后 > 工单列表 > 创建工单 | add">创建工单</Button>
          </Space>
        }
        extra={<Segmented options={[{ label: '全部工单', value: 'all' }, { label: '我的工单', value: 'my' }]} value={activeTab} onChange={setActiveTab} />}
      >
        <Table
          dataSource={displayList}
          columns={columns}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1500 }}
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true, showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条记录`,
            pageSizeOptions: ['10', '20', '50', '100'],
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      <TicketFormModal open={modalOpen} editItem={editItem} onClose={() => { setModalOpen(false); setEditItem(null); }} onSuccess={refresh} />
    </div>
  );
}
