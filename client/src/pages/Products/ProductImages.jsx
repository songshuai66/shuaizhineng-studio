import React, { useState, useEffect, useCallback } from 'react';
import { message, Spin, Empty, Breadcrumb, Image } from 'antd';
import { HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import request from '../../utils/request';
import ProductImageCard from './components/ProductImageCard';
import ProductImageUploadPanel from './components/ProductImageUploadPanel';
import ProductImageFilterBar from './components/ProductImageFilterBar';
import { useImageFilters } from './hooks/useImageFilters';
import { useImageOperations } from './hooks/useImageOperations';

export default function ProductImages() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchConfirming, setBatchConfirming] = useState(false);
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { pageSize: 999 };
      const res = await request.get('/products', { params });
      const result = res.data || res || {};
      setProducts(result.list || []);
    } catch { message.error('加载产品失败'); }
    setLoading(false);
  }, []);

  const fetchMeta = useCallback(async () => {
    try {
      const catRes = await request.get('/product-categories');
      setCategories((catRes.data || catRes || {}).list || []);
    } catch { message.error('加载分类失败'); }
  }, []);

  useEffect(() => { fetchData(); fetchMeta(); }, [fetchData, fetchMeta]);

  const {
    uploadedFiles, setUploadedFiles,
    matches, setMatches,
    uploading, saving,
    pendingMatchesMap, parentNameMap,
    handleUpload, handleSaveAll, handleConfirmMatch,
    handleDeleteImage, handleConfirmImage, handleReplaceImage,
  } = useImageOperations(fetchData, products);

  const {
    filterCat, setFilterCat,
    filterStatus, setFilterStatus,
    nonParentProducts, categoryTree, filteredProducts,
    uploadedCount, generatedCount, noImgCount, pendingCount,
  } = useImageFilters(products, categories, pendingMatchesMap);

  const toggleSelect = useCallback((id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }, []);
  const selectAllFiltered = useCallback(() => setSelectedIds(filteredProducts.map(p => p.id)), [filteredProducts]);
  const deselectAll = useCallback(() => setSelectedIds([]), []);
  const handleBatchConfirm = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setBatchConfirming(true);
    try {
      const pendingMappings = [];
      const otherIds = [];
      for (const id of selectedIds) {
        const pms = pendingMatchesMap[id];
        if (pms?.length > 0) {
          pendingMappings.push({ product_id: id, image_url: pms[0].url });
        } else {
          otherIds.push(id);
        }
      }
      if (pendingMappings.length > 0) {
        await request.post('/product-images/batch-set', { mappings: pendingMappings });
      }
      if (otherIds.length > 0) {
        await request.post('/products/batch', { ids: otherIds, action: 'confirmImages' });
      }
      const total = pendingMappings.length + otherIds.length;
      message.success(`已批量确认 ${total} 个产品图片`);
      setMatches(prev => prev.filter(m => !selectedIds.includes(m.manualProductId)));
      setUploadedFiles(prev => {
        const removedUrls = new Set(
          matches.filter(m => selectedIds.includes(m.manualProductId)).map(m => m.url)
        );
        return prev.filter(u => !removedUrls.has(u.url));
      });
      setSelectedIds([]);
      fetchData();
    } catch { message.error('批量确认失败'); }
    setBatchConfirming(false);
  }, [selectedIds, pendingMatchesMap, matches, fetchData, setMatches, setUploadedFiles]);

  const handleBatchClearImages = useCallback(async () => {
    try {
      await request.post('/products/batch', { ids: selectedIds, action: 'clearImages' });
      message.success(`已清除 ${selectedIds.length} 个产品图片`);
      setSelectedIds([]);
      fetchData();
    } catch { message.error('操作失败'); }
  }, [selectedIds, fetchData]);

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Breadcrumb
        style={{ marginBottom: 12, flexShrink: 0 }}
        items={[
          { title: <><HomeOutlined /> 首页</> },
          { title: <a onClick={() => navigate('/products/list')}>产品管理</a> },
          { title: '产品图片' },
        ]}
      />

      <div style={{ flex: 1, display: 'flex', gap: 16, minHeight: 0 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          <ProductImageFilterBar
            filterCat={filterCat}
            setFilterCat={setFilterCat}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            categoryTree={categoryTree}
            productsCount={nonParentProducts.length}
            uploadedCount={uploadedCount}
            generatedCount={generatedCount}
            noImgCount={noImgCount}
            pendingCount={pendingCount}
            filteredCount={filteredProducts.length}
            selectedIds={selectedIds}
            selectAllFiltered={selectAllFiltered}
            deselectAll={deselectAll}
            handleBatchConfirm={handleBatchConfirm}
            batchConfirming={batchConfirming}
            handleBatchClearImages={handleBatchClearImages}
          />

          <div style={{ flex: 1, overflow: 'auto' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
            ) : filteredProducts.length === 0 ? (
              <Empty description="暂无产品" />
            ) : (
              <div
                data-dev="产品图片 > 网格 | product_grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                  gridAutoRows: '1fr',
                  gap: 12,
                }}
              >
                {filteredProducts.map(p => (
                  <ProductImageCard
                    key={p.id}
                    product={p}
                    selected={selectedIds.includes(p.id)}
                    onToggleSelect={toggleSelect}
                    onPreviewImage={(url) => { setPreviewImage(url); setPreviewVisible(true); }}
                    onDeleteImage={handleDeleteImage}
                    onConfirmImage={handleConfirmImage}
                    onReplaceImage={handleReplaceImage}
                    pendingMatches={pendingMatchesMap[p.id] || []}
                    onConfirmMatch={handleConfirmMatch}
                    parentNameMap={parentNameMap}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <ProductImageUploadPanel
          uploading={uploading}
          loading={loading}
          handleUpload={handleUpload}
          matches={matches}
          setMatches={setMatches}
          uploadedFiles={uploadedFiles}
          setUploadedFiles={setUploadedFiles}
          products={nonParentProducts}
          saving={saving}
          handleSaveAll={handleSaveAll}
          onPreviewImage={(url) => { setPreviewImage(url); setPreviewVisible(true); }}
        />

        <Image
          style={{ display: 'none' }}
          src={previewImage}
          preview={{
            visible: previewVisible,
            src: previewImage,
            onVisibleChange: setPreviewVisible,
          }}
        />
      </div>
    </div>
  );
}
