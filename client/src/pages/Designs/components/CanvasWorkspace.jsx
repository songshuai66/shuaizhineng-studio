import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Stage, Layer, Line, Circle, Text } from 'react-konva';
import FloorPlanLayer from './FloorPlanLayer';
import RoomZoneLayer from './RoomZoneLayer';
import DeviceLayer from './DeviceLayer';
import LightEffectLayer from './LightEffectLayer';
import WiringLayer from './WiringLayer';
import NetworkLayer from './NetworkLayer';
import DimensionLayer from './DimensionLayer';
import UploadZone from './UploadZone';
import ZoomControls from './ZoomControls';
import useCanvasInteraction from '../hooks/useCanvasInteraction';
import { useImage } from './DeviceIcon';
import { getCatStyle, CAT_EMOJI } from '../constants';

export default function CanvasWorkspace({
  // Active layer
  activeLayer,
  layerVisibility,

  // Stage
  stageRef, stageWidth, stageHeight,
  zoomScale, canvasControlRef, onZoomChange,

  // Floor plan
  floorPlanUrl, floorPlanInfo, maskOpacity, paperLayout,
  onUploadPlan, uploadDragOver, setUploadDragOver,

  // Room zones
  roomZones, selectedZoneId, onSelectZone,
  regions = [],

  // Devices
  canvasDevices, iconSize, hideModel,
  selectedId, viewCategories,
  highlightRoom,

  // Interaction
  selectedProduct, ghostPos, setGhostPos,
  onStageClick, onDeviceDragEnd, onSelect,
  onCanvasMouseUp,

  // Light layer
  lightElements, renderLight,

  // Wire layer
  wires, selectedWireId, onSelectWire,

  // Network layer
  networkElements, heatmapImage,

  // Dimension layer
  dimensions, scaleRatio,

  // Preview
  onPreviewClick,

  // Drag-drop
  onDropDevice,

  // Polygon drawing
  polygon,

  // Light strip drawing
  lightStripPolygon,
  setLightElements,
  activeTool,
  interactionMode, setInteractionMode,
}) {
  const floorPlanImage = useImage(floorPlanUrl || '');

  // Cursor position for placement preview dot
  const [cursorStagePos, setCursorStagePos] = useState(null);

  // Zoom/pan interaction (ported from FloorPlanCanvas)
  const interaction = useCanvasInteraction({
    stageWidth, stageHeight, paperLayout,
    floorPlanUrl, floorPlanInfo, floorPlanImage,
    onZoomChange, stageRef,
  });

  const {
    scale, stageX, stageY, isPanning, setIsPanning,
    handleWheel, handleStageMouseDown: hookMouseDown,
    handleStageMouseMove, handleStageMouseUp,
    toPercent, toPixel, screenToStagePos, hasPaper, pl, didPanRef,
  } = interaction;

  // Expose zoom methods on canvasControlRef for ZoomControls
  useEffect(() => {
    if (canvasControlRef) {
      canvasControlRef.current = {
        zoomIn: interaction.zoomIn,
        zoomOut: interaction.zoomOut,
        zoomReset: interaction.zoomReset,
        zoomCenter: interaction.zoomCenter,
      };
    }
  }, [canvasControlRef, interaction.zoomIn, interaction.zoomOut, interaction.zoomReset, interaction.zoomCenter]);

  // 首次滚轮提示：localStorage 记录是否已展示，3 秒后淡出
  const [scrollTipState, setScrollTipState] = useState(() => {
    try { if (localStorage.getItem('canvas_scroll_tip_shown')) return 'hidden'; } catch {}
    try { localStorage.setItem('canvas_scroll_tip_shown', '1'); } catch {}
    return 'visible';
  });
  useEffect(() => {
    if (scrollTipState === 'visible') {
      const timer = setTimeout(() => setScrollTipState('fading'), 2500);
      return () => clearTimeout(timer);
    }
    if (scrollTipState === 'fading') {
      const timer = setTimeout(() => setScrollTipState('hidden'), 500);
      return () => clearTimeout(timer);
    }
  }, [scrollTipState]);

  // 双击检测：区分单击添加点 vs 双击闭合多边形
  const regionClickTimer = useRef(null);

  // Wrapped Stage click
  const handleStageClickWrapped = useCallback((e) => {
    if (didPanRef.current) { didPanRef.current = false; return; }

    // 右键：撤回上一步
    if (e.evt?.button === 2 || e.evt?.button === 1) {
      if (activeTool === 'region' && polygon?.drawing && polygon.points.length > 0) {
        e.evt.preventDefault();
        polygon.undoLastPoint();
      }
      if (activeLayer === 'light' && activeTool === 'drawStrip' && lightStripPolygon?.drawing) {
        e.evt.preventDefault();
        lightStripPolygon.undoLastPoint();
      }
      return;
    }

    // 画房间区域：单击加点 + 双击闭合
    if (activeTool === 'region') {
      if (regionClickTimer.current) {
        clearTimeout(regionClickTimer.current);
        regionClickTimer.current = null;
        if (polygon?.points.length >= 3) polygon.closePolygon();
        return;
      }
      const stage = stageRef?.current;
      if (!stage) return;
      const screenPos = stage.getPointerPosition();
      if (!screenPos) return;
      const pos = screenToStagePos(screenPos.x, screenPos.y);
      if (!polygon?.drawing) polygon.startDrawing();
      polygon.addPoint(toPercent(pos.x, pos.y));
      regionClickTimer.current = setTimeout(() => { regionClickTimer.current = null; }, 300);
      return;
    }

    // Light strip drawing
    if (activeLayer === 'light' && activeTool === 'drawStrip') {
      if (lightStripPolygon) {
        if (!lightStripPolygon.drawing) lightStripPolygon.startDrawing();
        const stage = stageRef?.current;
        if (!stage) return;
        const screenPos = stage.getPointerPosition();
        if (!screenPos) return;
        const pos = screenToStagePos(screenPos.x, screenPos.y);
        lightStripPolygon.addPoint(pos);
      }
      return;
    }

    const stage = stageRef?.current;
    if (!stage) return;
    const screenPos = stage.getPointerPosition();
    if (!screenPos) return;
    const pos = screenToStagePos(screenPos.x, screenPos.y);
    if (hasPaper) {
      if (pos.x < pl.x || pos.x > pl.x + pl.width || pos.y < pl.y || pos.y > pl.y + pl.height) return;
    }
    onStageClick(e, stageRef, toPercent(pos.x, pos.y));
  }, [didPanRef, stageRef, screenToStagePos, hasPaper, pl, toPercent, onStageClick, polygon, lightStripPolygon, activeLayer, activeTool]);

  // 多边形绘制期间 Ctrl+Z 优先撤回最新顶点（不触发全局 undo）
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        if (activeTool === 'region' && polygon?.drawing && polygon.points.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          polygon.undoLastPoint();
          return;
        }
        if (activeLayer === 'light' && activeTool === 'drawStrip' && lightStripPolygon?.drawing && lightStripPolygon.points.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          lightStripPolygon.undoLastPoint();
          return;
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [activeTool, polygon, lightStripPolygon, activeLayer]);

  // Wrapped mouse up: only handle pan-stop, placement is handled by onClick
  const handleStageMouseUpWrapped = useCallback((e) => {
    handleStageMouseUp(e);
  }, [handleStageMouseUp]);

  // Right-click to cancel placement mode
  const handleContextMenu = useCallback((e) => {
    e.evt.preventDefault();
    if (interactionMode === 'placing') {
      setInteractionMode('default');
    }
  }, [interactionMode, setInteractionMode]);

  return (
    <div
      style={{
        flex: 1, overflow: 'hidden', position: 'relative',
        background: '#e8e8ed', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
      }}
      onMouseMove={(e) => {
        if (selectedProduct) {
          const rect = e.currentTarget.getBoundingClientRect();
          setGhostPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        }
        // Update polygon cursor positions for drawing
        if (polygon?.drawing || lightStripPolygon?.drawing) {
          const stage = stageRef?.current;
          if (stage) {
            const pointer = stage.getPointerPosition();
            if (pointer) {
              const pos = screenToStagePos(pointer.x, pointer.y);
              if (polygon?.drawing) polygon.moveCursor(pos);
              if (lightStripPolygon?.drawing) lightStripPolygon.moveCursor(pos);
            }
          }
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (!onDropDevice) return;
        try {
          const data = JSON.parse(e.dataTransfer.getData('application/json'));
          if (data) {
            const rect = e.currentTarget.getBoundingClientRect();
            const screenX = e.clientX - rect.left;
            const screenY = e.clientY - rect.top;
            const pos = screenToStagePos(screenX, screenY);
            const pct = toPercent(pos.x, pos.y);
            onDropDevice(data, pct.x, pct.y);
          }
        } catch { /* ignore */ }
      }}
    >
      <Stage ref={stageRef} width={stageWidth} height={stageHeight}
        scaleX={scale} scaleY={scale} x={stageX} y={stageY}
        onClick={handleStageClickWrapped}
        onTap={handleStageClickWrapped}
        onContextMenu={handleContextMenu}
        onWheel={handleWheel}
        onMouseDown={(e) => {
          // 有选中产品时优先放置，不启动平移
          if (selectedProduct && activeLayer === 'device' && activeTool === 'move') return;
          if (interactionMode === 'placing') return; // Don't pan while placing
          hookMouseDown(e);
        }}
        onMouseMove={(e) => {
          handleStageMouseMove(e);
          // Update polygon cursor
          if (polygon?.drawing || lightStripPolygon?.drawing) {
            const stage = stageRef?.current;
            if (stage) {
              const pointer = stage.getPointerPosition();
              if (pointer) {
                const pos = screenToStagePos(pointer.x, pointer.y);
                if (polygon?.drawing) polygon.moveCursor(pos);
                if (lightStripPolygon?.drawing) lightStripPolygon.moveCursor(pos);
              }
            }
          }
          // Update placement preview dot
          if (interactionMode === 'placing') {
            const stg = stageRef?.current;
            if (stg) {
              const pointer = stg.getPointerPosition();
              if (pointer) {
                const pos = screenToStagePos(pointer.x, pointer.y);
                setCursorStagePos(pos);
              }
            }
          }
        }}
        onMouseUp={handleStageMouseUpWrapped}
        onMouseLeave={(e) => {
          setCursorStagePos(null);
          handleStageMouseUpWrapped(e);
        }}
        style={{ cursor: interactionMode === 'placing' ? 'crosshair' : (isPanning ? 'grabbing' : 'grab') }}
      >
        {/* Layer 0: Floor plan */}
        <FloorPlanLayer
          floorPlanUrl={floorPlanUrl}
          floorPlanInfo={floorPlanInfo}
          maskOpacity={maskOpacity}
          darkOverlay={activeLayer === 'light'}
          canvasWidth={stageWidth}
          canvasHeight={stageHeight}
        />

        {/* Temporary polygon being drawn */}
        {polygon?.drawing && polygon.points.length > 0 && (
          <Layer>
            {/* Completed edges */}
            <Line
              points={polygon.points.flatMap(p => {
                const pix = toPixel(p.x, p.y);
                return [pix.x, pix.y];
              })}
              closed={false}
              stroke="#007AFF"
              strokeWidth={2}
            />
            {/* Dashed line to cursor */}
            {polygon.currentPos && (() => {
              const lastP = polygon.points[polygon.points.length - 1];
              const lastPix = toPixel(lastP.x, lastP.y);
              return (
                <Line
                  points={[
                    lastPix.x, lastPix.y,
                    polygon.snapInfo ? polygon.snapInfo.snapped.x : polygon.currentPos.x,
                    polygon.snapInfo ? polygon.snapInfo.snapped.y : polygon.currentPos.y,
                  ]}
                  stroke="#007AFF"
                  strokeWidth={1.5}
                  dash={[4, 4]}
                  opacity={0.6}
                />
              );
            })()}
            {/* Vertex dots */}
            {polygon.points.map((p, i) => {
              const pix = toPixel(p.x, p.y);
              return <Circle key={i} x={pix.x} y={pix.y} radius={4} fill="#007AFF" stroke="#fff" strokeWidth={2} />;
            })}
          </Layer>
        )}

        {/* Layer 1: Room zones */}
        <RoomZoneLayer
          zones={roomZones || []}
          selectedId={selectedZoneId}
          onSelectZone={onSelectZone}
          toPixel={toPixel}
        />

        {/* Layer 1b: Canvas-drawn regions (polygon) */}
        <Layer>
          {regions.map(r => {
            const pts = (r.points || []).flatMap(p => {
              const pix = toPixel(p.x, p.y);
              return [pix.x, pix.y];
            });
            const cx = r.points?.length ? r.points.reduce((s, p) => s + p.x, 0) / r.points.length : 0;
            const cy = r.points?.length ? r.points.reduce((s, p) => s + p.y, 0) / r.points.length : 0;
            const pixC = toPixel(cx, cy);
            return (
              <React.Fragment key={r.id}>
                <Line points={pts} closed fill={r.color || '#007AFF'}
                  opacity={0.15} stroke={r.color || '#007AFF'} strokeWidth={1} />
                {r.name && pts.length >= 4 && (
                  <Text
                    x={pixC.x} y={pixC.y}
                    text={r.name} fontSize={12} fontStyle="bold" fill={r.color || '#007AFF'}
                    offsetX={r.name.length * 3} offsetY={-6}
                  />
                )}
              </React.Fragment>
            );
          })}
        </Layer>

        {/* Layer 2: Devices */}
        <DeviceLayer
          devices={canvasDevices || []}
          iconSize={iconSize}
          hideModel={hideModel}
          selectedId={selectedId}
          onSelectDevice={onSelect}
          onDeviceDragEnd={onDeviceDragEnd}
          highlightRoom={highlightRoom}
          viewCategories={viewCategories}
          visible={layerVisibility?.device !== false}
          toPixel={toPixel}
          toPercent={toPercent}
        />

        {/* Layer 3: Light effects */}
        <LightEffectLayer
          lightElements={lightElements || []}
          renderLight={renderLight}
          visible={layerVisibility?.light === true}
        />

        {/* Light strips (rendered) */}
        <Layer visible={layerVisibility?.light === true}>
          {(lightElements || []).filter(el => el.type === 'light_strip').map(strip => (
            <Line key={strip.id}
              points={strip.points.flatMap(p => [p.x, p.y])}
              closed={false}
              stroke={strip.params?.color || '#ffc800'}
              strokeWidth={strip.params?.width || 6}
              opacity={(strip.params?.intensity || 80) / 100}
              shadowColor={strip.params?.color || '#ffc800'}
              shadowBlur={(strip.params?.width || 6) * 3}
              lineCap="round"
              lineJoin="round"
            />
          ))}
        </Layer>

        {/* Temporary light strip being drawn */}
        {lightStripPolygon?.drawing && lightStripPolygon.points.length > 0 && (
          <Layer>
            <Line
              points={lightStripPolygon.points.flatMap(p => [p.x, p.y])}
              closed={false}
              stroke="#ffc800"
              strokeWidth={6}
              opacity={0.8}
              shadowColor="#ffc800"
              shadowBlur={18}
              lineCap="round"
              lineJoin="round"
            />
            {lightStripPolygon.currentPos && (
              <Line
                points={[
                  lightStripPolygon.points[lightStripPolygon.points.length - 1].x,
                  lightStripPolygon.points[lightStripPolygon.points.length - 1].y,
                  lightStripPolygon.snapInfo ? lightStripPolygon.snapInfo.snapped.x : lightStripPolygon.currentPos.x,
                  lightStripPolygon.snapInfo ? lightStripPolygon.snapInfo.snapped.y : lightStripPolygon.currentPos.y,
                ]}
                stroke="#ffc800"
                strokeWidth={1.5}
                dash={[4, 4]}
                opacity={0.6}
              />
            )}
            {/* Vertex dots */}
            {lightStripPolygon.points.map((p, i) => (
              <Circle key={i} x={p.x} y={p.y} radius={4} fill="#ffc800" stroke="#fff" strokeWidth={2} />
            ))}
          </Layer>
        )}

        {/* Layer 4: Wiring */}
        <WiringLayer
          wires={wires || []}
          selectedId={selectedWireId}
          onSelectWire={onSelectWire}
          visible={layerVisibility?.wire === true}
        />

        {/* Layer 5: Network */}
        <NetworkLayer
          networkElements={networkElements || []}
          heatmapImage={heatmapImage}
          selectedId={selectedId}
          onSelectElement={onSelect}
          visible={layerVisibility?.network === true}
          canvasWidth={stageWidth}
          canvasHeight={stageHeight}
        />

        {/* Layer 6: Dimensions */}
        <DimensionLayer
          dimensions={dimensions || []}
          scaleRatio={scaleRatio}
          selectedId={selectedId}
          onSelectDimension={onSelect}
          visible={layerVisibility?.dimension === true}
        />

        {/* Placement preview dot */}
        {interactionMode === 'placing' && cursorStagePos && (
          <Layer>
            <Circle
              x={cursorStagePos.x}
              y={cursorStagePos.y}
              radius={6}
              fill="#007AFF"
              opacity={0.5}
              listening={false}
            />
          </Layer>
        )}
      </Stage>

      {!floorPlanUrl && (
        <UploadZone
          uploadDragOver={uploadDragOver}
          setUploadDragOver={setUploadDragOver}
          onUploadPlan={onUploadPlan}
        />
      )}

      {scrollTipState !== 'hidden' && (
        <div style={{
          position: 'absolute', bottom: 60, left: '50%', transform: 'translateX(-50%)',
          zIndex: 100, background: 'rgba(0,0,0,0.75)', color: '#fff',
          borderRadius: 8, padding: '6px 16px', fontSize: 12,
          pointerEvents: 'none',
          opacity: scrollTipState === 'visible' ? 1 : 0,
          transition: 'opacity 0.5s',
        }}>
          滚轮缩放 · 拖拽平移
        </div>
      )}

      {interactionMode === 'placing' && (
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          zIndex: 80, pointerEvents: 'none', color: '#86868b', fontSize: 14,
          background: 'rgba(255,255,255,0.92)', padding: '10px 24px', borderRadius: 8,
          boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        }}>
          点击画布放置设备 · 右键或 Esc 取消
        </div>
      )}

      <ZoomControls
        zoomScale={zoomScale}
        canvasControlRef={canvasControlRef}
      />

      {selectedProduct && ghostPos && (
        <div style={{
          position: 'absolute', zIndex: 200, pointerEvents: 'none',
          top: ghostPos.y, left: ghostPos.x, transform: 'translate(-50%, -50%)',
          width: 64, height: 64, borderRadius: 12,
          background: '#fff', border: `2px solid ${(getCatStyle(selectedProduct.category_name) || { color: '#007AFF' }).color}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 6px 24px rgba(0,0,0,0.25)',
          overflow: 'hidden', opacity: 0.92,
        }}>
          {selectedProduct.image_path ? (
            <img src={selectedProduct.image_path} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: 28 }}>{CAT_EMOJI[selectedProduct.category_name] || '📦'}</span>
          )}
        </div>
      )}
    </div>
  );
}
