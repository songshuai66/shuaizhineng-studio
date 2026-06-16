import React from 'react';
import { Tag, Space } from 'antd';

const STATUS_OPTIONS = [
  { key: 1, label: '打开' },
  { key: 0, label: '关闭' },
  { key: 2, label: '已删除' },
];

export default function StatusTagFilter({ filterStatus, setFilterStatus, fetchData }) {
  return (
    <Space size={4}>
      {STATUS_OPTIONS.map(s => (
        <Tag
          key={s.key}
          color={filterStatus === s.key ? 'blue' : undefined}
          style={{
            cursor: 'pointer', borderRadius: 6, padding: '1px 10px', fontSize: 12,
            border: filterStatus === s.key ? 'none' : '1px solid #e5e5ea',
            background: filterStatus === s.key ? undefined : '#fff',
            color: filterStatus === s.key ? undefined : '#86868b',
          }}
          onClick={() => {
            const next = filterStatus === s.key ? null : s.key;
            setFilterStatus(next);
            fetchData(1, { status: next });
          }}
        >
          {s.label}
        </Tag>
      ))}
    </Space>
  );
}
