import React, { useState, useEffect, useCallback } from 'react';
import { Card, Tabs, Select, Table, Statistic, Row, Col, Spin, message } from 'antd';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import request from '../../utils/request';

const PIE_COLORS = ['#1677ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#13c2c2', '#eb2f96', '#fa8c16'];
const currentYear = new Date().getFullYear();

export default function FinanceReports() {
  const [activeTab, setActiveTab] = useState('monthly');
  const [year, setYear] = useState(currentYear);
  const [monthlyData, setMonthlyData] = useState(null);
  const [cashflowData, setCashflowData] = useState(null);
  const [projectProfit, setProjectProfit] = useState([]);
  const [categoryExpense, setCategoryExpense] = useState([]);
  const [loading, setLoading] = useState(false);

  const yearOptions = Array.from({ length: 5 }, (_, i) => ({ label: `${currentYear - i}年`, value: currentYear - i }));

  const fetchMonthly = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/finance-reports/monthly', { params: { year } });
      setMonthlyData(res.data || res);
    } catch { setMonthlyData(null); }
    finally { setLoading(false); }
  }, [year]);

  const fetchCashflow = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/finance-reports/cashflow', { params: { year } });
      setCashflowData(res.data || res);
    } catch { setCashflowData(null); }
    finally { setLoading(false); }
  }, [year]);

  const fetchProjectProfit = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/finance-reports/by-project');
      const list = res.data?.list || res.data || [];
      setProjectProfit(list);
    } catch { setProjectProfit([]); }
    finally { setLoading(false); }
  }, []);

  const fetchCategoryExpense = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/finance-reports/by-category');
      setCategoryExpense(res.data || []);
    } catch { setCategoryExpense([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (activeTab === 'monthly') fetchMonthly();
    else if (activeTab === 'cashflow') fetchCashflow();
    else if (activeTab === 'profit') fetchProjectProfit();
    else if (activeTab === 'category') fetchCategoryExpense();
  }, [activeTab, year, fetchMonthly, fetchCashflow, fetchProjectProfit, fetchCategoryExpense]);

  const tabItems = [
    { key: 'monthly', label: '经营月报' },
    { key: 'cashflow', label: '现金流量' },
    { key: 'profit', label: '利润分析' },
    { key: 'category', label: '费用构成' },
  ];

  const profitColumns = [
    { title: '项目名称', dataIndex: 'project_name', ellipsis: true },
    { title: '收入', dataIndex: 'income', align: 'center', render: (v) => `¥${Number(v || 0).toLocaleString()}` },
    { title: '支出', dataIndex: 'expense', align: 'center', render: (v) => `¥${Number(v || 0).toLocaleString()}` },
    { title: '利润', dataIndex: 'profit', align: 'center', render: (v) => <span style={{ color: v >= 0 ? '#52c41a' : '#ff4d4f', fontWeight: 600 }}>¥{Number(v || 0).toLocaleString()}</span> },
    { title: '利润率', dataIndex: 'profit_rate', align: 'center', render: (v) => v != null ? `${(v * 100).toFixed(1)}%` : '-' },
  ];

  const top5Projects = (projectProfit || [])
    .sort((a, b) => (b.profit || 0) - (a.profit || 0))
    .slice(0, 5);
  const monthlyChart = monthlyData?.monthly || [];
  const incomeByBusiness = monthlyData?.income_by_business || [];
  const cashflowChart = cashflowData?.monthly || [];
  const accounts = cashflowData?.accounts || [];

  return (
    <div data-dev="财务报表 | finance_report">
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems}
        style={{ marginBottom: 0 }} data-dev="财务报表 > 标签页 | tab" />

      {/* 经营月报 */}
      {activeTab === 'monthly' && (
        <>
          <Card size="small" style={{ marginBottom: 16 }}>
            <Select value={year} onChange={setYear} options={yearOptions} style={{ width: 120 }}
              data-dev="财务报表 > 经营月报 > 年份选择" />
          </Card>
          <Spin spinning={loading}>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <Card size="small" title="月度收入/支出/利润趋势" data-dev="财务报表 > 经营月报 > 月度趋势图">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={monthlyChart}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(v) => `¥${Number(v).toLocaleString()}`} />
                      <Legend />
                      <Line type="monotone" dataKey="income" stroke="#52c41a" name="收入" strokeWidth={2} />
                      <Line type="monotone" dataKey="expense" stroke="#ff4d4f" name="支出" strokeWidth={2} />
                      <Line type="monotone" dataKey="profit" stroke="#1677ff" name="利润" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
              <Col span={12}>
                <Card size="small" title="收入业务线分布" data-dev="财务报表 > 经营月报 > 业务线分布">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={incomeByBusiness} dataKey="amount" nameKey="business_line"
                        cx="50%" cy="50%" outerRadius={100} label={({ business_line, percent }) => `${business_line} ${(percent * 100).toFixed(0)}%`}>
                        {incomeByBusiness.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => `¥${Number(v).toLocaleString()}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
            </Row>
            <Card size="small" title="TOP 5 项目利润排行" data-dev="财务报表 > 经营月报 > TOP5项目">
              <Table dataSource={top5Projects} columns={profitColumns} rowKey="project_id"
                size="small" pagination={false} />
            </Card>
          </Spin>
        </>
      )}

      {/* 现金流量 */}
      {activeTab === 'cashflow' && (
        <>
          <Card size="small" style={{ marginBottom: 16 }}>
            <Select value={year} onChange={setYear} options={yearOptions} style={{ width: 120 }}
              data-dev="财务报表 > 现金流量 > 年份选择" />
          </Card>
          <Spin spinning={loading}>
            <Card size="small" title="月度现金流" style={{ marginBottom: 16 }} data-dev="财务报表 > 现金流量 > 现金流图">
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={cashflowChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(v) => `¥${Number(v).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="inflow" fill="#52c41a" name="现金流入" />
                  <Bar dataKey="outflow" fill="#ff4d4f" name="现金流出" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Row gutter={[16, 16]}>
              {accounts.map((acc) => (
                <Col key={acc.id} xs={24} sm={12} md={8} lg={6}>
                  <Card size="small" data-dev={`财务报表 > 现金流量 > 账户余额 | ${acc.name}`}>
                    <Statistic title={acc.name} value={acc.balance || 0}
                      prefix="¥" precision={2}
                      styles={{ content: { color: (acc.balance || 0) >= 0 ? '#52c41a' : '#ff4d4f' } }} />
                  </Card>
                </Col>
              ))}
            </Row>
          </Spin>
        </>
      )}

      {/* 利润分析 */}
      {activeTab === 'profit' && (
        <Spin spinning={loading}>
          <Card size="small" title="项目利润排行" data-dev="财务报表 > 利润分析 | 项目利润排行">
            <Table dataSource={projectProfit} columns={profitColumns} rowKey="project_id"
              size="small" pagination={{ pageSize: 20, showTotal: t => `共 ${t} 条` }}
              scroll={{ x: 700 }} />
          </Card>
        </Spin>
      )}

      {/* 费用构成 */}
      {activeTab === 'category' && (
        <Spin spinning={loading}>
          <Card size="small" title="费用类别构成" data-dev="财务报表 > 费用构成 | 费用饼图">
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie data={categoryExpense} dataKey="amount" nameKey="category"
                  cx="50%" cy="50%" outerRadius={150} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                  {categoryExpense.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => `¥${Number(v).toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Spin>
      )}
    </div>
  );
}
