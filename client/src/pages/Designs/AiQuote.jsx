import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { generateDesignTitle } from '../../utils/designTitle';
import { Form, Modal, message } from 'antd';
import { useQuickQuoteData } from './hooks/useQuickQuoteData';
import { useQuickQuoteColumns } from './hooks/useQuickQuoteColumns';
import { useVariantSelector } from './hooks/useVariantSelector';
import { useRoomManager } from './hooks/useRoomManager';
import { useQuotePricing } from './hooks/useQuotePricing';
import useQuoteHandlers from './hooks/useQuoteHandlers';
import useQuoteInit from './hooks/useQuoteInit';
import useGroupedDataSource from './hooks/useGroupedDataSource';
import QuoteToolbar from './components/QuoteToolbar';
import QuoteRoomBar from './components/QuoteRoomBar';
import QuoteLeftPanel from './components/QuoteLeftPanel';
import QuoteTableArea from './components/QuoteTableArea';
import VariantSelectionModal from './components/VariantSelectionModal';
import CustomerInfoModal from './components/CustomerInfoModal';
import QuoteModals from './components/QuoteModals';
import QuoteRowMenu from './components/QuoteRowMenu';
import RoomOrderPanel from './components/RoomOrderPanel';
import { ROOM_PRESETS } from './constants';

