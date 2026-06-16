import { Card, Button, Tag, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

const { Text } = Typography;

const CONFIG = {
  inspection: {
    title: '巡检记录',
    devPrefix: 'inspection',
    statusField: 'result',
    statusMap: { '合格': 'green', '不合格': 'red' },
    descField: 'issues',
    personField: 'inspector_name',
    dateField: 'inspection_date',
    addLabel: '添加巡检',
  },
  acceptance: {
    title: '验收记录',
    devPrefix: 'acceptance',
    statusField: 'status',
    statusMap: { '通过': 'green', '不通过': 'orange' },
    descField: 'opinion',
    personField: 'acceptor_name',
    dateField: 'acceptance_date',
    addLabel: '添加验收',
  },
};

export default function ChecklistPanel({ type, records, onAdd }) {
  const cfg = CONFIG[type];
  return (
    <div data-dev={`施工进度 > 节点 > ${cfg.title} | schedule:${cfg.devPrefix}-list`}>
      <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Text strong style={{ fontSize: 14 }}>{cfg.title} ({records.length})</Text>
        <Button size="small" type="primary" ghost icon={<PlusOutlined />} onClick={onAdd}>{cfg.addLabel}</Button>
      </div>
      <Card size="small" styles={{ body: { padding: records.length > 0 ? '6px 12px' : '20px 12px', minHeight: 160 } }}>
        {records.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#bbb', fontSize: 12 }}>暂无{cfg.title}</div>
        ) : (
          records.map((rec, idx) => (
            <div key={rec.id} style={{ padding: '6px 0', borderBottom: idx < records.length - 1 ? '1px solid #f0f0f0' : 'none', fontSize: 12 }}>
              <div>
                <Tag color={cfg.statusMap[rec[cfg.statusField]] || 'default'} style={{ fontSize: 10, lineHeight: '16px' }}>{rec[cfg.statusField]}</Tag>
                {rec[cfg.personField] && <span>{rec[cfg.personField]}</span>}
              </div>
              {rec[cfg.descField] && <div style={{ color: '#888', marginTop: 2, fontSize: 11, lineHeight: 1.3 }}>{rec[cfg.descField]}</div>}
              {rec.photos && rec.photos.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 3 }}>
                  {rec.photos.slice(0, 3).map((p, i) => <img key={i} src={p} alt="" style={{ width: 36, height: 36, borderRadius: 3, objectFit: 'cover' }} />)}
                  {rec.photos.length > 3 && <span style={{ fontSize: 10, color: '#999', lineHeight: '36px' }}>+{rec.photos.length - 3}</span>}
                </div>
              )}
              <div style={{ color: '#bbb', fontSize: 10, marginTop: 2 }}>{rec[cfg.dateField] || '-'}</div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
