import { useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

/**
 * 画布设备放置与交互 handlers
 * 从 CanvasDesign.jsx 提取，减少主组件约 200 行
 */
export default function useCanvasHandlers({
  // Canvas state
  canvasDevices, setCanvasDevices, regions, setRegions, annotations, setAnnotations,
  activeTool, selectedProduct, setSelectedProduct, setSelectedId,
  // Floor/room state
  floors, currentFloorId, selectedRoom,
  // Upload state
  setFloorPlanUrl, setFloorPlanNaturalSize, setLogoUrl,
  // Paper
  paperLayout,
  // Variant
  setPendingProduct, setVariantModalVisible, fetchVariants,
  setPendingDropPos, setPendingPlaceDeviceId,
  // Region modal
  setRegionModalVisible, setPendingRegion, setRegionForm,
  // Brand data
  brands,
  // Polygon draw
  polygon,
  pendingRegionPoints, pendingRegion, regionForm,
  // Save
  saveSnapshot,
  setDirty,
  handleSave,
  // Room zone DB sync
  onSaveRoomZone,
  // Interaction mode
  interactionMode, setInteractionMode,
}) {
  // ==================== Upload handlers ====================

  const handleUploadPlan = async (file) => {
    // Read natural dimensions from the file before upload
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        setFloorPlanNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
        // Clamp device positions to 0-100% when floor plan changes
        setDirty(true);
        setCanvasDevices(prev => prev.map(d => ({
          ...d,
          x: Math.max(0, Math.min(100, d.x)),
          y: Math.max(0, Math.min(100, d.y)),
        })));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);

    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await request.post('/designs/upload-plan', fd, {
        headers: { 'Content-Type': undefined },
      });
      const url = (res.data || res).data?.url || (res.data || res).url || '';
      setFloorPlanUrl(url);
      message.success('户型图上传成功');
      // 同步更新当前楼层的 floor_plan_url，防止刷新时被空值覆盖
      if (currentFloorId) {
        request.put(`/design-floors/${currentFloorId}`, { floor_plan_url: url }).catch(() => {});
      }
    } catch { message.error('上传失败'); }
    return false;
  };

  const handleUploadLogo = async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await request.post('/designs/upload-plan', fd, {
        headers: { 'Content-Type': undefined },
      });
      const url = (res.data || res).data?.url || (res.data || res).url || '';
      setLogoUrl(url);
      message.success('Logo 上传成功');
    } catch { message.error('Logo 上传失败'); }
    return false;
  };

  // ==================== Product selection ====================

  const handleSelectProduct = useCallback((product) => {
    if (selectedProduct?.id === product.id) {
      // Repeat click same product → cancel placement
      setSelectedProduct(null);
      setInteractionMode('default');
      return;
    }
    setSelectedProduct(product);
    setInteractionMode('placing');
  }, [selectedProduct, setSelectedProduct, setInteractionMode]);

  // ==================== Device placement ====================

  const handleDropDevice = useCallback((productData, xPct, yPct) => {
    // Smart collision avoidance
    const nearby = canvasDevices.some(d => {
      const dx = Math.abs(d.x - xPct);
      const dy = Math.abs(d.y - yPct);
      return dx < 8 && dy < 8;
    });
    let finalX = xPct;
    let finalY = yPct;
    if (nearby) {
      finalX = Math.min(xPct + 6, 100);
      finalY = Math.min(yPct + 6, 100);
    }

    // Auto-assign room from region
    let assignedRoom = '';
    for (const r of regions) {
      if (finalX >= r.x && finalX <= r.x + r.width && finalY >= r.y && finalY <= r.y + r.height) {
        assignedRoom = r.name;
        break;
      }
    }
    // Prefer selected room
    if (selectedRoom) {
      const floor = floors.find(f => f.id === currentFloorId);
      const room = floor?.rooms?.find(r => r.id === selectedRoom.roomId);
      if (room) assignedRoom = room.name;
    }

    const placeDevice = (product) => {
      saveSnapshot();
      setDirty(true);
      const exists = canvasDevices.find(d => d.product_id === product.id);
      if (exists) {
        setCanvasDevices(prev => prev.map(d =>
          d.product_id === product.id ? { ...d, quantity: d.quantity + 1 } : d
        ));
      } else {
        setCanvasDevices(prev => {
          const onLeft = finalX < 50;
          const sideCards = prev.filter(d => onLeft ? (d.leaderX != null && d.leaderX < 20) : (d.leaderX != null && d.leaderX > 80));
          const staggerOffset = (sideCards.length % 6) * 6;
          return [...prev, {
            id: Date.now(),
            product_id: product.id,
            name: product.name,
            model: product.model,
            brand_name: product.brand_name || brands.find(b => b.id === product.brand_id)?.name || '',
            category_name: product.category_name || '',
            retail_price: product.retail_price || 0,
            cost_price: product.cost_price || 0,
            image_path: product.image_path || '',
            variant_attrs: product.variant_attrs || null,
            description: product.description || '',
            x: finalX, y: finalY,
            quantity: 1,
            room: assignedRoom,
            floor_id: currentFloorId,
            leaderX: onLeft ? 5 : 95,
            leaderY: Math.min(finalY + staggerOffset, 94),
          }];
        });
      }
      message.success(`已放置「${product.name}」`);
    };

    if (productData.variant_count > 0 || productData.parent_id) {
      const groupId = productData.parent_id || productData.id;
      setPendingProduct(productData);
      setVariantModalVisible(true);
      fetchVariants(groupId);
      setPendingDropPos({ x: finalX, y: finalY, room: assignedRoom });
      return;
    }

    placeDevice(productData);
  }, [canvasDevices, regions, selectedRoom, currentFloorId, floors, saveSnapshot, brands, fetchVariants, setPendingProduct, setVariantModalVisible, setPendingDropPos]);

  // Common placement logic: used by both click-to-place and drag-to-place
  const placeSelectedProduct = useCallback((x, y) => {
    if (!selectedProduct) return false;
    saveSnapshot();
    setDirty(true);

    let assignedRoom = '';
    for (const r of regions) {
      if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
        assignedRoom = r.name;
        break;
      }
    }

    const deviceId = Date.now();
    setCanvasDevices(prev => {
      const exists = prev.find(d => d.product_id === selectedProduct.id);
      if (exists) {
        return prev.map(d =>
          d.product_id === selectedProduct.id ? { ...d, quantity: d.quantity + 1 } : d
        );
      }
      // Card auto-placement: nearest side (left/right), stagger to avoid overlap
      const onLeft = x < 50;
      const sideCards = prev.filter(d => onLeft ? (d.leaderX != null && d.leaderX < 20) : (d.leaderX != null && d.leaderX > 80));
      const staggerOffset = (sideCards.length % 6) * 6;
      return [...prev, {
        id: deviceId,
        product_id: selectedProduct.id,
        name: selectedProduct.name,
        model: selectedProduct.model,
        brand_name: selectedProduct.brand_name || brands.find(b => b.id === selectedProduct.brand_id)?.name || '',
        category_name: selectedProduct.category_name || '',
        retail_price: selectedProduct.retail_price || 0,
        cost_price: selectedProduct.cost_price || 0,
        image_path: selectedProduct.image_path || '',
        variant_attrs: selectedProduct.variant_attrs || null,
        description: selectedProduct.description || '',
        x, y, quantity: 1, room: assignedRoom, floor_id: currentFloorId,
        leaderX: onLeft ? 5 : 95,
        leaderY: Math.min(y + staggerOffset, 94),
      }];
    });
    message.success('设备已放置');

    // If product has variants, show modal after placement (device already on canvas)
    if (selectedProduct.variant_count > 0 || selectedProduct.parent_id) {
      const groupId = selectedProduct.parent_id || selectedProduct.id;
      setPendingProduct(selectedProduct);
      setPendingPlaceDeviceId(deviceId);
      setVariantModalVisible(true);
      fetchVariants(groupId);
      // Keep selectedProduct set while modal is open
      return true;
    }

    setSelectedProduct(null);
    setInteractionMode('default');
    return true;
  }, [selectedProduct, regions, canvasDevices, brands, saveSnapshot, setDirty, fetchVariants, setPendingProduct, setPendingPlaceDeviceId, setVariantModalVisible, setSelectedProduct, setInteractionMode]);

  // ==================== Stage interaction ====================

  const handleStageClick = (e, stageRef, percentPos) => {
    let { x, y } = percentPos;
    // Shift key snap to 5% grid
    if (e.evt?.shiftKey) {
      x = Math.round(x / 5) * 5;
      y = Math.round(y / 5) * 5;
    }
    if (placeSelectedProduct(x, y)) return;

    // 画房间区域已由 CanvasWorkspace handleStageClickWrapped 统一处理（含双击/右键）

    if (activeTool === 'annotate') {
      saveSnapshot();
      setDirty(true);
      const stage = stageRef.current;
      if (!stage) return;
      const pointerPos = stage.getPointerPosition();
      if (!pointerPos) return;
      // Store paper-relative pixels (offset resolves to 0 when no paper)
      setAnnotations(prev => [...prev, {
        id: Date.now(),
        text: '双击编辑文字',
        x: pointerPos.x - paperLayout.x,
        y: pointerPos.y - paperLayout.y,
        color: '#1d1d1f',
      }]);
    }

    if (activeTool === 'delete') {
      // Deletion handled by onSelect
    }
  };

  // ==================== Drag handlers ====================

  const handleDeviceDragEnd = (deviceId, newX, newY) => {
    saveSnapshot();
    setDirty(true);
    setCanvasDevices(prev => prev.map(d =>
      d.id === deviceId ? { ...d, x: newX, y: newY } : d
    ));
  };

  const handleCardDragEnd = useCallback((deviceId, newLeaderX, newLeaderY) => {
    saveSnapshot();
    setDirty(true);
    setCanvasDevices(prev => prev.map(d =>
      d.id === deviceId ? { ...d, leaderX: newLeaderX, leaderY: newLeaderY } : d
    ));
  }, [saveSnapshot, setDirty]);

  const handleCanvasMouseUp = useCallback((percentPos) => {
    placeSelectedProduct(percentPos.x, percentPos.y);
  }, [placeSelectedProduct]);

  // ==================== Selection / deletion ====================

  const handleSelect = (id, type) => {
    if (activeTool === 'delete') {
      saveSnapshot();
      setDirty(true);
      if (type === 'device') setCanvasDevices(prev => prev.filter(d => d.id !== id));
      if (type === 'region') setRegions(prev => prev.filter(r => r.id !== id));
      if (type === 'annotation') setAnnotations(prev => prev.filter(a => a.id !== id));
      return;
    }
    setSelectedId(id);
  };

  // ==================== Region creation ====================

  const handleAddRegion = async () => {
    if (!regionForm.name.trim()) { message.warning('请输入区域名称'); return null; }
    saveSnapshot();
    setDirty(true);
    const pts = pendingRegionPoints || [];
    const newId = Date.now();
    let savedZone = null;
    if (pts.length >= 3) {
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      setRegions(prev => [...prev, {
        id: newId,
        name: regionForm.name,
        color: regionForm.color,
        x: minX, y: minY,
        width: Math.max(maxX - minX, 10),
        height: Math.max(maxY - minY, 10),
        points: pts,
      }]);
      // 同步保存到shujuku design_room_zones 表，返回新区域数据
      if (onSaveRoomZone) {
        try {
          savedZone = await onSaveRoomZone({
            floor_id: currentFloorId,
            room_name: regionForm.name,
            points: pts,
            color: regionForm.color,
            opacity: 0.15,
          });
        } catch { /* ignore */ }
      }
    } else if (pendingRegion) {
      // Fallback: single-point region (backward compat)
      setRegions(prev => [...prev, {
        id: newId,
        name: regionForm.name,
        color: regionForm.color,
        x: pendingRegion.x,
        y: pendingRegion.y,
        width: pendingRegion.width,
        height: pendingRegion.height,
      }]);
    }
    setRegionModalVisible(false);
    message.success('区域已添加');
    return savedZone;
  };

  // Should be called with current regionForm + pendingRegion values
  // (these are state vars in the parent, passed as closure-captured refs)

  // ==================== Device removal ====================

  const handleRemoveDevice = (deviceId) => {
    saveSnapshot();
    setDirty(true);
    setCanvasDevices(prev => prev.filter(d => d.id !== deviceId));
  };

  return {
    handleUploadPlan,
    handleUploadLogo,
    handleSelectProduct,
    handleDropDevice,
    placeSelectedProduct,
    handleStageClick,
    handleDeviceDragEnd,
    handleCardDragEnd,
    handleCanvasMouseUp,
    handleSelect,
    handleAddRegion,
    handleRemoveDevice,
    interactionMode,
  };
}
