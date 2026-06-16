import { useState, useMemo } from 'react';
import { Tag, Typography, Tooltip, Button, InputNumber } from 'antd';
import { DeleteOutlined, SwapOutlined, GiftOutlined } from '@ant-design/icons';
import { getCatStyle, ROOM_ICONS, getRoomIcon, isFunctionalAttr } from '../constants';

const { Text } = Typography;

export const useQuickQuoteColumns = ({
  handleQuantityChange, handleDeleteItem,
  handleReplaceItem, handleToggleGift, handleUnitPriceChange,
  handleItemDiscountChange, discountMode, discountPercent,
  brands,
  installFeeMode,
  groupBy = 'room',
}) => {
  const [showMinPrice, setShowMinPrice] = useState(false);
  const [hideModel, setHideModel] = useState(false);


  const columns = useMemo(() => {
    const isRoomMode = groupBy === 'room';
    const headerType = isRoomMode ? 'room-header' : 'group-header';
    const TOTAL_COLS = 9;
    const hideForHeader = (record) => {
      if (record._rowType === headerType) return { colSpan: 0 };
      return {};
    };

    const categoryCol = {
      title: '', key: 'category', width: 80,
      onCell: (record) => {
        if (record._rowType === headerType) return { colSpan: TOTAL_COLS, style: { padding: '6px 16px' } };
        if (isRoomMode && record._catRowSpan != null) {
          const style = record._catEndsRoom ? { borderBottom: '1px solid #999' } : undefined;
          return { rowSpan: record._catRowSpan, style };
        }
        return {};
      },
      render: (_, r) => {
        // 分组标题行
        if (r._rowType === headerType) {
          if (isRoomMode) {
            const icon = getRoomIcon(r.roomName);
            return (
              <div style={{ textAlign: 'left' }}>
                <Text strong style={{ fontSize: 13 }}>{icon} {r.roomName}</Text>
                <Text type="secondary" style={{ marginLeft: 12, fontSize: 12 }}>总数：{r.roomQuantity}件</Text>
                <Text type="secondary" style={{ marginLeft: 12, fontSize: 12 }}>合计：</Text>
                <Text strong style={{ color: '#ff4d4f', fontSize: 13 }}>¥{Number(r.roomTotal || 0).toFixed(2)}</Text>
              </div>
            );
          } else {
            // 类别分组标题
            const cs = getCatStyle(r._groupLabel);
            const CatIcon = cs.icon;
            return (
              <div style={{ textAlign: 'left' }}>
                <CatIcon style={{ color: cs.color, fontSize: 15, marginRight: 4 }} />
                <Text strong style={{ fontSize: 13 }}>{r._groupLabel}</Text>
                <Text type="secondary" style={{ marginLeft: 12, fontSize: 12 }}>总数：{r._groupQuantity}件</Text>
                <Text type="secondary" style={{ marginLeft: 12, fontSize: 12 }}>合计：</Text>
                <Text strong style={{ color: '#ff4d4f', fontSize: 13 }}>¥{Number(r._groupTotal || 0).toFixed(2)}</Text>
              </div>
            );
          }
        }
        if (r._rowType === 'fee-label' || r._rowType === 'fee') return null;
        // 类别模式下无二级标识，直接不渲染
        if (!isRoomMode) return null;
        if (!r._catName) return null;
        const cs = getCatStyle(r._catName);
        const CatIcon = cs.icon;
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <CatIcon style={{ color: cs.color, fontSize: 15 }} />
            <Text style={{ fontSize: 13, fontWeight: 500 }}>{r._catName}</Text>
          </div>
        );
      },
    };

    const allCols = [
      categoryCol,
      {
        title: '产品名称', dataIndex: 'name', width: 190, className: 'col-left',
        onCell: hideForHeader,
        render: (v, r) => {
          if (r._rowType === headerType) return null;
          if (r._rowType === 'fee-label') {
            return <Text strong style={{ color: '#d48806', fontSize: 14 }}>其他费用</Text>;
          }
          if (r._rowType === 'fee') {
            return (
              <div style={{ textAlign: 'left' }}>
                <Text strong style={{ color: '#fa8c16', fontSize: 13 }}>
                  {r.feeName}  ¥{Number(r.feeAmount || 0).toFixed(2)}
                </Text>
              </div>
            );
          }
          // Product image thumbnail
          const productImage = (r._rowType === 'product' && !hideModel) ? (
            <div style={{
              width: 30, height: 30, borderRadius: 4, overflow: 'hidden', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: (() => { const cs = getCatStyle(r.category_name); return cs.bg; })(),
            }}>
              {r.image_path ? <img src={r.image_path} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={e => { e.target.style.display = 'none'; }} /> : (() => {
                const cs = getCatStyle(r.category_name);
                const Icon = cs.icon;
                return <Icon style={{ color: cs.color, fontSize: 13 }} />;
              })()}
            </div>
          ) : null;
          // 隐藏型号模式
          if (hideModel && r._rowType === 'product') {
            const catName = r.category_name || r._catName || '';
            let attrs = {};
            try { attrs = typeof r.variant_attrs === 'string' ? JSON.parse(r.variant_attrs) : (r.variant_attrs || {}); } catch {}
            const functionalAttrs = Object.entries(attrs).filter(([k]) => isFunctionalAttr(k));
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                {productImage}
                <div>
                  <Text style={{ fontSize: 13 }}>{catName}</Text>
                  {functionalAttrs.length > 0 && (
                    <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginTop: 2 }}>
                      {functionalAttrs.map(([k, val]) => (
                        <Tag key={k} color="geekblue" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>{val}</Tag>
                      ))}
                    </div>
                  )}
                  {r.is_gift && <Tag color="red" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>赠送</Tag>}
                </div>
              </div>
            );
          }
          // 正常模式
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
              {productImage}
              <div>
                <Text strong style={{ fontSize: 13 }}>{v}</Text>
                <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap', marginTop: 2 }}>
                  {(() => {
                    let attrs = {};
                    try { attrs = typeof r.variant_attrs === 'string' ? JSON.parse(r.variant_attrs) : (r.variant_attrs || {}); } catch {}
                    return Object.entries(attrs).map(([k, val]) => (
                      <Tag key={k} color="geekblue" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>{val}</Tag>
                    ));
                  })()}
                  {r.is_gift && <Tag color="red" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>赠送</Tag>}
                </div>
              </div>
            </div>
          );
        },
      },
      {
        title: '品牌', dataIndex: 'brand_name', width: hideModel ? 0 : 56, align: 'center',
        onCell: hideForHeader,
        render: (v, r) => {
          if (hideModel) return null;
          if (r._rowType !== 'product') return null;
          return v || brands.find(b => b.id === r.brand_id)?.name || '-';
        },
      },
      {
        title: '官方零售价', dataIndex: 'retail_price', width: 84, align: 'center',
        onCell: hideForHeader,
        render: (v, r) => {
          if (r._rowType === headerType) return null;
          if (r._rowType !== 'product') return null;
          if (r.is_gift) return <span style={{ color: '#c7c7cc' }}>-</span>;
          const isDiscounted = Number(r.unit_price || 0) < Number(r.sale_price || 0) && Number(r.sale_price || 0) > 0;
          if (isDiscounted) {
            return <Text style={{ fontSize: 13, color: '#c7c7cc', textDecoration: 'line-through' }}>¥{Number(v || 0).toFixed(2)}</Text>;
          }
          return <Text style={{ fontSize: 13 }}>¥{Number(v || 0).toFixed(2)}</Text>;
        },
      },
      {
        title: '售价', dataIndex: 'sale_price',
        width: discountMode === 'individual' ? 210 : (discountPercent !== 100 ? 148 : 100),
        align: 'center',
        onCell: hideForHeader,
        onHeaderCell: () => ({
          style: { cursor: 'pointer' },
          onClick: () => setShowMinPrice(prev => !prev),
        }),
        render: (v, r) => {
          if (r._rowType !== 'product') return null;
          if (r.is_gift) return <span style={{ color: '#c7c7cc' }}>赠送</span>;
          const sale = Number(v || 0);
          const unit = Number(r.unit_price || 0);
          const install = Number(r.install_price || 0);
          const isEmbedded = installFeeMode === 'embedded';
          const displayPrice = isEmbedded ? unit + install : unit;
          const displaySale = isEmbedded ? sale + install : sale;
          const minPrice = Number(r.min_sale_price || 0);
          const belowMin = minPrice > 0 && unit < minPrice;
          const isIndividual = discountMode === 'individual';
          const showStrikethrough = (discountPercent !== 100 || isIndividual) && displayPrice !== displaySale && displaySale > 0;

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'center' }}>
              <span style={{ width: 48, textAlign: 'right', flexShrink: 0 }}>
                {showStrikethrough ? (
                  <Text style={{ fontSize: 11, color: '#c7c7cc', textDecoration: 'line-through' }}>¥{displaySale.toFixed(2)}</Text>
                ) : null}
              </span>
              <InputNumber
                min={0}
                value={displayPrice}
                size="small"
                style={{ width: 80, borderColor: belowMin ? '#ff4d4f' : undefined }}
                precision={2}
                prefix="¥"
                controls={false}
                onChange={val => {
                  if (isEmbedded) {
                    handleUnitPriceChange(r.key, Math.max(0, (val || 0) - install));
                  } else {
                    handleUnitPriceChange(r.key, val);
                  }
                }}
              />
              {isIndividual && (
                <InputNumber
                  min={1} max={999}
                  value={r.item_discount != null ? r.item_discount : 100}
                  size="small"
                  style={{ width: 54 }}
                  controls={false}
                  suffix="%"
                  onChange={val => handleItemDiscountChange(r.key, val)}
                />
              )}
            </div>
          );
        },
      },
      {
        title: '数量', dataIndex: 'quantity', width: 56, align: 'center',
        onCell: hideForHeader,
        render: (val, record) => {
          if (record._rowType !== 'product') return null;
          return (
            <InputNumber min={1} value={val} size="small" style={{ width: 52 }}
              onChange={v => handleQuantityChange(record.key, v)} />
          );
        },
      },
      {
        title: '总价', key: 'amount', width: 84, align: 'center',
        onCell: hideForHeader,
        render: (_, r) => {
          if (r._rowType === headerType) return null;
          if (r._rowType === 'fee') {
            return <Text strong style={{ color: '#fa8c16', fontSize: 13 }}>¥{Number(r.feeAmount || 0).toFixed(2)}</Text>;
          }
          if (r._rowType === 'cat-header' || r._rowType === 'fee-label') return null;
          if (r.is_gift) return <Text style={{ color: '#ff4d4f', fontWeight: 500 }}>赠送</Text>;
          const unitPrice = (r.unit_price || 0) + (installFeeMode === 'embedded' ? (r.install_price || 0) : 0);
          const amt = unitPrice * (r.quantity || 0);
          return <Text strong style={{ color: '#ff4d4f' }}>¥{amt.toFixed(2)}</Text>;
        },
      },
      {
        title: '简介', dataIndex: 'description', width: 210, ellipsis: true,
        onCell: hideForHeader,
        render: (v, r) => {
          if (r._rowType !== 'product') return null;
          return v || '-';
        },
      },
      {
        title: '操作', key: 'action', width: 96, align: 'center',
        onCell: hideForHeader,
        render: (_, record) => {
          if (record._rowType === headerType || record._rowType === 'cat-header' || record._rowType === 'fee-label') return null;
          if (record._rowType === 'fee') {
            return (
              <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />}
                onClick={() => handleDeleteItem(record.key)} /></Tooltip>
            );
          }
          return (
            <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Tooltip title="替换"><Button type="text" size="small" icon={<SwapOutlined />}
                onClick={() => handleReplaceItem(record.key)} /></Tooltip>
              <Tooltip title={record.is_gift ? '取消赠送' : '赠送'}>
                <Button type="text" size="small"
                  icon={<GiftOutlined />}
                  style={{ color: record.is_gift ? '#ff4d4f' : undefined }}
                  onClick={() => handleToggleGift(record.key)} />
              </Tooltip>
              <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />}
                onClick={() => handleDeleteItem(record.key)} /></Tooltip>
            </div>
          );
        },
      },
    ];

    // 最低零售价列（可切换）
    if (showMinPrice) {
      allCols.splice(5, 0, {
        title: '最低零售价', key: 'min_price', width: 78, align: 'center',
        onCell: hideForHeader,
        render: (v, r) => {
          if (r._rowType !== 'product') return null;
          const min = Number(r.min_sale_price || 0);
          if (!min) return <Text style={{ fontSize: 12, color: '#c7c7cc' }}>-</Text>;
          const unit = Number(r.unit_price || 0);
          const belowMin = unit < min;
          return <Text style={{
            fontSize: 12, color: belowMin ? '#ff4d4f' : undefined,
            fontWeight: belowMin ? 500 : undefined,
          }}>¥{min.toFixed(2)}</Text>;
        },
      });
    }

    return allCols;
  }, [showMinPrice, brands, discountMode, discountPercent, handleQuantityChange, handleDeleteItem,
      handleReplaceItem, handleToggleGift, handleUnitPriceChange, handleItemDiscountChange, installFeeMode, hideModel, groupBy]);

  const columnControlUI = (
    <Button
      size="small"
      type={hideModel ? 'primary' : 'default'}
      onClick={() => setHideModel(!hideModel)}
    >
      隐藏型号
    </Button>
  );

  return { columns, columnControlUI };
};
