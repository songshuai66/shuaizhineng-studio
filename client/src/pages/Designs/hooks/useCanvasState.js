import { useState, useRef } from 'react';

/**
 * All local state for the CanvasDesign page.
 * Extracted to keep CanvasDesign.jsx under 300 lines.
 */
export default function useCanvasState() {
  // Canvas state
  const [activeTool, setActiveTool] = useState('move');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [interactionMode, setInteractionMode] = useState('default'); // 'default' | 'placing'
  const [ghostPos, setGhostPos] = useState(null);

  const [floorPlanUrl, setFloorPlanUrl] = useState('');
  const [canvasDevices, setCanvasDevices] = useState([]);
  const [regions, setRegions] = useState([]);
  const [annotations, setAnnotations] = useState([]);
  const [logoUrl, setLogoUrl] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [designTitle, setDesignTitle] = useState('');
  const [customerInfoVisible, setCustomerInfoVisible] = useState(false);
  const [prefilledCustomerName, setPrefilledCustomerName] = useState('');
  const [floorPlanNaturalSize, setFloorPlanNaturalSize] = useState(null);
  const [uploadDragOver, setUploadDragOver] = useState(false);

  // Paper mode
  const [paperSize, setPaperSize] = useState('a3-landscape');

  const stageRef = useRef(null);
  const canvasControlRef = useRef(null);
  const [zoomScale, setZoomScale] = useState(1);

  // Display settings
  const [maskOpacity, setMaskOpacity] = useState(30);
  const [iconSize, setIconSize] = useState(48);
  const [hideModel, setHideModel] = useState(false);
  const [currentView, setCurrentView] = useState('all');

  const [floorPlanPreviewVisible, setFloorPlanPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  // Modals
  const [variantModalVisible, setVariantModalVisible] = useState(false);
  const [pendingProduct, setPendingProduct] = useState(null);
  const [pendingPlaceDeviceId, setPendingPlaceDeviceId] = useState(null);
  const [regionModalVisible, setRegionModalVisible] = useState(false);
  const [pendingRegion, setPendingRegion] = useState(null);
  const [regionForm, setRegionForm] = useState({ name: '', color: '#1677ff' });

  // Views from API
  const [views, setViews] = useState([]);

  // Floor state
  const [currentFloorId, setCurrentFloorId] = useState(null);

  const [activeTab, setActiveTab] = useState('products');
  const [pendingDropPos, setPendingDropPos] = useState(null);

  return {
    activeTool, setActiveTool,
    selectedProduct, setSelectedProduct,
    interactionMode, setInteractionMode,
    ghostPos, setGhostPos,
    floorPlanUrl, setFloorPlanUrl,
    canvasDevices, setCanvasDevices,
    regions, setRegions,
    annotations, setAnnotations,
    logoUrl, setLogoUrl,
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
    activeTab, setActiveTab,
    pendingDropPos, setPendingDropPos,
  };
}
