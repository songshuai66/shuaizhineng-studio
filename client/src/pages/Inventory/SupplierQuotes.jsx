import { useState, useEffect } from 'react';
import { Tabs, Row, Col, Card, Statistic, message } from 'antd';
import { ShopOutlined, DollarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import request from '../../utils/request';
import QuickQuotePanel from './components/QuickQuotePanel';
import QuoteListTable from './components/QuoteListTable';

export default function SupplierQuotes() {
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({ supplierCount: 0, productCount: 0, monthCount: 0 });

  useEffect(() => {
    (async () => {
      try {
        const [sRes, pRes, qRes] = await Promise.all([
          request.get('/suppliers'),
          request.get('/products'),
          request.get('/supplier-quotations'),
        ]);
        setSuppliers(sRes.data?.list || sRes.data || []);
        setProducts(pRes.data?.list || pRes.data || []);
        const list = qRes.data?.list || [];
        setStats({
          supplierCount: [...new Set(list.map(d => d.supplier_id))].length,
          productCount: list.length,
          monthCount: list.filter(d => d.updated_at && dayjs(d.updated_at).isAfter(dayjs().startOf('month'))).length,
        });
      } catch { message.error('加载统计数据失败'); }
    })();
  }, []);

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {[
          { label: '报价供应商', val: stats.supplierCount, icon: <ShopOutlined />, color: '#1677ff' },
          { label: '报价产品数', val: stats.productCount, icon: <DollarOutlined />, color: '#52c41a' },
          { label: '本月更新', val: stats.monthCount, icon: <ClockCircleOutlined />, color: '#fa8c16' },
        ].map((s) => (
          <Col xs={12} sm={8} key={s.label}>
            <Card size="small" style={{ borderTop: `3px solid ${s.color}` }} data-dev="供应商报价 > 统计 | 卡片">
              <Statistic title={s.label} value={s.val} prefix={s.icon}
                styles={{ content: { color: s.color, fontWeight: 700, fontSize: 20 } }} />
            </Card>
          </Col>
        ))}
      </Row>

      <Tabs defaultActiveKey="quick" items={[
        {
          key: 'quick',
          label: '快速报价',
          children: <QuickQuotePanel suppliers={suppliers} />,
        },
        {
          key: 'list',
          label: '报价列表',
          children: <QuoteListTable suppliers={suppliers} products={products} />,
        },
      ]} />
    </div>
  );
}
