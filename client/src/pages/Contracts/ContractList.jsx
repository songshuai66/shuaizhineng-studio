import { useState } from 'react';
import { Table, Button, Space, Card, Row, Col, Statistic, Input, Select, message, Descriptions, Tag, Modal } from 'antd';
import { PlusOutlined, SearchOutlined, ReloadOutlined, FileSearchOutlined, ClockCircleOutlined, CheckCircleOutlined, DollarOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import useContractData from './hooks/useContractData';
import useContractColumns from './hooks/useContractColumns';
import ContractFormModal from './components/ContractFormModal';
import SignModal from './components/SignModal';
import { CONTRACT_TYPES, STATUS_COLORS } from './constants';
import { useBusinessLineOptions } from '../../hooks/useBusinessLine';

export default function ContractList() {
  const { options: businessLineOptions } = useBusinessLineOptions();
  const { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, resetFilters, refresh } = useContractData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [signContract, setSignContract] = useState(null);

  const handleDelete = async (id) => {
    try { await request.delete(`/contracts/${id}`); message.success('删除成功'); refresh(); }
    catch (e) { message.error(e?.message || '删除失败'); }
  };

  const columns = useContractColumns({
    onView: r => setDetailItem(r),
    onEdit: r => { setEditItem(r); setModalOpen(true); },
    onDelete: handleDelete,
    onSign: r => { setSignContract(r); setSignModalOpen(true); },
  });

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}><Card style={{ borderRadius: 14 }}><Statistic title="合同总数" value={summary.total} prefix={<FileSearchOutlined />} /></Card></Col>
        <Col span={6}><Card style={{ borderRadius: 14 }}><Statistic title="待签署" value={summary.pending} styles={{ content: { color: '#ff9500' } }} prefix={<ClockCircleOutlined />} /></Card></Col>
        <Col span={6}><Card style={{ borderRadius: 14 }}><Statistic title="已签署" value={summary.signed} styles={{ content: { color: '#34c759' } }} prefix={<CheckCircleOutlined />} /></Card></Col>
        <Col span={6}><Card style={{ borderRadius: 14 }}><Statistic title="合同总金额" value={summary.totalAmount} prefix={<DollarOutlined />} formatter={v => `¥${Number(v).toLocaleString()}`} /></Card></Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]} align="middle">
          <Col flex="auto">
            <Space wrap size={12}>
              <Input placeholder="搜索合同编号/名称/客户" prefix={<SearchOutlined />}
                value={filters.keyword} onChange={e => setFilter('keyword', e.target.value)} onPressEnter={refresh}
                style={{ width: 260 }} allowClear data-dev="合同 > 列表 > 搜索 | keyword" />
              <Select placeholder="状态" value={filters.status || undefined} onChange={v => setFilter('status', v || '')}
                options={['草稿','待签署','客户已签','已签署','已作废'].map(s => ({ label: s, value: s }))} allowClear style={{ width: 110 }} />
              <Select placeholder="合同类型" value={filters.contract_type || undefined} onChange={v => setFilter('contract_type', v || '')}
                options={CONTRACT_TYPES.map(t => ({ label: t, value: t }))} allowClear style={{ width: 120 }} />
              <Select placeholder="业务线" value={filters.business_line || undefined} onChange={v => setFilter('business_line', v || '')}
                options={businessLineOptions} allowClear style={{ width: 140 }} />
            </Space>
          </Col>
          <Col>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={refresh}>搜索</Button>
              <Button icon={<ReloadOutlined />} onClick={resetFilters}>重置</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card
        title={<Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditItem(null); setModalOpen(true); }} data-dev="合同 > 列表 > 创建合同 | add">创建合同</Button>}
        extra={<span>共 {total} 条</span>}
      >
        <Table dataSource={list} columns={columns} rowKey="id" loading={loading} scroll={{ x: 1500 }}
          pagination={{ current: page, pageSize, total, showSizeChanger: true, showQuickJumper: true, showTotal: t => `共 ${t} 条`, pageSizeOptions: ['10','20','50','100'], onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
      </Card>

      <ContractFormModal open={modalOpen} editItem={editItem} onClose={() => { setModalOpen(false); setEditItem(null); }} onSuccess={refresh} />
      <SignModal open={signModalOpen} contract={signContract} onClose={() => { setSignModalOpen(false); setSignContract(null); }} onSuccess={refresh} />

      <Modal title={`合同详情 - ${detailItem?.title || ''}`} open={!!detailItem} onCancel={() => setDetailItem(null)} footer={null} width={700}>
        {detailItem && (
          <Descriptions bordered size="small" column={2}>
            <Descriptions.Item label="合同编号">{detailItem.contract_no}</Descriptions.Item>
            <Descriptions.Item label="合同名称">{detailItem.title}</Descriptions.Item>
            <Descriptions.Item label="客户">{detailItem.customer_name}</Descriptions.Item>
            <Descriptions.Item label="项目">{detailItem.project_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="合同类型"><Tag color="blue">{detailItem.contract_type || '-'}</Tag></Descriptions.Item>
            <Descriptions.Item label="业务线"><Tag color="purple">{detailItem.business_line || '-'}</Tag></Descriptions.Item>
            <Descriptions.Item label="金额">¥{Number(detailItem.amount || 0).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="状态"><Tag color={STATUS_COLORS[detailItem.status]}>{detailItem.status}</Tag></Descriptions.Item>
            <Descriptions.Item label="签章">{detailItem.seal_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="签署日期">{detailItem.sign_date || '-'}</Descriptions.Item>
            <Descriptions.Item label="到期日期">{detailItem.expire_date || '-'}</Descriptions.Item>
            <Descriptions.Item label="模板">{detailItem.template_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{detailItem.remark || '-'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
