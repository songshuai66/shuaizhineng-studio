import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Tag, Modal, message } from 'antd';
import request from '../../utils/request';

import { useSolutionDesignData } from './hooks/useSolutionDesignData';
import { useVariantSelector } from './hooks/useVariantSelector';
import useDesignSave from './hooks/useDesignSave';
import useFloorManagement from './hooks/useFloorManagement';
import useCanvasHandlers from './hooks/useCanvasHandlers';
import useDesignInit from './hooks/useDesignInit';
import useCanvasComputations from './hooks/useCanvasComputations';
import useCanvasDraft from './hooks/useCanvasDraft';
import useCanvasState from './hooks/useCanvasState';
import useRoomZone from './hooks/useRoomZone';
import useModelMapping from './hooks/useModelMapping';
import useLightRenderer from './hooks/useLightRenderer';
import useNetworkHeatmap from './hooks/useNetworkHeatmap';
import useDimensionScale from './hooks/useDimensionScale';
import usePolygonDraw from './hooks/usePolygonDraw';
import useZoneSync from './hooks/useZoneSync';
import CanvasBottomDrawer from './components/CanvasBottomDrawer';
import CanvasRightPanel from './components/CanvasRightPanel';
import CanvasToolbar from './components/CanvasToolbar';
import CanvasTopBar from './components/CanvasTopBar';
import DesignInfoModal from './components/DesignInfoModal';
import CanvasModals from './components/CanvasModals';
import CanvasWorkspace from './components/CanvasWorkspace';
import FloorPlanPreview from './components/FloorPlanPreview';
import FloorTabBar from './components/FloorTabBar';
import { REGION_COLORS } from './constants';

