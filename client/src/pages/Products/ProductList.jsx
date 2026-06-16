import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Table, message } from 'antd';
import ProductForm from './ProductForm';
import { useProductActions } from './hooks/useProductActions';
import { useProductData } from './hooks/useProductData';
import { useProductColumns } from './components/ProductColumns';
import { useProductImport } from './hooks/useProductImport';
import { useProductImages } from './hooks/useProductImages';
import ProductCategorySidebar from './components/ProductCategorySidebar';
import ProductFilterToolbar from './components/ProductFilterToolbar';
import ProductActionBar from './components/ProductActionBar';
import BatchImageModal from './components/BatchImageModal';
import ImportModal from './components/ImportModal';
import CategoryMatchModal from './components/CategoryMatchModal';
import MergeModal from './components/MergeModal';
import QuoteDrawer from './components/QuoteDrawer';
import ProductStatsRow from './components/ProductStatsRow';
import { renderVariantAttrs } from './utils/variantAttrs';
import request from '../../utils/request';
import ScrapeModal from './components/ScrapeModal';
import ScrapeHistoryModal from './components/ScrapeHistoryModal';
import useScraperStore from '../../stores/scraperStore';
import useScrapePolling from './hooks/useScrapePolling';

export default function ProductList() {
  const {
    data, categories, brands, loading,
    searchText, setSearchText,
    filterModel, setFilterModel,
    filterCat, setFilterCat,
    filterBrand, setFilterBrand,
    filterUnit, setFilterUnit,
    filterStatus, setFilterStatus,
    filterBlueprint, setFilterBlueprint,
    filterSource, setFilterSource,
    filterProductType, setFilterProductType,
    filterPlatform, setFilterPlatform,
    pagination, setPagination,
    treeExpanded, setTreeExpanded,
    allProducts,
    showAdvancedFilter, setShowAdvancedFilter,
    fullDataRef,
    fetchData, fetchCategories, fetchBrands, fetchAllProducts,
    flattenedData, paginatedData,
    treeData, categoryTreeSelectData, categoryHierarchyLabels,
  } = useProductData();
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', productId: null });
  const [scrapeModalOpen, setScrapeModalOpen] = useState(false);
  const [scrapeHistoryOpen, setScrapeHistoryOpen] = useState(false);
  const { addTask } = useScrapePolling();
  const openModal = useScraperStore(s => s.openModal);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [quoteProduct, setQuoteProduct] = useState(null);
  const [statFilter, setStatFilter] = useState(null);

  const handleStatClick = useCallback((key) => {
    if (statFilter === key) { setStatFilter(null); setFilterStatus(1); fetchData(1, { status: 1 }); return; }
    setStatFilter(key);
    setPagination(p => ({ ...p, current: 1 }));
    if (key === 'total') { setFilterStatus(''); fetchData(1, { status: '' }); }
    else { setFilterStatus(1); fetchData(1, { status: 1 }); }
  }, [statFilter, fetchData, setFilterStatus, setPagination]);

  const filteredFlattenedData = useMemo(() => {
    if (!statFilter) return flattenedData;
    const isMatch = statFilter === 'noImg' ? (i) => !i.image_path : (i) => typeof i.stock === 'number' && i.stock <= 10 && i.stock >= 0;
    const matchPids = new Set();
    flattenedData.forEach(i => { if (i._rowType !== 'group' && isMatch(i) && i.parent_id) matchPids.add(i.parent_id); });
    return flattenedData.filter(i => i._rowType === 'group' ? matchPids.has(i.id) : i.parent_id ? matchPids.has(i.parent_id) && isMatch(i) : isMatch(i));
  }, [flattenedData, statFilter]);

  const displayData = useMemo(() => {
    const s = (pagination.current - 1) * pagination.pageSize;
    return filteredFlattenedData.slice(s, s + pagination.pageSize);
  }, [filteredFlattenedData, pagination.current, pagination.pageSize]);

  const openQuote = useCallback((product) => {
    setQuoteProduct(product);
    setQuoteDrawerOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setFormModal({ open: false, mode: 'create', productId: null });
  }, []);

  const handleFormSuccess = useCallback(() => {
    setFormModal({ open: false, mode: 'create', productId: null });
    fetchData(pagination.current);
  }, [fetchData, pagination.current]);

  const {
    importVisible, setImportVisible,
    importUploading,
    categoryMatchModal, setCategoryMatchModal,
    categoryMatchLoading,
    mergeModal, setMergeModal,
    mergeLoading,
    handleDownloadTemplate,
    handleImport,
    handleCategoryMatchConfirm,
    handleMergeConfirm,
  } = useProductImport({ categories, brands, fetchData });

  const {
    imageModalVisible, setImageModalVisible,
    imageUploading,
    imageMatchResults, setImageMatchResults,
    imageBinding,
    aiMatching,
    aiConfigReady,
    handleImageUpload,
    handleImageBind,
    checkAIConfig,
    handleAIMatch,
  } = useProductImages({ fetchData, pagination });

  const {
    batchLoading, handleDelete, handleBatchDelete, handleBatchHardDelete,
    handleBatchHardDeleteByIds, handleBatchStatus, handleBatchExport,
    batchMenuItems, handleBatchMenu, handleStatusChange, extractIds,
    batchCategoryModal,
  } = useProductActions({ fetchData, pagination, data, fullDataRef, filterStatus, selectedRowKeys, setSelectedRowKeys, categoryTreeData: categoryTreeSelectData });

  const parentNameMap = useMemo(() => {
    const map = {}; flattenedData.forEach(i => { if (i._rowType === 'group') map[i.id] = i.name; });
    return map;
  }, [flattenedData]);

  const { columns, columnVisibility, toggleColumn, columnMeta, isColumnVisible } = useProductColumns({
    categories, brands, filterStatus, handleStatusChange, handleBatchHardDeleteByIds, handleDelete,
    setFormModal, renderVariantAttrs, onQuoteClick: openQuote, parentNameMap,
  });

  const fetchPlatforms = useCallback(async () => {
    try { const res = await request.get('/platforms'); setPlatforms((res.data || res).list || []); }
    catch { message.error('加载平台列表失败'); }
  }, []);

  const fetchSuppliers = useCallback(async () => {
    try { const res = await request.get('/suppliers'); setSuppliers(res.data?.list || res.data || []); }
    catch { message.error('加载供应商列表失败'); }
  }, []);

  useEffect(() => { fetchPlatforms(); fetchSuppliers(); }, [fetchPlatforms, fetchSuppliers]);
  return (
    <>
      <div style={{ display: 'flex', gap: 16, height: '100%' }}>
        <ProductCategorySidebar
          filterCat={filterCat}
          setFilterCat={setFilterCat}
          pagination={pagination}
          treeData={treeData}
          treeExpanded={treeExpanded}
          setTreeExpanded={setTreeExpanded}
          categories={categories}
          fetchData={fetchData}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <ProductFilterToolbar
            searchText={searchText}
            setSearchText={setSearchText}
            filterBrand={filterBrand}
            setFilterBrand={setFilterBrand}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            filterModel={filterModel}
            setFilterModel={setFilterModel}
            filterProductType={filterProductType}
            setFilterProductType={setFilterProductType}
            filterUnit={filterUnit}
            setFilterUnit={setFilterUnit}
            filterBlueprint={filterBlueprint}
            setFilterBlueprint={setFilterBlueprint}
            filterSource={filterSource}
            setFilterSource={setFilterSource}
            filterCat={filterCat}
            setFilterCat={setFilterCat}
            showAdvancedFilter={showAdvancedFilter}
            setShowAdvancedFilter={setShowAdvancedFilter}
            brands={brands}
            categoryTreeSelectData={categoryTreeSelectData}
            filterPlatform={filterPlatform}
            setFilterPlatform={setFilterPlatform}
            platforms={platforms}
            fetchData={fetchData}
          />

          <ProductActionBar
            selectedRowKeys={selectedRowKeys}
            batchLoading={batchLoading}
            batchMenuItems={batchMenuItems}
            handleBatchMenu={handleBatchMenu}
            columnMeta={columnMeta}
            isColumnVisible={isColumnVisible}
            toggleColumn={toggleColumn}
            onAddProduct={() => setFormModal({ open: true, mode: 'create', productId: null })}
            onOpenImport={() => setImportVisible(true)}
            onOpenBatchImage={() => { setImageModalVisible(true); fetchAllProducts(); checkAIConfig(); }}
            onScrapeImport={() => setScrapeModalOpen(true)}
            onScrapeLogin={async () => {
              try {
                await request.post('/products/scrape/login');
                message.info('浏览器已打开，请在淘宝和京东登录后关闭浏览器窗口');
              } catch {
                message.error('打开浏览器失败');
              }
            }}
            onScrapeHistory={() => setScrapeHistoryOpen(true)}
          />
          <BatchImageModal
            visible={imageModalVisible}
            onClose={() => setImageModalVisible(false)}
            imageMatchResults={imageMatchResults}
            setImageMatchResults={setImageMatchResults}
            imageUploading={imageUploading}
            imageBinding={imageBinding}
            aiConfigReady={aiConfigReady}
            aiMatching={aiMatching}
            allProducts={allProducts}
            handleImageUpload={handleImageUpload}
            handleImageBind={handleImageBind}
            handleAIMatch={handleAIMatch}
          />
          <ImportModal
            visible={importVisible}
            onClose={() => setImportVisible(false)}
            uploading={importUploading}
            handleDownloadTemplate={handleDownloadTemplate}
            handleImport={handleImport}
          />
          {batchCategoryModal}
          <CategoryMatchModal
            modal={categoryMatchModal}
            setModal={setCategoryMatchModal}
            loading={categoryMatchLoading}
            categoryHierarchyLabels={categoryHierarchyLabels}
            onConfirm={handleCategoryMatchConfirm}
          />

          <MergeModal
            modal={mergeModal}
            setModal={setMergeModal}
            loading={mergeLoading}
            onConfirm={handleMergeConfirm}
          />

          <ProductStatsRow flattenedData={flattenedData} activeKey={statFilter} onCardClick={handleStatClick} />

          <Table
            data-dev="产品列表 > 表格 | product_table"
            rowSelection={{
              selectedRowKeys,
              onChange: (newKeys) => {
                const prev = new Set(selectedRowKeys);
                const next = new Set(newKeys);
                for (const item of flattenedData) {
                  if (item._rowType !== 'group') continue;
                  const groupKey = item._key;
                  const children = flattenedData.filter(c => c.parent_id === item.id && c._rowType === 'sku');
                  const childKeys = children.map(c => c._key);
                  const wasChecked = prev.has(groupKey);
                  const isChecked = next.has(groupKey);
                  if (!wasChecked && isChecked) {
                    childKeys.forEach(k => next.add(k));
                  } else if (wasChecked && !isChecked) {
                    childKeys.forEach(k => next.delete(k));
                  } else {
                    const allChecked = childKeys.every(k => next.has(k));
                    const anyChecked = childKeys.some(k => next.has(k));
                    if (allChecked && childKeys.length > 0) {
                      next.add(groupKey);
                    } else if (!anyChecked) {
                      next.delete(groupKey);
                    }
                  }
                }
                setSelectedRowKeys([...next]);
              },
            }}
            dataSource={displayData}
            columns={columns}
            rowKey="_key"
            loading={loading}
            rowClassName={(r) => r._rowType === 'group' ? 'anchor-row' : r._rowType === 'sku' ? 'variant-row' : ''}
            pagination={{
              ...pagination, total: filteredFlattenedData.length,
              onChange: (page, pageSize) => setPagination(p => ({ ...p, current: page, pageSize })),
              showSizeChanger: true, showQuickJumper: true,
              pageSizeOptions: ['10', '20', '50', '100'], showTotal: t => `共 ${t} 条`,
            }}
            className="product-table"
            size="small"
            scroll={{ x: 1200 }}
            style={{ background: '#fff', borderRadius: 14 }}
          />
        </div>

        <ProductForm
          open={formModal.open}
          mode={formModal.mode}
          productId={formModal.productId}
          onClose={closeForm}
          onSuccess={handleFormSuccess}
        />

        <QuoteDrawer
          open={quoteDrawerOpen}
          product={quoteProduct}
          suppliers={suppliers}
          onClose={() => setQuoteDrawerOpen(false)}
        />
      </div>

        <ScrapeHistoryModal
          open={scrapeHistoryOpen}
          onClose={() => setScrapeHistoryOpen(false)}
        />
        <ScrapeModal
          open={scrapeModalOpen}
          onClose={() => setScrapeModalOpen(false)}
          onTaskCreated={(taskId, url) => {
            addTask(taskId, url);
            openModal(taskId);
          }}
        />
    </>
  );
}
