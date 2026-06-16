import { Card } from 'antd';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const PIE_COLORS = ['#007AFF', '#5856d6', '#34c759', '#ff9500', '#ff3b30', '#af52de', '#5ac8fa', '#ff2d55'];

export default function BusinessLinePie({ data, cardStyle }) {
  return (
    <Card title="业务线分布" size="small" data-dev="业务线分布 | dashboard:business" style={{ ...cardStyle }}>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={35}>
              {data.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v, n, props) => [`${v}个项目`, props.payload.name]} />
          </PieChart>
        </ResponsiveContainer>
      ) : <div style={{ textAlign: 'center', padding: 30, color: '#999' }}>暂无数据</div>}
    </Card>
  );
}
