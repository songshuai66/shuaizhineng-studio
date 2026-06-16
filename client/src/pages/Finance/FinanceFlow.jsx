import React, { useState, useEffect, useCallback } from 'react';
import { Table, Select, DatePicker, Card, Statistic, Row, Col, Space, Input, Tag, Descriptions } from 'antd';
import useFinanceData from './hooks/useFinanceData';
import useFinanceFlowColumns from './columns/useFinanceFlowColumns';
import request from '../../utils/request';

const CATEGORY_OPTIONS = ['合同收款', '项目收款', '采购付款', '服务收入', '装修收款', '退款', '报销', '工资', '房租', '水电', '差旅', '转账', '其他']
  .map(v => ({ label: v, value: v }));

const REF_TYPE_OPTIONS = [
  { label: '手动', value: 'manual' },
  { label: '合同', value: 'contract' },
  { label: '支出', value: 'expense' },
  { label: '采购', value: 'purchase' },
  { label: '服务', value: 'service' },
  { label: '装修', value: 'renovation' },
];

export default function FinanceFlow() {
  const { data, loading, fetchData } = useFinanceData('/finance/flow');
  const [accounts, setAccounts] = useState([]);
  const [filterAccount, setFilterAccount] = useState(null);
  const [filterDirection, setFilterDirection] = useState(null);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterRefType, setFilterRefType] = useState(null);
  const [dateRange, setDateRange] = useState(null);
  const [filterKeyword, setFilterKeyword] = useState('');
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailRecord, setDetailRecord] = useState(null);

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    request.get('/finance-accounts').then(r => setAccounts(r.data?.list || [])).catch(() => {});
  }, []);

  const doFilter = useCallback(() => {
    const params = {};
    if (filterAccount) params.account_id = filterAccount;
    if (filterDirection) params.direction = filterDirection;
    if (filterCategory) params.category = filterCategory;
    if (filterRefType) params.reference_type = filterRefType;
    if (dateRange?.[0]) params.start_date = dateRange[0].format('YYYY-MM-DD');
    if (dateRange?.[1]) params.end_date = dateRange[1].format('YYYY-MM-DD');
    if (filterKeyword) params.keyword = filterKeyword;
    fetchData(params);
  }, [filterAccount, filterDirection, filterCategory, filterRefType, dateRange, filterKeyword, fetchData]);

  useEffect(() => { doFilter(); }, [doFilter]);

  const stats = React.useMemo(() => {
    const isIncome = (r) => r.direction === '收入' || r.direction === 'income';
    const income = data.filter(isIncome).reduce((s, r) => s + (r.amount || 0), 0);
    const expense = data.filter(r => !isIncome(r)).reduce((s, r) => s + (r.amount || 0), 0);
    const first = data[0];
    const last = data[data.length - 1];
    const openingBalance = first
      ? (first.balance || 0) - (isIncome(first) ? (first.amount || 0) : -(first.amount || 0))
      : 0;
    const endingBalance = last ? (last.balance || 0) : 0;
    return { openingBalance, income, expense, endingBalance };
  }, [data]);

  const handleViewDetail = useCallback((record) => {
    setDetailRecord(record); setDetailVisible(true);
  }, []);

  const expandedRowRender = useCallback((record) => (
    <Descriptions size="small" bordered column={3} style={{ margin: '8px 0' }}>
      <Descriptions.Item label="流水号">{record.flow_no}</Descriptions.Item>
      <Descriptions.Item label="关联单号">{record.reference_no || '-'}</Descriptions.Item>
      <Descriptions.Item label="关联类型">{record.reference_type ? <Tag>{record.reference_type}</Tag> : '-'}</Descriptions.Item>
      <Descriptions.Item label="对方">{record.counterparty || '-'}</Descriptions.Item>
      <Descriptions.Item label="备注">{record.remark || '-'}</Descriptions.Item>
      <Descriptions.Item label="操作人">{record.operator_name || '-'}</Descriptions.Item>
    </Descriptions>
  ), []);

  const columns = useFinanceFlowColumns({ onViewDetail: handleViewDetail });

  return (
    <div data-dev="财务流水 | finance_flow">
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card size="small" data-dev="财务流水 > 统计 | 期初余额"><Statistic title="期初余额" value={stats.openingBalance} prefix="¥" precision={0} styles={{ content: { color: '#1677ff' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="财务流水 > 统计 | 期内收入"><Statistic title="期内收入" value={stats.income} prefix="¥" precision={0} styles={{ content: { color: '#52c41a' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="财务流水 > 统计 | 期内支出"><Statistic title="期内支出" value={stats.expense} prefix="¥" precision={0} styles={{ content: { color: '#ff4d4f' } }} /></Card></Col>
        <Col flex={1}><Card size="small" data-dev="财务流水 > 统计 | 期末余额"><Statistic title="期末余额" value={stats.endingBalance} prefix="¥" precision={0} styles={{ content: { color: '#722ed1' } }} /></Card></Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select allowClear showSearch optionFilterProp="label" style={{ width: 150 }}
            value={filterAccount} onChange={setFilterAccount}
            options={accounts.map(a => ({ label: a.name, value: a.id }))}
            placeholder="筛选账户" data-dev="财务流水 > 筛选 | 账户" />
          <Select allowClear style={{ width: 110 }}
            value={filterDirection} onChange={setFilterDirection}
            options={[{ label: '收入', value: 'income' }, { label: '支出', value: 'expense' }]}
            placeholder="收支方向" data-dev="财务流水 > 筛选 | 方向" />
          <Select allowClear showSearch style={{ width: 130 }}
            value={filterCategory} onChange={setFilterCategory}
            options={CATEGORY_OPTIONS} placeholder="类别" data-dev="财务流水 > 筛选 | 类别" />
          <Select allowClear style={{ width: 120 }}
            value={filterRefType} onChange={setFilterRefType}
            options={REF_TYPE_OPTIONS} placeholder="关联类型" data-dev="财务流水 > 筛选 | 关联类型" />
          <DatePicker.RangePicker value={dateRange} onChange={setDateRange} data-dev="财务流水 > 筛选 | 日期范围" />
          <Input allowClear style={{ width: 160 }} value={filterKeyword}
            onChange={e => setFilterKeyword(e.target.value)} placeholder="搜索流水号/摘要" data-dev="财务流水 > 筛选 | 关键词" />
        </Space>
      </Card>

      <Card size="small" title={<span data-dev="财务流水 | 流水列表">财务流水</span>}>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading}
          size="small" scroll={{ x: 1500 }}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }}
          expandable={{ expandedRowRender, rowExpandable: () => true }} />
      </Card>

      {detailVisible && detailRecord && (
        <Card title="流水详情" size="small" style={{ marginTop: 16 }}
          extra={<a onClick={() => setDetailVisible(false)}>关闭</a>}
          data-dev="财务流水 > 详情卡片 | flow_detail">
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="流水号">{detailRecord.flow_no}</Descriptions.Item>
            <Descriptions.Item label="日期">{detailRecord.transaction_on}</Descriptions.Item>
            <Descriptions.Item label="方向"><Tag color={detailRecord.direction === '收入' || detailRecord.direction === 'income' ? 'green' : 'red'}>{detailRecord.direction}</Tag></Descriptions.Item>
            <Descriptions.Item label="金额"><span style={{ fontWeight: 600, color: detailRecord.direction === '收入' || detailRecord.direction === 'income' ? '#52c41a' : '#ff4d4f' }}>¥{Number(detailRecord.amount || 0).toLocaleString()}</span></Descriptions.Item>
            <Descriptions.Item label="账户">{detailRecord.account_name}</Descriptions.Item>
            <Descriptions.Item label="余额">¥{Number(detailRecord.balance || 0).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="类别">{detailRecord.category}</Descriptions.Item>
            <Descriptions.Item label="关联类型">{detailRecord.reference_type || '-'}</Descriptions.Item>
            <Descriptions.Item label="对方">{detailRecord.counterparty || '-'}</Descriptions.Item>
            <Descriptions.Item label="关联单号">{detailRecord.reference_no || '-'}</Descriptions.Item>
            <Descriptions.Item label="摘要" span={2}>{detailRecord.summary || '-'}</Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>{detailRecord.remark || '-'}</Descriptions.Item>
            <Descriptions.Item label="操作人">{detailRecord.operator_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="操作时间">{detailRecord.created_at || '-'}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}
    </div>
  );
}
