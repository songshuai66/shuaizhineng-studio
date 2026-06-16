import { Card } from 'antd';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function TrendChart({ data, cardStyle }) {
  return (
    <Card title="项目趋势（近12月）" size="small" data-dev="月度趋势 | dashboard:trend" style={{ ...cardStyle }}>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v, name) => name === 'amount' ? `¥${Number(v).toLocaleString()}` : v} />
            <Line yAxisId="left" type="monotone" dataKey="count" name="项目数" stroke="#007AFF" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
            <Line yAxisId="right" type="monotone" dataKey="amount" name="合同金额" stroke="#34c759" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      ) : <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无趋势数据</div>}
    </Card>
  );
}
