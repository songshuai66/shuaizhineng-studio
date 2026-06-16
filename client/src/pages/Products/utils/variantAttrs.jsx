import { Tag } from 'antd';

export function parseVariantAttrs(record) {
  try {
    return typeof record.variant_attrs === 'string'
      ? JSON.parse(record.variant_attrs)
      : (record.variant_attrs || {});
  } catch {
    return {};
  }
}

export function renderVariantAttrs(r) {
  const attrs = parseVariantAttrs(r);
  const entries = Object.entries(attrs);
  if (entries.length === 0) return null;
  return entries.map(([k, val]) => (
    <Tag key={k} color="geekblue" style={{ fontSize: 10, marginRight: 2, padding: '0 4px', lineHeight: '16px' }}>{val}</Tag>
  ));
}
