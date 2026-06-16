import React from 'react';
import { Card, Button, Tag, Checkbox, Popconfirm, Upload } from 'antd';
import { DeleteOutlined, CheckCircleOutlined, SwapOutlined } from '@ant-design/icons';
import { getCatStyle } from '../config/productConstants';
import { parseVariantAttrs } from '../utils/variantAttrs';

function getCategoryColor(catName) {
  const CATEGORY_COLORS = {
    '智能灯泡': '#14b8a6', '智能灯带': '#8b5cf6', '智能吸顶灯': '#f59e0b',
    '智能开关': '#ec4899', '智能门锁': '#3b82f6', '智能摄像头': '#06b6d4',
    '传感器': '#10b981', '智能门铃': '#f97316', '智能窗帘电机': '#6366f1',
    '智能百叶窗': '#84cc16', '空气净化器': '#14b8a6', '温湿度传感器': '#e11d48',
    '空调伴侣': '#06b6d4', '新风系统': '#22c55e', '智能音箱': '#7c3aed',
    '智能电视': '#2563eb', '智能投影': '#d946ef', '路由器': '#0891b2',
    '网关': '#ea580c', 'Mesh组网': '#0d9488',
  };
  return CATEGORY_COLORS[catName] || '#6b7280';
}

export default function ProductImageCard({
  product,
  selected,
  onToggleSelect,
  onPreviewImage,
  onDeleteImage,
  onConfirmImage,
  onReplaceImage,
  pendingMatches,
  onConfirmMatch,
  parentNameMap,
}) {
  const p = product;
  const cs = getCatStyle(p.category_name);
  const Icon = cs.icon;
  const attrs = parseVariantAttrs(p);
  const specEntries = Object.entries(attrs).filter(([, v]) => v);

  const displayName = parentNameMap?.[p.id] || p.name;
  const pendingMatch = pendingMatches?.[0];
  const displayImage = pendingMatch?.url || p.image_path;
  const isPending = !!pendingMatch;

  return (
    <Card
      key={p.id}
      size="small"
      hoverable
      style={{
        borderRadius: 12,
        overflow: 'hidden',
        border: isPending ? '2px solid #faad14' : '1px solid #f0f0f0',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
      styles={{ body: { padding: 0, flex: 1, display: 'flex', flexDirection: 'column' } }}
      cover={
        <div
          style={{
            height: 140,
            background: displayImage ? '#f8f9fa' : cs.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            cursor: displayImage ? 'pointer' : 'default',
          }}
          onClick={() => {
            if (displayImage) onPreviewImage(displayImage);
          }}
        >
          <Checkbox
            checked={selected}
            onChange={(e) => { e.stopPropagation(); onToggleSelect(p.id); }}
            onClick={(e) => e.stopPropagation()}
            data-dev={`产品图片 > 卡片 > 选择 | sel_${p.id}`}
            style={{ position: 'absolute', top: 6, left: 6, zIndex: 2 }}
          />
          {displayImage ? (
            <>
              <img
                src={displayImage}
                alt={p.name}
                data-dev={`产品图片 > 卡片 > 产品图片 | img_${p.id}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {(isPending || p.image_source === 'generated') && (
                <Tag
                  color="orange"
                  data-dev={`产品图片 > 卡片 > 图片层级 | tier_${p.id}`}
                  style={{
                    position: 'absolute', top: 6, right: 6,
                    margin: 0, fontSize: 10, lineHeight: '18px',
                    borderRadius: 4, border: 'none',
                  }}
                >
                  {isPending ? '待确认' : '系统生成'}
                </Tag>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center' }} data-dev={`产品图片 > 卡片 > 暂无图片 | noimg_${p.id}`}>
              <Icon style={{ fontSize: 36, color: cs.color }} />
              <div style={{ fontSize: 12, marginTop: 4, color: '#86868b' }}>暂无图片</div>
            </div>
          )}
        </div>
      }
    >
      <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div>
          <div style={{
            fontSize: 12, fontWeight: 500, lineHeight: '18px',
            overflow: 'hidden', textOverflow: 'ellipsis',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            marginBottom: 4,
          }}>
            {displayName}
          </div>
          {specEntries.length > 0 && (
            <div style={{ marginBottom: 4, display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              {specEntries.slice(0, 4).map(([k, v]) => (
                <Tag key={k} color="geekblue" style={{ fontSize: 10, margin: 0, padding: '0 4px', lineHeight: '16px' }}>{v}</Tag>
              ))}
            </div>
          )}
        </div>
        <div style={{ marginTop: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: 2, flex: 1 }}>
              {(() => {
                const catNames = (p.category_names || p.category_name || '').split(',').filter(Boolean);
                if (catNames.length === 0) return <Tag color="#6b7280" style={{ fontSize: 10, lineHeight: '16px', margin: 0 }}>未分类</Tag>;
                const shown = catNames.slice(0, 3);
                const overflow = catNames.length - 3;
                return (
                  <>
                    {shown.map((n, i) => (
                      <Tag key={i} color={getCategoryColor(n.trim())} style={{ fontSize: 10, lineHeight: '16px', margin: 0 }}>{n.trim()}</Tag>
                    ))}
                    {overflow > 0 && <Tag color="default" style={{ fontSize: 10, lineHeight: '16px', margin: 0 }}>+{overflow}</Tag>}
                  </>
                );
              })()}
            </span>
            {displayImage && !isPending && (
              <Popconfirm title="清除图片？" onConfirm={() => onDeleteImage(p.id)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />} style={{ padding: 0 }} data-dev={`产品图片 > 卡片 > 删除图片 | del_${p.id}`} />
              </Popconfirm>
            )}
          </div>
          {isPending ? (
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {pendingMatches.map((m, i) => (
                <Button key={i} size="small" type="primary" block
                  icon={<CheckCircleOutlined />}
                  onClick={(e) => { e.stopPropagation(); onConfirmMatch(m.url, p.id); }}
                  data-dev={`产品图片 > 卡片 > 确认匹配 | confirm_match_${p.id}`}
                  style={{ fontSize: 11, borderRadius: 6 }}>
                  确认
                </Button>
              ))}
            </div>
          ) : p.image_path ? (
            <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
              {p.image_source === 'generated' && (
                <Button size="small" type="primary" block
                  icon={<CheckCircleOutlined />}
                  onClick={(e) => { e.stopPropagation(); onConfirmImage(p.id); }}
                  data-dev={`产品图片 > 卡片 > 确认图片 | confirm_${p.id}`}
                  style={{ fontSize: 11, borderRadius: 6 }}
                >
                  确认
                </Button>
              )}
              <Upload accept=".jpg,.jpeg,.png,.gif,.webp,.bmp"
                maxCount={1} showUploadList={false}
                beforeUpload={(file) => { onReplaceImage(p.id, file); return false; }}
              >
                <Button size="small" block
                  icon={<SwapOutlined />}
                  data-dev={`产品图片 > 卡片 > 更换图片 | replace_${p.id}`}
                  style={{ fontSize: 11, borderRadius: 6 }}
                >
                  更换
                </Button>
              </Upload>
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
