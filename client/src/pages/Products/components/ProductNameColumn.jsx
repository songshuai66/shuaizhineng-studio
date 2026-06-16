import { Tag } from 'antd';
import { getCatStyle } from '../config/productConstants';

export function renderProductAvatar(record, size) {
  const cs = getCatStyle(record.category_name);
  const Icon = cs.icon;
  const imgSrc = record.image_path || record.child_image_path || record.icon_path;
  const avatarConfig = { 52: { br: 8, fs: 24 }, 28: { br: 4, fs: 14 }, 32: { br: 6, fs: 16 } };
  const { br, fs } = avatarConfig[size] || { br: 4, fs: Math.round(size * 0.46) };
  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt=""
        style={{ width: size, height: size, borderRadius: br, objectFit: 'cover', flexShrink: 0 }}
      />
    );
  }
  return (
    <div
      style={{
        width: size, height: size, borderRadius: br,
        background: cs.bg, flexShrink: 0, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        color: cs.color, fontSize: fs,
      }}
    >
      <Icon />
    </div>
  );
}

export default function renderProductName(v, r, renderVariantAttrs, parentNameMap) {
  const isGroup = r._rowType === 'group';
  const isSku = r._rowType === 'sku';

  if (isGroup) {
    return (
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {renderProductAvatar(r, 52)}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</div>
          <div style={{ fontSize: 12, color: '#86868b', marginTop: 2 }}>
            {[r.model, r.brand_name, r.category_name].filter(Boolean).join(' | ')}
            {r.variant_count > 0 && <Tag color="blue" style={{ fontSize: 10, marginLeft: 6 }}>{r.variant_count} 规格</Tag>}
          </div>
        </div>
      </div>
    );
  }

  if (isSku) {
    const displayName = parentNameMap?.[r.parent_id] || v;
    const attrs = renderVariantAttrs(r);
    return (
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingLeft: 36 }}>
        {renderProductAvatar(r, 28)}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 400, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#1d1d1f' }}>{displayName}</div>
          {attrs && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
              {attrs}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      {renderProductAvatar(r, 32)}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 400, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#1d1d1f' }}>{v}</div>
        <div style={{ fontSize: 12, color: '#86868b', marginTop: 1 }}>{r.model || ''}</div>
      </div>
    </div>
  );
}
