import { Modal, Spin, Empty, Button } from 'antd';
import { getCatStyle } from '../constants';

const VariantSelectionModal = ({
  visible,
  onCancel,
  variantLoading,
  variantOptions,
  pendingProduct,
  matchedVariant,
  selectedVariantAttrs,
  onSelectAttr,
  variantAttrGroups,
  onConfirm,
}) => {
  return (
    <Modal
      title="选择产品属性"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={520}
    >
      <Spin spinning={variantLoading}>
        {!variantLoading && variantOptions.length === 0 ? (
          <Empty description="该产品暂无变体" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <div>
            <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
              <div style={{
                width: 120, height: 120, borderRadius: 10, overflow: 'hidden',
                flexShrink: 0, background: '#f2f2f7',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {(matchedVariant?.image_path || matchedVariant?.icon_path || pendingProduct?.image_path || pendingProduct?.icon_path) ? (
                  <img
                    src={matchedVariant?.image_path || matchedVariant?.icon_path || pendingProduct?.image_path || pendingProduct?.icon_path}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  (() => {
                    const cs = getCatStyle(matchedVariant?.category_name || pendingProduct?.category_name || '');
                    const Icon = cs.icon;
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <Icon style={{ fontSize: 36, color: cs.color }} />
                      </div>
                    );
                  })()
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#1d1d1f', marginBottom: 4 }}>
                  {pendingProduct?.name || ''}
                </div>
                <div style={{ fontSize: 13, color: '#86868b' }}>
                  {pendingProduct?.brand_name || ''}
                  {pendingProduct?.model ? ` · ${pendingProduct.model}` : ''}
                </div>
                <div style={{ marginTop: 8 }}>
                  {matchedVariant ? (
                    <span style={{ fontSize: 22, fontWeight: 700, color: '#ff3b30' }}>
                      ¥{Number(matchedVariant.retail_price || 0).toFixed(2)}
                    </span>
                  ) : (
                    <span style={{ fontSize: 22, fontWeight: 700, color: '#ff3b30' }}>
                      ¥{Number(pendingProduct?.retail_price || 0).toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {variantAttrGroups.map(group => (
              <div key={group.key} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#1d1d1f', marginBottom: 8 }}>{group.key}：</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {group.values.map(val => {
                    const isSelected = selectedVariantAttrs[group.key] === val;
                    return (
                      <div
                        key={val}
                        onClick={() => onSelectAttr(group.key, val)}
                        style={{
                          padding: '6px 16px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          fontSize: 13,
                          border: isSelected ? '2px solid #007AFF' : '1px solid #d2d2d7',
                          background: isSelected ? '#e8f4fd' : '#fff',
                          color: isSelected ? '#007AFF' : '#1d1d1f',
                          fontWeight: isSelected ? 500 : 400,
                          transition: 'all 0.15s',
                          userSelect: 'none',
                        }}
                      >
                        {val}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div style={{
              marginTop: 20, padding: '12px 0', borderTop: '1px solid #f0f0f0',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <div>
                <span style={{ fontSize: 13, color: '#86868b' }}>已选：</span>
                <span style={{ fontSize: 13, color: '#1d1d1f' }}>
                  {matchedVariant
                    ? (() => { let a = {}; try { a = typeof matchedVariant.variant_attrs === 'string' ? JSON.parse(matchedVariant.variant_attrs) : (matchedVariant.variant_attrs || {}); } catch {} return Object.values(a).join('·'); })()
                    : '请选择规格'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: '#ff3b30' }}>
                  {matchedVariant ? `¥${Number(matchedVariant.retail_price || 0).toFixed(2)}` : ''}
                </span>
                <Button
                  type="primary"
                  disabled={!matchedVariant}
                  onClick={() => {
                    if (!matchedVariant) return;
                    let attrs = {};
                    try { attrs = typeof matchedVariant.variant_attrs === 'string' ? JSON.parse(matchedVariant.variant_attrs) : (matchedVariant.variant_attrs || {}); } catch {}
                    const label = Object.entries(attrs).map(([k, val]) => `${val}`).join('·');
                    onConfirm(matchedVariant, label);
                  }}
                  style={{ borderRadius: 8 }}
                >
                  确定
                </Button>
              </div>
            </div>
          </div>
        )}
      </Spin>
    </Modal>
  );
};

export default VariantSelectionModal;