const AiQuote = () => {
  const [searchParams] = useSearchParams();
  const { id: editDesignId } = useParams();
  const isEditing = !!editDesignId;
  const prefilledCustomerId = searchParams.get('customer_id');
  const editTemplateId = searchParams.get('edit_template');

  const navigate = useNavigate();

  const [dirty, setDirty] = useState(false);
  const [editingTemplateId, setEditingTemplateIdRaw] = useState(null);
  const [editingTemplateName, setEditingTemplateName] = useState('');
  const setEditingTemplateId = (val) => {
    setEditingTemplateIdRaw(val);
    if (!val && editTemplateId) {
      navigate('/designs/ai-quote', { replace: true });
    }
  };

  // 页面加载时清除跳过保存标记，确保自动保存正常工作
  useEffect(() => {
    sessionStorage.removeItem('draft_skip_save');
  }, []);

  // 记住当前编辑的方案 ID
  useEffect(() => {
    if (editDesignId) sessionStorage.setItem('last_ai_quote_design', editDesignId);
  }, [editDesignId]);

  // 智能入口：SPA 切回 / 新标签页 / 客户页跳转
  useEffect(() => {
    if (editDesignId) return;
    // 客户页跳转（带 customer_id）→ 清掉旧记录，留在当前页
    if (prefilledCustomerId) {
      sessionStorage.removeItem('last_ai_quote_design');
      return;
    }
    // 同标签页 SPA 切回 → 跳转上次编辑的方案
    const lastId = sessionStorage.getItem('last_ai_quote_design');
    if (lastId) {
      navigate(`/designs/ai-quote/${lastId}`, { replace: true });
      return;
    }
    // 新标签页 → 清空所有草稿
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        const prefix = `draft_ai_quote_${user.id}_`;
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k?.startsWith(prefix)) localStorage.removeItem(k);
        }
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const customerPromptFiredRef = useRef(false);
  const newQuoteAfterSaveRef = useRef(false);
  const autoPromptParam = searchParams.get('auto_prompt');

  // 客户页入口：扫描所有草稿，有产品则处理
  useEffect(() => {
    if (editDesignId) return;
    if (!prefilledCustomerId && !autoPromptParam) return;

    // 扫描所有草稿，找带产品的
    let foundDesignId = null;  // 数字ID = 旧方案草稿, 'new' = 新建草稿
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        const prefix = `draft_ai_quote_${user.id}_`;
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k?.startsWith(prefix)) continue;
          try {
            if (JSON.parse(localStorage.getItem(k))?.data?.quoteItems?.length > 0) {
              const suffix = k.replace(prefix, '');
              foundDesignId = suffix === 'new' ? 'new' : suffix;
              break;
            }
          } catch {}
        }
      }
    } catch {}

    if (!foundDesignId) return;

    // 旧方案草稿 → 跳转到对应方案页面，带 auto_prompt 参数
    if (foundDesignId !== 'new') {
      const cid = prefilledCustomerId ? `&customer_id=${prefilledCustomerId}` : '';
      navigate(`/designs/ai-quote/${foundDesignId}?auto_prompt=1${cid}`, { replace: true });
      return;
    }

    // 新建草稿 → 当前页弹窗
    if (customerPromptFiredRef.current) return;
    customerPromptFiredRef.current = true;
    const timer = setTimeout(() => {
      Modal.confirm({
        title: '方案未保存',
        content: '检测到未保存的报价方案，是否恢复并保存？',
        okText: '恢复并保存',
        cancelText: '不保存',
        onOk: async () => {
          await handleSave();
          clearAllDraftsAndReset(true);
        },
        onCancel: () => {
          clearAllDraftsAndReset(true);
        },
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // auto_prompt 参数：编辑模式下弹窗提示保存
  useEffect(() => {
    if (!autoPromptParam) return;
    if (!dirty) return;
    const timer = setTimeout(() => {
      Modal.confirm({
        title: '方案修改内容未保存',
        content: '检测到未保存的修改，是否保存后新建报价？',
        okText: '保存并新建',
        cancelText: '不保存',
        onOk: async () => {
          await handleSave();
          const cid = prefilledCustomerId ? `?customer_id=${prefilledCustomerId}` : '';
          clearAllDraftsAndReset(!!prefilledCustomerId);
        },
        onCancel: () => {
          clearAllDraftsAndReset(!!prefilledCustomerId);
        },
      });
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPromptParam, dirty]);

  // "新建方案" 流程中，方案信息弹窗保存完成后跳转到空白页
  useEffect(() => {
    if (!dirty && newQuoteAfterSaveRef.current) {
      newQuoteAfterSaveRef.current = false;
      clearAllDraftsAndReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  // 从模板管理页跳转过来 → 加载模板数据用于编辑
  useEffect(() => {
    if (!editTemplateId) return;
    const templateData = sessionStorage.getItem('edit_template_data');
    if (templateData) {
      try {
        const parsed = JSON.parse(templateData);
        let items = [];
        try { items = typeof parsed.items === 'string' ? JSON.parse(parsed.items) : (parsed.items || []); } catch {}
        if (items.length > 0) {
          setQuoteItems(items.map((item, i) => ({ ...item, key: item.key || `tpl_${i}` })));
          setDirty(true);
          setEditingTemplateId(editTemplateId);
          setEditingTemplateName(parsed.name || '');
        }
      } catch {}
    }
    sessionStorage.removeItem('edit_template_data');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editTemplateId]);

  const clearAllDraftsAndReset = (keepCustomer = false) => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        const prefix = `draft_ai_quote_${user.id}_`;
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const k = sessionStorage.key(i);
          if (k?.startsWith(prefix)) sessionStorage.removeItem(k);
        }
      }
    } catch {}
    sessionStorage.removeItem('last_ai_quote_design');
    const cid = keepCustomer ? prefilledCustomerId : null;
    sessionStorage.setItem('draft_skip_save', '1');
    window.location.replace('/designs/ai-quote' + (cid ? `?customer_id=${cid}` : ''));
  };

  const handleNewQuote = () => {
    if (!dirty) {
      clearAllDraftsAndReset();
      return;
    }
    Modal.confirm({
      title: isEditing ? '方案修改内容未保存' : '方案未保存',
      content: '是否保存后再新建？',
      okText: '保存并新建',
      cancelText: '不保存',
      onOk: async () => {
        // 编辑模式 或 已有客户 → 直接静默保存后跳转
        if (isEditing || prefilledCustomer) {
          const title = generateDesignTitle(prefilledCustomer || {}, 'quote');
          await doSave({ title, customer_id: prefilledCustomer?.id ?? undefined });
          clearAllDraftsAndReset();
          return;
        }
        // 新建且无客户 → 打开方案信息弹窗，填完后自动跳转
        newQuoteAfterSaveRef.current = true;
        saveInfoForm.resetFields();
        saveInfoForm.setFieldsValue({ title: generateDesignTitle({}, 'quote'), customer_id: null, remark: '', shouldExport: false });
        setSaveInfoModalVisible(true);
      },
      onCancel: () => {
        clearAllDraftsAndReset();
      },
    });
  };

  const handleExit = () => {
    if (!dirty) {
      window.history.back();
      return;
    }
    Modal.confirm({
      title: isEditing ? '方案修改内容未保存' : '方案未保存',
      content: '是否保存后再退出？',
      okText: '保存并退出',
      cancelText: '不保存',
      onOk: async () => {
        await handleSave();
        window.history.back();
      },
      onCancel: () => {
        window.history.back();
      },
    });
  };

  const handleExport = async () => {
    if (quoteItems.length === 0) { message.warning('请先添加产品'); return; }
    const belowMinItems = quoteItems.filter(i => !i.is_gift && i.min_sale_price > 0 && (i.unit_price || 0) < i.min_sale_price);
    if (belowMinItems.length > 0) { message.warning(`有 ${belowMinItems.length} 个产品售价低于最低零售价，请调整后再导出`); return; }
    let designId = editDesignId ? Number(editDesignId) : null;
    if (!designId || dirty) {
      const title = generateDesignTitle(prefilledCustomer || {}, 'quote');
      designId = await doSave({ title, customer_id: prefilledCustomer?.id ?? undefined });
      if (!designId) { message.error('保存失败'); return; }
      setDirty(false);
    }
    window.open(`/designs/export-preview/${designId}`, '_blank');
  };

  const [leftMode, setLeftMode] = useState('product');
  const [adjustModalVisible, setAdjustModalVisible] = useState(false);
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [replaceModalVisible, setReplaceModalVisible] = useState(false);
  const [replacingKey, setReplacingKey] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [saveForm] = Form.useForm();
  const [saveInfoModalVisible, setSaveInfoModalVisible] = useState(false);
  const [saveInfoForm] = Form.useForm();

  const [quoteItems, setQuoteItems] = useState([]);
  const [discountPercent, setDiscountPercent] = useState(100);
  const [discountMode, setDiscountMode] = useState('unified');
  const [fees, setFees] = useState([]);
  const [groupBy, setGroupBy] = useState('room'); // 'room' | 'category'
  const [roomFilter, setRoomFilter] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [rooms, setRooms] = useState([...ROOM_PRESETS]);
  const [roomSortOrder, setRoomSortOrder] = useState([]);
  const [installFeeMode, setInstallFeeMode] = useState('off'); // 'off' | 'embedded' | 'independent'

  const [customerModalVisible, setCustomerModalVisible] = useState(false);
  const [pendingProduct, setPendingProduct] = useState(null);
  const [variantModalVisible, setVariantModalVisible] = useState(false);
  const [dragOverRight, setDragOverRight] = useState(false);
  const [dupConfirm, setDupConfirm] = useState(null); // { title, existingId, customerId, shouldExport }

  const {
    brands, templates, loading,
    searchKeyword, setSearchKeyword,
    filterCat, setFilterCat,
    filterBrand, setFilterBrand,
    leafCategories, filteredProducts,
    refreshTemplates,
  } = useQuickQuoteData();

  const {
    variantOptions, variantLoading,
    selectedVariantAttrs, setSelectedVariantAttrs,
    variantAttrGroups, matchedVariant,
    fetchVariants,
  } = useVariantSelector();

  const { currentRoom, setCurrentRoom, getRoomList } = useRoomManager();

  // 已添加产品的房间列表（去重，保持添加顺序）
  const addedRooms = useMemo(() => {
    const seen = new Set();
    const rooms = [];
    quoteItems.forEach(i => {
      const r = i.room || '未分配';
      if (!seen.has(r)) { seen.add(r); rooms.push(r); }
    });
    return rooms;
  }, [quoteItems]);

  // 同步排序：新房间自动追加到排序列表末尾
  const effectiveRoomOrder = useMemo(() => {
    const ordered = [...roomSortOrder];
    addedRooms.forEach(r => {
      if (!ordered.includes(r)) ordered.push(r);
    });
    return ordered.filter(r => addedRooms.includes(r));
  }, [addedRooms, roomSortOrder]);

  const roomList = useMemo(() => {
    const fromItems = getRoomList(quoteItems);
    const all = new Set([...rooms, ...fromItems]);
    // 按 rooms 数组顺序排列（房间管理的基础顺序），不在 rooms 中的追加到末尾
    const sorted = [...all].sort((a, b) => {
      const ia = rooms.indexOf(a);
      const ib = rooms.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return sorted;
  }, [quoteItems, getRoomList, rooms]);

  const { hardwareSubtotal, giftItems, installTotal, feeTotal, discountedHardware, finalTotal } =
    useQuotePricing(quoteItems, fees, discountPercent, discountMode, installFeeMode);

  const { prefilledCustomer, setPrefilledCustomer, customerOptions, designMeta } = useQuoteInit({
    editDesignId, prefilledCustomerId,
    setQuoteItems, setFees, setDiscountPercent, setDiscountMode, setRooms, setRoomSortOrder,
    quoteItems, fees, discountPercent, discountMode, rooms, roomSortOrder,
    setDirty,
    dirty,
  });

  // --- Handlers (extracted to useQuoteHandlers) ---

  const {
    addProductToQuote, handleAddProduct,
    handleQuantityChange, handleDeleteItem,
    handleUnitPriceChange, handleToggleGift,
    handleReplaceItem, doReplace, doReplaceWithVariant,
    handleAddFee, handleApplyTemplate,
    doSave, handleSave, doSaveAndFinish,
    handleMoveRoom, handleSaveWithInfo, handleSaveAsTemplate,
    handleAdjustPrice, handleItemDiscountChange,
    saving,
  } = useQuoteHandlers({
    quoteItems, setQuoteItems, fees, setFees,
    discountPercent, discountMode,
    currentRoom, brands, isEditing, editDesignId,
    prefilledCustomer,
    finalTotal, hardwareSubtotal,
    rooms, roomSortOrder,
    refreshTemplates,
    setReplaceModalVisible, setReplacingKey, replacingKey,
    setSaveModalVisible, setSaveInfoModalVisible,
    setAdjustModalVisible, setDupConfirm,
    setVariantModalVisible, setPendingProduct, fetchVariants,
    saveInfoForm, saveForm,
    generateDesignTitle,
    editingTemplateId, setEditingTemplateId,
    dirty,
    setDirty,
  });

  const groupedDataSource = useGroupedDataSource({
    quoteItems, fees, hardwareSubtotal, roomFilter, categoryFilter, roomSortOrder: effectiveRoomOrder, installFeeMode, groupBy,
  });

  const { columns, columnControlUI } = useQuickQuoteColumns({
    handleQuantityChange,
    handleDeleteItem,
    handleReplaceItem,
    handleToggleGift,
    handleUnitPriceChange,
    handleItemDiscountChange,
    discountMode,
    brands,
    installFeeMode,
    groupBy,
  });

  // 房间改名 → 同步已分配该房间的所有产品
  const handleRoomRename = (oldName, newName) => {
    setDirty(true);
    setQuoteItems(prev => prev.map(item =>
      item.room === oldName ? { ...item, room: newName } : item
    ));
  };

  // 房间删除 → 该房间的产品移到"未分配"
  const handleRoomDelete = (name) => {
    setDirty(true);
    setQuoteItems(prev => prev.map(item =>
      item.room === name ? { ...item, room: '' } : item
    ));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }} data-dev="智能报价 | ai_quote">
      {/* 层1：全局层 */}
      <QuoteToolbar
        onSaveAsTemplate={() => setSaveModalVisible(true)}
        onExit={handleExit}
        onNewQuote={handleNewQuote}
        prefilledCustomer={prefilledCustomer}
        onCustomerClick={() => setCustomerModalVisible(true)}
      />

      {/* 层2+3+4：主工作区 */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* 层2：输入层 */}
        <QuoteLeftPanel
          leftMode={leftMode} setLeftMode={setLeftMode}
          templates={templates} handleApplyTemplate={handleApplyTemplate}
          searchKeyword={searchKeyword} setSearchKeyword={setSearchKeyword}
          filterCat={filterCat} setFilterCat={setFilterCat}
          filterBrand={filterBrand} setFilterBrand={setFilterBrand}
          filteredProducts={filteredProducts} leafCategories={leafCategories} brands={brands}
          handleAddProduct={handleAddProduct} setDetailProduct={setDetailProduct}
          quoteItems={quoteItems} loading={loading}
          roomSortOrder={effectiveRoomOrder}
          onRoomReorder={setRoomSortOrder}
        />

        {/* 层3+4：制表层 + 定价+输出层 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#fff' }}>
          {/* 层3：房间过滤（表格顶部标签行） */}
          <QuoteRoomBar
            groupBy={groupBy}
            onGroupByChange={(val) => {
              setGroupBy(val);
              // 切换分组时清除筛选状态
              setRoomFilter(null);
              setCategoryFilter(null);
            }}
            roomFilter={roomFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            currentRoom={currentRoom}
            roomList={roomList}
            rooms={rooms}
            setRooms={setRooms}
            quoteItems={quoteItems}
            onRoomChange={(rf, cr) => { setRoomFilter(rf); setCurrentRoom(cr); }}
            onRoomRename={handleRoomRename}
            onRoomDelete={handleRoomDelete}
          />

          {/* 层3+4：报价表格 + 定价配置 + 汇总 */}
          <QuoteTableArea
            quoteItems={quoteItems} groupedDataSource={groupedDataSource} columns={columns} columnControlUI={columnControlUI} fees={fees}
            discountMode={discountMode} discountPercent={discountPercent}
            hardwareSubtotal={hardwareSubtotal} discountedHardware={discountedHardware}
            installTotal={installTotal} feeTotal={feeTotal} giftItems={giftItems} finalTotal={finalTotal} saving={saving}
            installFeeMode={installFeeMode}
            setInstallFeeMode={setInstallFeeMode}
            setAdjustModalVisible={setAdjustModalVisible}
            dragOverRight={dragOverRight} setDragOverRight={setDragOverRight}
            handleAddProduct={handleAddProduct} handleSave={handleSave}
            onExport={handleExport}
            onAddFee={handleAddFee}
          />
        </div>
      </div>

      <QuoteModals
        adjustModalVisible={adjustModalVisible} setAdjustModalVisible={setAdjustModalVisible}
        handleAdjustPrice={handleAdjustPrice}
        discountMode={discountMode} setDiscountMode={setDiscountMode}
        discountPercent={discountPercent} setDiscountPercent={setDiscountPercent}
        hardwareSubtotal={hardwareSubtotal} discountedHardware={discountedHardware}
        quoteItems={quoteItems}
        saveModalVisible={saveModalVisible} setSaveModalVisible={setSaveModalVisible}
        handleSaveAsTemplate={handleSaveAsTemplate}
        saveForm={saveForm}
        editingTemplateId={editingTemplateId} editingTemplateName={editingTemplateName}
        finalTotal={finalTotal}
        detailProduct={detailProduct} setDetailProduct={setDetailProduct}
        brands={brands}
        replaceModalVisible={replaceModalVisible} setReplaceModalVisible={setReplaceModalVisible}
        searchKeyword={searchKeyword} setSearchKeyword={setSearchKeyword}
        filterCat={filterCat} setFilterCat={setFilterCat}
        filterBrand={filterBrand} setFilterBrand={setFilterBrand}
        filteredProducts={filteredProducts}
        leafCategories={leafCategories}
        loading={loading}
        doReplace={doReplace}
        saveInfoModalVisible={saveInfoModalVisible} setSaveInfoModalVisible={setSaveInfoModalVisible}
        handleSaveWithInfo={handleSaveWithInfo}
        saveInfoForm={saveInfoForm}
        customerOptions={customerOptions}
        dupConfirm={dupConfirm} setDupConfirm={setDupConfirm}
        saving={saving} doSave={doSave}
      />

      {/* Variant Selection Modal */}
      <VariantSelectionModal
        visible={variantModalVisible}
        onCancel={() => { setVariantModalVisible(false); setPendingProduct(null); setReplacingKey(null); setSelectedVariantAttrs({}); }}
        variantLoading={variantLoading}
        variantOptions={variantOptions}
        pendingProduct={pendingProduct}
        matchedVariant={matchedVariant}
        selectedVariantAttrs={selectedVariantAttrs}
        onSelectAttr={(key, val) => setSelectedVariantAttrs(prev => ({ ...prev, [key]: prev[key] === val ? undefined : val }))}
        variantAttrGroups={variantAttrGroups}
        onConfirm={(matchedVariant, label) => {
          if (replacingKey) {
            // 替换模式：选择了子体 SKU 后执行替换
            doReplaceWithVariant(matchedVariant);
          } else {
            // 添加模式：选择了子体 SKU 后加入报价
            addProductToQuote({
              ...matchedVariant,
              name: `${pendingProduct?.name || matchedVariant.name}`,
              brand_name: matchedVariant.brand_name || pendingProduct?.brand_name || '',
              category_name: matchedVariant.category_name || pendingProduct?.category_name || '',
              variant_attrs: matchedVariant.variant_attrs,
              min_sale_price: matchedVariant.min_sale_price || pendingProduct?.min_sale_price || 0,
              cost_price: matchedVariant.cost_price || pendingProduct?.cost_price || 0,
            });
            setVariantModalVisible(false);
            setPendingProduct(null);
          }
          setSelectedVariantAttrs({});
        }}
      />


      <CustomerInfoModal
        visible={customerModalVisible}
        customerId={prefilledCustomer?.id}
        onClose={() => setCustomerModalVisible(false)}
      />
      <QuoteRowMenu
        quoteItems={quoteItems}
        roomList={roomList}
        onReplace={handleReplaceItem}
        onToggleGift={handleToggleGift}
        onDelete={handleDeleteItem}
        onMoveRoom={handleMoveRoom}
      />
    </div>
  );
};

export default AiQuote;
