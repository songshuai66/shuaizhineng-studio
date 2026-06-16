import React, { useRef } from 'react';
import { Input, Select, Empty, Spin, Tag, Typography } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { getCatStyle } from '../constants';

const { Text } = Typography;

const CAT_EMOJI = {
  '智能灯泡': '💡', '智能灯带': '💡', '智能吸顶灯': '💡',
  '智能开关': '🔘', '智能门锁': '🔐', '智能摄像头': '📷',
  '传感器': '📡', '智能门铃': '🔔', '智能窗帘电机': '🪟',
  '智能百叶窗': '🪟', '空气净化器': '🏠', '温湿度传感器': '🌡️',
  '空调伴侣': '❄️', '新风系统': '🌬️', '智能音箱': '🔊',
  '智能电视': '📺', '智能投影': '📽️', '路由器': '📶',
  '网关': '🌐', 'Mesh组网': '📶',
};

const getCatEmoji = (catName) => CAT_EMOJI[catName] || '📦';

const setDragImage = (e, product) => {
  // 关键：用透明canvas抑制浏览器默认拖影（否则浏览器会用拖拽源元素的截图覆盖一切）
  const blank = document.createElement('canvas');
  blank.width = 1; blank.height = 1;
  e.dataTransfer.setDragImage(blank, 0, 0);

  const cs = getCatStyle(product.category_name);
  const emoji = getCatEmoji(product.category_name);
  const size = 64;
  const ghost = document.createElement('div');
  ghost.className = 'drag-ghost';
  ghost.style.cssText = [
    `position:fixed;z-index:2147483647;pointer-events:none;`,
    `width:${size}px;height:${size}px;border-radius:12px;`,
    `background:#fff;border:2px solid ${cs.color};`,
    `display:flex;align-items:center;justify-content:center;`,
    `box-shadow:0 6px 24px rgba(0,0,0,0.25);overflow:hidden;`,
    `transform:translate(-50%,-50%);`,
    `top:${e.clientY}px;left:${e.clientX}px;`,
    `will-change:top,left;`,
  ].join('');
  if (product.image_path) {
    const img = document.createElement('img');
    img.src = product.image_path;
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
    img.onerror = () => { ghost.innerHTML = ''; ghost.textContent = emoji; ghost.style.fontSize = `${size * 0.44}px`; };
    ghost.appendChild(img);
  } else {
    ghost.textContent = emoji;
    ghost.style.fontSize = `${size * 0.44}px`;
  }
  document.body.appendChild(ghost);

  // HTML5拖拽期间浏览器不触发mousemove，但dragover正常冒泡到document
  const onDragOver = (ev) => {
    ghost.style.top = `${ev.clientY}px`;
    ghost.style.left = `${ev.clientX}px`;
  };
  const cleanup = () => {
    if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
    document.removeEventListener('dragover', onDragOver);
    document.removeEventListener('dragend', cleanup);
  };
  document.addEventListener('dragover', onDragOver);
  document.addEventListener('dragend', cleanup);
};

export default function ProductSelectorPanel({
  searchKeyword, setSearchKeyword,
  filterCat, setFilterCat,
  filterBrand, setFilterBrand,
  filteredProducts,
  leafCategories, brands,
  onSelectProduct,
  onItemMouseDown,
  onShowDetail,
  selectedProductId = null,
  quoteItems = null,
  loading = false,
}) {
  const isDraggingRef = React.useRef(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }} data-dev="共享组件 > 产品选择面板 | product_selector_panel">
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0' }}>
        <Input
          placeholder="搜索产品/型号"
          prefix={<SearchOutlined style={{ color: '#999' }} />}
          value={searchKeyword}
          onChange={e => setSearchKeyword(e.target.value)}
          allowClear
          size="small"
        />
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <Select
            placeholder="分类"
            value={filterCat}
            onChange={setFilterCat}
            allowClear
            size="small"
            style={{ flex: 1 }}
            options={leafCategories.map(c => ({ label: c.name, value: c.id }))}
          />
          <Select
            placeholder="品牌"
            value={filterBrand}
            onChange={setFilterBrand}
            allowClear
            size="small"
            style={{ flex: 1 }}
            options={brands.map(b => ({ label: b.name, value: b.id }))}
          />
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
        {filteredProducts.map(product => {
          const isSelected = selectedProductId === product.id;
          const inQuote = quoteItems?.find(item => item.id === product.id);
          return (
            <div key={product.id}
              draggable
              onDragStart={(e) => {
                isDraggingRef.current = true;
                e.dataTransfer.setData('application/json', JSON.stringify(product));
                e.dataTransfer.effectAllowed = 'copy';
                setDragImage(e, product);
              }}
              onDragEnd={() => {
                setTimeout(() => { isDraggingRef.current = false; }, 100);
              }}
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                if (onItemMouseDown) onItemMouseDown(product);
              }}
              style={{
              border: isSelected ? '2px solid #007AFF' : inQuote ? '1px solid #b7eb8f' : '1px solid #f0f0f0',
              borderRadius: 8, padding: 8, marginBottom: 6, cursor: 'grab',
              background: isSelected ? '#e6f7ff' : inQuote ? '#f6ffed' : '#fff',
              transition: 'all 0.2s',
            }} data-dev="产品选择 > 产品卡片 | product_card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 6, overflow: 'hidden',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, cursor: 'pointer',
                  background: (() => { const cs = getCatStyle(product.category_name); return cs.bg; })(),
                }} onClick={(e) => { e.stopPropagation(); (onShowDetail || onSelectProduct)(product); }}>
                  {product.image_path ? (
                    <img src={product.image_path} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { e.target.style.display = 'none'; }} />
                  ) : (() => {
                    const cs = getCatStyle(product.category_name);
                    const Icon = cs.icon;
                    return <Icon style={{ color: cs.color, fontSize: 18 }} />;
                  })()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }} onClick={() => {
                  if (isDraggingRef.current) return;
                  onSelectProduct(product);
                }}>
                  <Text style={{ fontSize: 12 }} ellipsis>{product.name}</Text>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'wrap' }}>
                    {(() => {
                      let attrs = {};
                      try { attrs = typeof product.variant_attrs === 'string' ? JSON.parse(product.variant_attrs) : (product.variant_attrs || {}); } catch {}
                      return Object.entries(attrs).map(([k, val]) => (
                        <Tag key={k} color="geekblue" style={{ fontSize: 10, margin: 0, lineHeight: '16px' }}>{val}</Tag>
                      ));
                    })()}
                    {(product.variant_count > 0 || product.parent_id) && (
                      <Tag color="purple" style={{ fontSize: 10, margin: 0 }}>
                        {product.variant_count > 0 ? `${product.variant_count}规格` : '变体'}
                      </Tag>
                    )}
                  </div>
                  <div style={{ marginTop: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong style={{ fontSize: 13, color: '#ff4d4f' }}>
                      ¥{Number(
                        (product.variant_count > 0 && product.min_variant_price != null)
                          ? product.min_variant_price
                          : (product.sale_price || product.retail_price || 0)
                      ).toFixed(0)}
                      {product.variant_count > 0 && product.min_variant_price != null && (
                        <Text type="secondary" style={{ fontSize: 11 }}> 起</Text>
                      )}
                    </Text>
                    {inQuote && (
                      <Tag color="success" style={{ fontSize: 10, margin: 0 }}>已添加 ×{inQuote.quantity}</Tag>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {loading && filteredProducts.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40 }}><Spin /></div>
        )}
        {!loading && filteredProducts.length === 0 && (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="无匹配产品" />
        )}
      </div>
    </div>
  );
}
