import { useState } from 'react';
import { Card, Table, Button, Input, Select, Row, Col, Statistic, Space, Modal, Descriptions, Tag, message } from 'antd';
import { PlusOutlined, FileTextOutlined, ReloadOutlined, DollarOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';
import useRenovationData from './hooks/useRenovationData';
import useRenovationColumns from './hooks/useRenovationColumns';
import { QUOTE_MODES, QUOTE_STATUS, MODE_COLORS, STATUS_COLORS } from './constants';

export default function RenovationQuote() {
  const navigate = useNavigate();
  const { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, resetFilters, refresh } = useRenovationData();
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [detailVisible, setDetailVisible] = useState(false);
  const [detail, setDetail] = useState(null);
  const [costVisible, setCostVisible] = useState(false);
  const [costData, setCostData] = useState(null);

  const handleView = async (record) => {
    try {
      const res = await request.get(`/renovation-quotes/${record.id}`);
      setDetail(res.data);
      setDetailVisible(true);
    } catch (e) { message.error('加载详情失败'); }
  };

  const handleViewCost = async (record) => {
    try {
      const res = await request.get(`/renovation-quotes/${record.id}`);
      setCostData(res.data);
      setCostVisible(true);
    } catch (e) { message.error('加载成本数据失败'); }
  };

  const handleEdit = (record) => { navigate(`/renovation/quotes/${record.id}`); };
  const handleCreate = () => { navigate('/renovation/quotes/new'); };
  const handleDelete = async (id) => {
    try { await request.delete(`/renovation-quotes/${id}`); message.success('删除成功'); refresh(); }
    catch (e) { message.error('删除失败'); }
  };

  const handleBatchDelete = async () => {
    Modal.confirm({
      title: `确认删除选中的 ${selectedRowKeys.length} 条报价单？`,
      content: '此操作不可恢复',
      onOk: async () => {
        await Promise.all(selectedRowKeys.map(id => request.delete(`/renovation-quotes/${id}`)));
        message.success('批量删除成功');
        setSelectedRowKeys([]); refresh();
      },
    });
  };

  const columns = useRenovationColumns({ onView: handleView, onViewCost: handleViewCost, onEdit: handleEdit, onDelete: handleDelete });

  const stats = [
    { title: '报价单总数', value: summary.total, icon: <FileTextOutlined />, color: '#007AFF' },
    { title: '草稿', value: summary.draft, icon: <FileTextOutlined />, color: '#5856d6' },
    { title: '已报价', value: summary.quoted, icon: <FileTextOutlined />, color: '#007AFF' },
    { title: '已签约', value: summary.signed, icon: <FileTextOutlined />, color: '#34c759' },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        {stats.map((s, i) => (
          <Col span={6} key={i}>
            <Card style={{ borderRadius: 14 }}>
              <Statistic title={s.title} value={s.value} prefix={s.icon} styles={{ content: { color: s.color } }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ borderRadius: 14, marginBottom: 16 }}>
        <Space wrap>
          <Input.Search placeholder="搜索报价单/项目/客户" allowClear style={{ width: 240 }} value={filters.keyword}
            onChange={e => setFilter('keyword', e.target.value)} onSearch={() => refresh()} data-dev="装修 > 报价 > 筛选 > 关键词 | keyword" />
          <Select placeholder="报价模式" allowClear style={{ width: 100 }} value={filters.mode || undefined}
            onChange={v => setFilter('mode', v || '')} options={QUOTE_MODES.map(m => ({ label: m, value: m }))} data-dev="装修 > 报价 > 筛选 > 模式 | mode" />
          <Select placeholder="状态" allowClear style={{ width: 100 }} value={filters.status || undefined}
            onChange={v => setFilter('status', v || '')} options={QUOTE_STATUS.map(s => ({ label: s, value: s }))} data-dev="装修 > 报价 > 筛选 > 状态 | status" />
          <Button icon={<ReloadOutlined />} onClick={resetFilters}>重置</Button>
        </Space>
      </Card>

      <Card title={
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate} data-dev="装修 > 报价 > 新增 | add">创建报价单</Button>
          {selectedRowKeys.length > 0 && (
            <Button danger onClick={handleBatchDelete} data-dev="装修 > 报价 > 批量删除 | batch-delete">
              删除选中 ({selectedRowKeys.length})
            </Button>
          )}
        </Space>
      } extra={<span>共 {total} 条</span>} style={{ borderRadius: 14 }}>
        <Table rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} dataSource={list} columns={columns} rowKey="id" loading={loading}
          pagination={{ current: page, pageSize, total, showTotal: t => `共 ${t} 条`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <Modal title={<span><DollarOutlined /> 成本明细</span>} open={costVisible} onCancel={() => setCostVisible(false)} width={900} footer={null}>
        {costData && (
          <div>
            <Descriptions column={4} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="报价名称">{costData.name}</Descriptions.Item>
              <Descriptions.Item label="模式"><Tag color={MODE_COLORS[costData.mode]}>{costData.mode}</Tag></Descriptions.Item>
              <Descriptions.Item label="对外总价">¥{Number(costData.total_amount || 0).toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="预估成本">¥{Number((costData.items || []).reduce((s, i) => s + (i.quantity || 0) * (i.cost_unit_price || 0), 0)).toLocaleString()}</Descriptions.Item>
            </Descriptions>
            <Table dataSource={costData.items || []} rowKey="id" size="small" pagination={false}
              columns={[
                { title: '施工项', dataIndex: 'name', width: 140 },
                { title: '阶段', dataIndex: 'category', width: 90, align: 'center' },
                { title: '规格', dataIndex: 'spec_name', width: 90, align: 'center', render: (v, r) => v || r.name },
                { title: '单位', dataIndex: 'unit', width: 60, align: 'center' },
                { title: '数量', dataIndex: 'quantity', width: 70, align: 'center' },
                { title: '对外单价', dataIndex: 'sale_unit_price', width: 100, align: 'center', render: v => `¥${Number(v || 0).toLocaleString()}` },
                { title: '成本单价', dataIndex: 'cost_unit_price', width: 100, align: 'center', render: v => `¥${Number(v || 0).toLocaleString()}` },
                { title: '对外小计', key: 'sale_sub', width: 100, align: 'center', render: (_, r) => `¥${((r.quantity || 0) * (r.sale_unit_price || 0)).toLocaleString()}` },
                { title: '成本小计', key: 'cost_sub', width: 100, align: 'center', render: (_, r) => `¥${((r.quantity || 0) * (r.cost_unit_price || 0)).toLocaleString()}` },
                { title: '利润', key: 'profit', width: 90, align: 'center',
                  render: (_, r) => {
                    const p = (r.quantity || 0) * ((r.sale_unit_price || 0) - (r.cost_unit_price || 0));
                    return <span style={{ color: p >= 0 ? '#34c759' : '#ff3b30' }}>¥{p.toLocaleString()}</span>;
                  }},
              ]}
              summary={() => {
                const totalCost = (costData.items || []).reduce((s, i) => s + (i.quantity || 0) * (i.cost_unit_price || 0), 0);
                const totalSale = (costData.items || []).reduce((s, i) => s + (i.quantity || 0) * (i.sale_unit_price || 0), 0);
                const totalProfit = totalSale - totalCost;
                return (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={5} align="right"><strong>合计：</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="center"><strong>¥{totalSale.toLocaleString()}</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="center"><strong>¥{totalCost.toLocaleString()}</strong></Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="center" colSpan={3}>
                      <strong style={{ color: totalProfit >= 0 ? '#34c759' : '#ff3b30' }}>利润：¥{totalProfit.toLocaleString()}</strong>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                );
              }}
            />
          </div>
        )}
      </Modal>

      <Modal title="报价单详情" open={detailVisible} onCancel={() => setDetailVisible(false)} width={800} footer={null}>
        {detail && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="报价名称">{detail.name}</Descriptions.Item>
            <Descriptions.Item label="模式"><Tag color={MODE_COLORS[detail.mode]}>{detail.mode}</Tag></Descriptions.Item>
            <Descriptions.Item label="客户">{detail.customer_name}</Descriptions.Item>
            <Descriptions.Item label="项目">{detail.project_name}</Descriptions.Item>
            <Descriptions.Item label="面积">{detail.area}㎡</Descriptions.Item>
            <Descriptions.Item label="总价">¥{Number(detail.total_amount || 0).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="状态"><Tag color={STATUS_COLORS[detail.status]}>{detail.status}</Tag></Descriptions.Item>
            <Descriptions.Item label="套餐">{detail.package_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{detail.remark || '-'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