export default function CanvasDesign() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledCustomerId = searchParams.get('customer_id');

  const [dirty, setDirty] = useState(false);

  // 清除跳过保存标记
  useEffect(() => {
    sessionStorage.removeItem('draft_skip_save');
  }, []);

  // 记住当前编辑的方案 ID（供 SPA 切回使用）
  useEffect(() => {
    if (id) sessionStorage.setItem('last_canvas_design', id);
  }, [id]);

  // 智能入口：SPA 切回 / 新标签页 / 客户页跳转
  useEffect(() => {
    if (id) return;
    if (prefilledCustomerId) {
      sessionStorage.removeItem('last_canvas_design');
      return;
    }
    const lastId = sessionStorage.getItem('last_canvas_design');
    if (lastId) {
      navigate(`/designs/canvas/${lastId}`, { replace: true });
      return;
    }
    // 新标签页 → 清空所有 canvas 草稿
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        const prefix = `draft_canvas_design_${user.id}_`;
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith(prefix)) localStorage.removeItem(k);
        }
      }
    } catch { /* ignore */ }
  }, []);

  // —— All local state ——
  const {
    activeTool, setActiveTool,
    selectedProduct, setSelectedProduct,
    ghostPos, setGhostPos,
    floorPlanUrl, setFloorPlanUrl,
    canvasDevices, setCanvasDevices,
    regions, setRegions,
    annotations, setAnnotations,
    setLogoUrl,
    selectedId, setSelectedId,
    designTitle, setDesignTitle,
    customerInfoVisible, setCustomerInfoVisible,
    prefilledCustomerName, setPrefilledCustomerName,
    floorPlanNaturalSize, setFloorPlanNaturalSize,
    uploadDragOver, setUploadDragOver,
    paperSize, setPaperSize,
    stageRef, canvasControlRef,
    zoomScale, setZoomScale,
    maskOpacity, setMaskOpacity,
    iconSize, setIconSize,
    hideModel, setHideModel,
    currentView, setCurrentView,
    floorPlanPreviewVisible, setFloorPlanPreviewVisible,
    previewImage, setPreviewImage,
    variantModalVisible, setVariantModalVisible,
    pendingProduct, setPendingProduct,
    pendingPlaceDeviceId, setPendingPlaceDeviceId,
    regionModalVisible, setRegionModalVisible,
    pendingRegion, setPendingRegion,
    regionForm, setRegionForm,
    views, setViews,
    currentFloorId, setCurrentFloorId,
    interactionMode, setInteractionMode,
    pendingDropPos, setPendingDropPos,
  } = useCanvasState();

  // —— Layer state ——
  const [activeLayer, setActiveLayer] = useState('device');
  const [layerVisibility, setLayerVisibility] = useState({
    device: true, light: false, wire: false, network: false, dimension: false,
  });
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const [designInfoVisible, setDesignInfoVisible] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [lightElements, setLightElements] = useState([]);
  const [wires, setWires] = useState([]);
  const [networkElements, setNetworkElements] = useState([]);
  const [dimensions, setDimensions] = useState([]);
  const [pendingRegionPoints, setPendingRegionPoints] = useState([]);

  // —— Data hooks ——
  const {
    brands, loading,
    searchKeyword, setSearchKeyword,
    filterCat, setFilterCat,
    filterBrand, setFilterBrand,
    leafCategories, filteredProducts,
  } = useSolutionDesignData();

  const {
    variantOptions, variantLoading,
    selectedVariantAttrs, setSelectedVariantAttrs,
    variantAttrGroups, matchedVariant,
    fetchVariants,
  } = useVariantSelector();

  // —— Initialization hook ——
  const { designIdRef, getDesignId, customerTitleRef } = useDesignInit({
    id, prefilledCustomerId,
    designTitle, setDesignTitle,
    setPrefilledCustomerName,
    setFloorPlanUrl, setHideModel, setPaperSize,
    setCanvasDevices, setRegions, setAnnotations,
    setViews,
    selectedProduct, setSelectedProduct, setGhostPos,
  });

  // —— Layer hooks (must precede useFloorManagement — it needs roomZone) ——
  const roomZone = useRoomZone(id);
  const modelMapping = useModelMapping();
  const lightRenderer = useLightRenderer();
  useNetworkHeatmap();
  const dimScale = useDimensionScale(id);

  const {
    floors, setFloors,
    selectedRoom,
    floorCache, setFloorCache,
    handleSelectFloor,
    handleAddFloor, handleDeleteFloor, handleRenameFloor,
    handleAddRoom, handleDeleteRoom, handleRenameRoom,
  } = useFloorManagement({
    designId: id,
    currentFloorId, setCurrentFloorId,
    canvasDevices, setCanvasDevices,
    regions, setRegions,
    annotations, setAnnotations,
    floorPlanUrl, setFloorPlanUrl,
    setSelectedId,
    setDirty,
    roomZones: roomZone.zones,
    onUpdateZone: roomZone.updateZone,
    onDeleteZone: roomZone.deleteZone,
  });


  // —— Zone/room sync handler ——
  const { handleZoneUpdate, handleZoneDelete } = useZoneSync({
    regions, setRegions, setDirty, selectedZoneId, setSelectedZoneId,
    floors, currentFloorId,
    roomZones: roomZone.zones,
    updateZone: roomZone.updateZone,
    deleteZone: roomZone.deleteZone,
    handleRenameRoom, handleDeleteRoom, handleAddRoom,
  });

  // —— Save / auto-save / undo / redo ——
  const {
    canUndo, canRedo,
    handleUndo, handleRedo,
    handleSave,
    saveSnapshot,
    saving,
  } = useDesignSave({
    designIdRef, getDesignId, searchParams, floors,
    canvasDevices, setCanvasDevices,
    regions, setRegions,
    annotations, setAnnotations,
    paperSize, floorPlanUrl, designTitle,
    currentView, hideModel,
    customerTitleRef,
    dirty, setDirty,
  });

  // —— Draft sync (sessionStorage) ——
  useCanvasDraft({
    id, dirty,
    canvasDevices, setCanvasDevices,
    regions, setRegions,
    annotations, setAnnotations,
    floors, setFloors,
    currentFloorId, setCurrentFloorId,
    floorCache, setFloorCache,
    floorPlanUrl, setFloorPlanUrl,
    floorPlanNaturalSize, setFloorPlanNaturalSize,
    designTitle, setDesignTitle,
    paperSize, setPaperSize,
    maskOpacity, setMaskOpacity,
    iconSize, setIconSize,
    hideModel, setHideModel,
    currentView, setCurrentView,
  });

  // —— Polygon draw hook ——
  const getNextRegionColor = () => {
    const usedColors = new Set(currentFloorZones.map(z => z.color));
    return REGION_COLORS.find(c => !usedColors.has(c)) || REGION_COLORS[usedColors.size % REGION_COLORS.length];
  };

  const polygon = usePolygonDraw({
    onComplete: (pts) => {
      setPendingRegionPoints(pts);
      setRegionForm({ name: '', color: getNextRegionColor() });
      setRegionModalVisible(true);
    },
    enabled: activeTool === 'region',
  });

  // Keyboard listeners for polygon drawing
  useEffect(() => {
    window.addEventListener('keydown', polygon.handleKeyDown);
    window.addEventListener('keyup', polygon.handleKeyUp);
    return () => {
      window.removeEventListener('keydown', polygon.handleKeyDown);
      window.removeEventListener('keyup', polygon.handleKeyUp);
    };
  }, [polygon.handleKeyDown, polygon.handleKeyUp]);

  // —— Light strip polygon draw hook ——
  const lightStripPolygon = usePolygonDraw({
    onComplete: (pts) => {
      setLightElements(prev => [...prev, {
        id: Date.now(),
        type: 'light_strip',
        points: pts,
        params: { color: '#ffc800', intensity: 80, width: 6, mode: 'both' },
      }]);
      setDirty(true);
      saveSnapshot();
    },
    enabled: activeLayer === 'light' && activeTool === 'drawStrip',
  });

  // Keyboard listeners for light strip polygon drawing
  useEffect(() => {
    window.addEventListener('keydown', lightStripPolygon.handleKeyDown);
    window.addEventListener('keyup', lightStripPolygon.handleKeyUp);
    return () => {
      window.removeEventListener('keydown', lightStripPolygon.handleKeyDown);
      window.removeEventListener('keyup', lightStripPolygon.handleKeyUp);
    };
  }, [lightStripPolygon.handleKeyDown, lightStripPolygon.handleKeyUp]);

  // Esc 取消放置模式
  useEffect(() => {
    if (interactionMode !== 'placing') return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSelectedProduct(null);
        setInteractionMode('default');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactionMode, setSelectedProduct, setInteractionMode]);

  // 户型图上传后自动检测横竖版，同步纸面方向
  useEffect(() => {
    if (floorPlanNaturalSize?.width && floorPlanNaturalSize?.height) {
      const isLandscape = floorPlanNaturalSize.width >= floorPlanNaturalSize.height;
      setPaperSize(isLandscape ? 'a3-landscape' : 'a3-portrait');
    }
  }, [floorPlanNaturalSize]);

  // —— Derived computations ——
  const {
    viewOptions, viewCategories,
    highlightRoomName,
    stageWidth, stageHeight,
    floorPlanInfo, paperLayout,
    handleExport,
    handlePreviewClick, handlePreviewClose,
  } = useCanvasComputations({
    views, currentView, selectedRoom, floors,
    floorPlanNaturalSize, paperSize,
    setCanvasDevices,
    stageRef, id, navigate,
    setPreviewImage, setFloorPlanPreviewVisible,
  });

  // —— Wrapped region handler: auto-select + auto-create room ——
  const wrappedHandleAddRegion = async () => {
    const savedZone = await handleAddRegion();
    // DB 保存成功的 ID 或画布临时 ID 作为兜底
    const zoneId = savedZone?.id || regions[regions.length - 1]?.id;
    if (zoneId) {
      setSelectedZoneId(zoneId);
      // 如果房间名不在当前楼层中，自动创建
      const currentRooms = floors.find(f => f.id === currentFloorId)?.rooms || [];
      if (!currentRooms.some(r => r.name === regionForm.name) && regionForm.name.trim()) {
        handleAddRoom(currentFloorId, regionForm.name.trim());
      }
    }
  };

  // —— Canvas handlers ——
  const {
    handleUploadPlan,
    handleSelectProduct,
    handleDropDevice,
    handleStageClick, handleDeviceDragEnd,
    handleCanvasMouseUp, handleSelect,
    handleAddRegion,
  } = useCanvasHandlers({
    canvasDevices, setCanvasDevices, regions, setRegions, annotations, setAnnotations,
    activeTool, selectedProduct, setSelectedProduct, setSelectedId,
    floors, currentFloorId, selectedRoom,
    setFloorPlanUrl, setFloorPlanNaturalSize, setLogoUrl,
    paperLayout,
    setPendingProduct, setVariantModalVisible, fetchVariants,
    setPendingDropPos, setPendingPlaceDeviceId,
    setRegionModalVisible, setPendingRegion, setRegionForm,
    brands,
    polygon,
    pendingRegionPoints, pendingRegion, regionForm,
    saveSnapshot,
    setDirty,
    handleSave,
    onSaveRoomZone: roomZone.addZone,
    interactionMode, setInteractionMode,
  });

  // —— Layer change handler ——
  const handleLayerChange = (layer) => {
    setActiveLayer(layer);
    setLayerVisibility(() => {
      const next = { device: false, light: false, wire: false, network: false, dimension: false };
      next[layer] = true;
      return next;
    });
  };

  // —— New / Exit handlers ——

  const clearAllDraftsAndReset = () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        const prefix = `draft_canvas_design_${user.id}_`;
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith(prefix)) localStorage.removeItem(k);
        }
      }
    } catch { /* ignore */ }
    sessionStorage.removeItem('last_canvas_design');
    sessionStorage.setItem('draft_skip_save', '1');
    window.location.replace('/designs/canvas');
  };

  const handleNewDesign = () => {
    if (!dirty) { clearAllDraftsAndReset(); return; }
    Modal.confirm({
      title: id ? '方案修改内容未保存' : '方案未保存',
      content: '是否保存后再新建？',
      okText: '保存并新建',
      cancelText: '不保存',
      onOk: async () => { await handleSave(); clearAllDraftsAndReset(); },
      onCancel: () => clearAllDraftsAndReset(),
    });
  };

  const handleExit = () => {
    if (!dirty) { clearAllDraftsAndReset(); return; }
    Modal.confirm({
      title: id ? '方案修改内容未保存' : '方案未保存',
      content: '是否保存当前方案？',
      okText: '保存',
      cancelText: '不保存',
      onOk: async () => {
        await handleSave();
        clearAllDraftsAndReset();
      },
      onCancel: () => clearAllDraftsAndReset(),
    });
  };

  const currentFloorRooms = floors.find(f => f.id === currentFloorId)?.rooms || [];
  // 区域按楼层过滤（currentFloorId 为空时显示全部，兼容加载中状态）
  const currentFloorZones = currentFloorId
    ? roomZone.zones.filter(z => z.floor_id === currentFloorId)
    : roomZone.zones;
  // 合并 DB 区域 + 画布临时区域，用于底图设置编辑（DB 数据优先）
  // 画布区域字段映射：name→room_name，补充 opacity 默认值
  const canvasRegionsForEditing = regions
    .filter(r => !currentFloorZones.some(z => z.room_name === r.name && z.color === r.color))
    .map(r => ({ ...r, room_name: r.name, opacity: r.opacity ?? 0.15 }));
  const allZonesForEditing = [...currentFloorZones, ...canvasRegionsForEditing];
  const selectedZoneData = allZonesForEditing.find(z => z.id === selectedZoneId);
  // 设备按楼层过滤：有 floor_id 按楼层匹配，无 floor_id（旧数据）在首层显示，楼层未加载时显示全部
  const firstFloorId = floors[0]?.id;
  const currentFloorDevices = currentFloorId
    ? canvasDevices.filter(d =>
        d.floor_id ? d.floor_id === currentFloorId : currentFloorId === firstFloorId
      )
    : canvasDevices;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }} data-dev="设计方案 | canvas_design">
      {/* Top Bar */}
      <CanvasTopBar
        canUndo={canUndo} canRedo={canRedo}
        onUndo={handleUndo} onRedo={handleRedo}
        designTitle={designTitle}
        onSave={handleSave} saving={saving}
        activeLayer={activeLayer} setActiveLayer={handleLayerChange}
        viewOptions={viewOptions} currentView={currentView} setCurrentView={setCurrentView}
        onExport={handleExport}
        onNewDesign={handleNewDesign}
        onDesignInfoClick={() => setDesignInfoVisible(true)}
        onExit={handleExit}
      />

      {prefilledCustomerId && (
        <Tag color="blue" style={{ margin: '6px 12px 0', fontSize: 13, padding: '4px 10px', cursor: 'pointer' }}
          onClick={() => setCustomerInfoVisible(true)}>
          客户：{prefilledCustomerName || '加载中...'}
        </Tag>
      )}

      <DesignInfoModal
        visible={designInfoVisible}
        onClose={() => setDesignInfoVisible(false)}
        initialValues={{
          title: designTitle,
          customer_id: prefilledCustomerId ? parseInt(prefilledCustomerId) : undefined,
          module_type: 'design',
          hide_model: hideModel,
        }}
        onSave={(values) => {
          setDesignTitle(values.title);
          if (values.hide_model !== undefined) setHideModel(values.hide_model);
        }}
      />

      <FloorTabBar
        floors={floors} currentFloorId={currentFloorId}
        onSelectFloor={handleSelectFloor} onAddFloor={handleAddFloor}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <CanvasBottomDrawer
          floors={floors} currentFloorId={currentFloorId} onSelectFloor={handleSelectFloor}
          onAddFloor={handleAddFloor} onDeleteFloor={handleDeleteFloor}
          onRenameFloor={handleRenameFloor} onAddRoom={handleAddRoom} onDeleteRoom={handleDeleteRoom}
          onRenameRoom={handleRenameRoom}
          searchKeyword={searchKeyword} setSearchKeyword={setSearchKeyword}
          filterCat={filterCat} setFilterCat={setFilterCat}
          filterBrand={filterBrand} setFilterBrand={setFilterBrand}
          filteredProducts={filteredProducts} leafCategories={leafCategories} brands={brands}
          onSelectProduct={handleSelectProduct} selectedProductId={selectedProduct?.id}
          loading={loading}
          models={modelMapping.models} categories={leafCategories}
          onAddModel={modelMapping.addModel} onDeleteModel={modelMapping.deleteModel}
          onAssociate={modelMapping.associateCategory}
          floorPlanUrl={floorPlanUrl} maskOpacity={maskOpacity} setMaskOpacity={setMaskOpacity}
          autoFit={false} setAutoFit={() => {}}
          roomZones={allZonesForEditing} selectedZone={selectedZoneData}
          onUpdateZone={handleZoneUpdate}
          onDeleteZone={handleZoneDelete}
          onUploadPlan={handleUploadPlan}
        />

        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <CanvasToolbar activeLayer={activeLayer} activeTool={activeTool} setActiveTool={setActiveTool} interactionMode={interactionMode} />

        <CanvasWorkspace
          activeLayer={activeLayer}
          layerVisibility={layerVisibility}
          stageRef={stageRef} stageWidth={stageWidth} stageHeight={stageHeight}
          zoomScale={zoomScale} canvasControlRef={canvasControlRef}
          onZoomChange={setZoomScale}
          floorPlanUrl={floorPlanUrl} floorPlanInfo={floorPlanInfo} maskOpacity={maskOpacity}
          paperLayout={paperLayout}
          onUploadPlan={handleUploadPlan} uploadDragOver={uploadDragOver} setUploadDragOver={setUploadDragOver}
          roomZones={currentFloorZones} selectedZoneId={selectedZoneId}
          onSelectZone={setSelectedZoneId}
          regions={regions}
          canvasDevices={currentFloorDevices} iconSize={iconSize} hideModel={hideModel}
          selectedId={selectedId} viewCategories={viewCategories}
          highlightRoom={highlightRoomName}
          selectedProduct={selectedProduct} ghostPos={ghostPos} setGhostPos={setGhostPos}
          onStageClick={handleStageClick} onDeviceDragEnd={handleDeviceDragEnd}
          onSelect={handleSelect} onCanvasMouseUp={handleCanvasMouseUp}
          lightElements={lightElements} renderLight={lightRenderer.renderLight}
          wires={wires} selectedWireId={selectedId} onSelectWire={setSelectedId}
          networkElements={networkElements} heatmapImage={null}
          dimensions={dimensions} scaleRatio={dimScale.scaleRatio}
          onPreviewClick={handlePreviewClick}
          onDropDevice={handleDropDevice}
          polygon={polygon}
          lightStripPolygon={lightStripPolygon}
          setLightElements={setLightElements}
          activeTool={activeTool}
          interactionMode={interactionMode}
          setInteractionMode={setInteractionMode}
        />
        </div>

        <CanvasRightPanel
          collapsed={rightPanelCollapsed}
          onToggle={() => setRightPanelCollapsed(!rightPanelCollapsed)}
          selectedItem={selectedId ? { id: selectedId } : null}
          layerVisibility={layerVisibility}
          onToggleLayer={(layer, visible) => setLayerVisibility(prev => ({ ...prev, [layer]: visible }))}
          devices={currentFloorDevices}
          onSelectDevice={(id) => { setSelectedId(id); handleSelect(id, 'device'); }}
          roomOptions={currentFloorRooms.map(r => ({ label: r.name, value: r.name }))}
          onUpdateDevice={(deviceId, updates) => {
            setCanvasDevices(prev => prev.map(d => d.id === deviceId ? { ...d, ...updates } : d));
            setDirty(true);
            saveSnapshot();
          }}
          onBatchDelete={(ids) => {
            saveSnapshot();
            setDirty(true);
            setCanvasDevices(prev => prev.filter(d => !ids.has(d.id)));
            if (ids.has(selectedId)) setSelectedId(null);
            message.success(`已删除 ${ids.size} 个设备`);
          }}
        />
      </div>

      <FloorPlanPreview
        visible={floorPlanPreviewVisible}
        previewImage={previewImage}
        onClose={handlePreviewClose}
      />

      <CanvasModals
        regionModalVisible={regionModalVisible} setRegionModalVisible={setRegionModalVisible}
        handleAddRegion={wrappedHandleAddRegion}
        regionForm={regionForm} setRegionForm={setRegionForm}
        roomOptions={currentFloorRooms.map(r => ({ label: r.name, value: r.name }))}
        variantModalVisible={variantModalVisible} setVariantModalVisible={setVariantModalVisible}
        variantLoading={variantLoading} variantOptions={variantOptions}
        pendingProduct={pendingProduct} setPendingProduct={setPendingProduct}
        matchedVariant={matchedVariant}
        selectedVariantAttrs={selectedVariantAttrs} setSelectedVariantAttrs={setSelectedVariantAttrs}
        variantAttrGroups={variantAttrGroups}
        pendingPlaceDeviceId={pendingPlaceDeviceId} setPendingPlaceDeviceId={setPendingPlaceDeviceId}
        pendingDropPos={pendingDropPos} setPendingDropPos={setPendingDropPos}
        setSelectedProduct={setSelectedProduct} setCanvasDevices={setCanvasDevices}
        saveSnapshot={saveSnapshot}
        customerInfoVisible={customerInfoVisible} setCustomerInfoVisible={setCustomerInfoVisible}
        prefilledCustomerId={prefilledCustomerId}
      />
    </div>
  );
}
