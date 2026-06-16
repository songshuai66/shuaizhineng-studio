import React, { useCallback } from 'react';
import { Modal, Input, Typography, message } from 'antd';
import VariantSelectionModal from './VariantSelectionModal';
import CustomerInfoModal from './CustomerInfoModal';

const { Text } = Typography;

const CanvasModals = ({
  regionModalVisible, setRegionModalVisible, handleAddRegion,
  regionForm, setRegionForm, roomOptions = [],
  variantModalVisible, setVariantModalVisible,
  variantLoading, variantOptions, pendingProduct, setPendingProduct, matchedVariant,
  selectedVariantAttrs, setSelectedVariantAttrs, variantAttrGroups,
  pendingPlaceDeviceId, setPendingPlaceDeviceId,
  pendingDropPos, setPendingDropPos,
  setSelectedProduct, setCanvasDevices, saveSnapshot,
  customerInfoVisible, setCustomerInfoVisible, prefilledCustomerId,
}) => {
  const handleVariantCancel = useCallback(() => {
    setVariantModalVisible(false);
    setPendingProduct(null);
    setSelectedVariantAttrs({});
    setPendingDropPos(null);
    setPendingPlaceDeviceId(null);
    setSelectedProduct(null);
  }, [setVariantModalVisible, setPendingProduct, setSelectedVariantAttrs, setPendingDropPos, setPendingPlaceDeviceId, setSelectedProduct]);

  const handleSelectAttr = useCallback((key, val) => {
    setSelectedVariantAttrs(prev => ({ ...prev, [key]: prev[key] === val ? undefined : val }));
  }, [setSelectedVariantAttrs]);

  const handleVariantConfirm = useCallback((matchedVariant, label) => {
    const product = {
      ...matchedVariant,
      name: pendingProduct?.name || matchedVariant.name,
      brand_name: matchedVariant.brand_name || pendingProduct?.brand_name || '',
      category_name: matchedVariant.category_name || pendingProduct?.category_name || '',
    };
    setVariantModalVisible(false);
    setPendingProduct(null);
    setSelectedVariantAttrs({});

    if (pendingPlaceDeviceId) {
      // Update already-placed device with selected variant
      setCanvasDevices(prev => prev.map(d =>
        d.id === pendingPlaceDeviceId ? {
          ...d,
          product_id: product.id,
          name: product.name,
          model: product.model,
          brand_name: product.brand_name || d.brand_name,
          category_name: product.category_name || d.category_name,
          retail_price: product.retail_price || d.retail_price,
          cost_price: product.cost_price || d.cost_price,
          image_path: product.image_path || d.image_path,
          variant_attrs: product.variant_attrs || null,
        } : d
      ));
      setPendingPlaceDeviceId(null);
      setSelectedProduct(null);
    } else if (pendingDropPos) {
      // From HTML5 drag-and-drop: place device at drop position
      saveSnapshot();
      setCanvasDevices(prev => {
        const onLeft = pendingDropPos.x < 50;
        const sideCards = prev.filter(d => onLeft ? (d.leaderX != null && d.leaderX < 20) : (d.leaderX != null && d.leaderX > 80));
        const staggerOffset = (sideCards.length % 6) * 6;
        return [...prev, {
          id: Date.now(),
          product_id: product.id,
          name: product.name,
          model: product.model,
          brand_name: product.brand_name || '',
          category_name: product.category_name || '',
          retail_price: product.retail_price || 0,
          cost_price: product.cost_price || 0,
          image_path: product.image_path || '',
          variant_attrs: product.variant_attrs || null,
          description: product.description || '',
          x: pendingDropPos.x, y: pendingDropPos.y,
          quantity: 1,
          room: pendingDropPos.room,
          leaderX: onLeft ? 5 : 95,
          leaderY: Math.min(pendingDropPos.y + staggerOffset, 94),
        }];
      });
      setPendingDropPos(null);
      message.success(`已放置「${product.name}」`);
    } else {
      // From click selection: enter click-to-place mode
      setSelectedProduct(product);
    }
  }, [pendingProduct, pendingPlaceDeviceId, pendingDropPos, setVariantModalVisible, setPendingProduct, setSelectedVariantAttrs, setCanvasDevices, setPendingPlaceDeviceId, setSelectedProduct, saveSnapshot, setPendingDropPos]);

  return (
    <>
      {/* Region Modal */}
      <Modal title="新建区域" open={regionModalVisible}
        onCancel={() => setRegionModalVisible(false)} onOk={handleAddRegion} okText="确定">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>房间名称</Text>
            {roomOptions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4, marginBottom: 6 }}>
                {roomOptions.map(r => (
                  <span key={r.value} onClick={() => setRegionForm({ ...regionForm, name: r.value })}
                    style={{
                      padding: '2px 10px', borderRadius: 12, fontSize: 11, cursor: 'pointer',
                      background: regionForm.name === r.value ? '#e8f2ff' : '#f5f5f7',
                      color: regionForm.name === r.value ? '#007AFF' : '#86868b',
                      border: regionForm.name === r.value ? '1px solid #007AFF' : '1px solid transparent',
                      transition: 'all 0.12s',
                    }}>
                    {r.label}
                  </span>
                ))}
              </div>
            )}
            <Input value={regionForm.name} onChange={e => setRegionForm({ ...regionForm, name: e.target.value })}
              placeholder="选择已有房间或输入新名称" />
          </div>
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>区域颜色</Text>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <input type="color" value={regionForm.color}
                onChange={e => setRegionForm({ ...regionForm, color: e.target.value })}
                style={{ width: 36, height: 32, border: '1px solid #d9d9d9', borderRadius: 4, cursor: 'pointer', padding: 2 }} />
              <span style={{ fontSize: 11, color: '#aeaeb2' }}>自动轮换，也可自定义</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Variant Selection Modal */}
      <VariantSelectionModal
        visible={variantModalVisible}
        onCancel={handleVariantCancel}
        variantLoading={variantLoading}
        variantOptions={variantOptions}
        pendingProduct={pendingProduct}
        matchedVariant={matchedVariant}
        selectedVariantAttrs={selectedVariantAttrs}
        onSelectAttr={handleSelectAttr}
        variantAttrGroups={variantAttrGroups}
        onConfirm={handleVariantConfirm}
      />

      {/* Customer Info Modal */}
      <CustomerInfoModal
        visible={customerInfoVisible}
        customerId={prefilledCustomerId}
        onClose={() => setCustomerInfoVisible(false)}
      />
    </>
  );
};

export default CanvasModals;
