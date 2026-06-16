import React, { useState } from 'react';
import { message, Modal, notification, Button } from 'antd';
import request from '../../../utils/request';

export default function useQuoteHandlers({
  // Data
  quoteItems, setQuoteItems, fees, setFees,
  discountPercent, discountMode,
  // Context
  currentRoom, brands, isEditing, editDesignId,
  prefilledCustomer,
  // Pricing (for save payload)
  finalTotal, hardwareSubtotal,
  // Rooms
  rooms, roomSortOrder,
  // Template
  refreshTemplates,
  // Modal controls
  setReplaceModalVisible, setReplacingKey, replacingKey,
  setSaveModalVisible, setSaveInfoModalVisible,
  setAdjustModalVisible, setDupConfirm,
  setVariantModalVisible, setPendingProduct, fetchVariants,
  // Form refs
  saveInfoForm, saveForm,
  // Callbacks
  generateDesignTitle,
  // Template editing
  editingTemplateId,
  setEditingTemplateId,
  // Dirty
  dirty,
  setDirty,
}) {
  const [saving, setSaving] = useState(false);

  // --- Handlers ---

  const addProductToQuote = (product) => {
    setDirty(true);
    const room = currentRoom || '';
    const existingSameRoom = quoteItems.find(item => item.id === product.id && item.room === room);
    if (existingSameRoom) {
      setQuoteItems(prev =>
        prev.map(item =>
          item.id === product.id && item.room === room ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setQuoteItems(prev => [
        ...prev,
        {
          ...product,
          unit_price: product.sale_price || product.retail_price || 0,
          cost_price: product.cost_price || 0,
          brand_name: product.brand_name || brands.find(b => b.id === product.brand_id)?.name || '',
          quantity: 1,
          room,
          is_gift: false,
          key: `prod_${product.id}_${Date.now()}`,
        },
      ]);
    }
  };

  const handleAddProduct = (product) => {
    if (product.variant_count > 0 || product.parent_id) {
      const groupId = product.parent_id || product.id;
      setPendingProduct(product);
      setVariantModalVisible(true);
      fetchVariants(groupId);
      return;
    }
    addProductToQuote(product);
  };

  function handleQuantityChange(key, value) {
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => item.key === key ? { ...item, quantity: value || 1 } : item)
    );
  }

  function handleDeleteItem(key) {
    setDirty(true);
    if (fees.find(f => `fee_${f.key}` === key)) {
      setFees(prev => prev.filter(f => `fee_${f.key}` !== key));
      message.success('费用已删除');
      return;
    }
    setQuoteItems(prev => prev.filter(item => item.key !== key));
    message.success('已删除');
  }

  const handleMoveRoom = (key, targetRoom) => {
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => item.key === key ? { ...item, room: targetRoom } : item)
    );
    message.success(`已移至「${targetRoom || '未分配'}」`);
  };

  const handleUnitPriceChange = (key, value) => {
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => {
        if (item.key !== key) return item;
        const min = item.min_sale_price || 0;
        if (value != null && min > 0 && value < min) {
          message.warning(`售价低于最低零售价 ¥${min.toFixed(2)}，将无法生成方案`);
        }
        return { ...item, unit_price: value ?? (item.sale_price || item.retail_price || 0) };
      })
    );
  };

  const handleToggleGift = (key) => {
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => item.key === key ? {
        ...item,
        is_gift: !item.is_gift,
        unit_price: item.is_gift ? (item.sale_price || item.retail_price || 0) : 0,
      } : item)
    );
  };

  const handleReplaceItem = (key) => {
    setReplacingKey(key);
    setReplaceModalVisible(true);
  };

  const doReplace = (newProduct) => {
    if (!replacingKey) return;
    // 如果产品有子体 SKU，弹出变体选择窗口
    if (newProduct.variant_count > 0 || newProduct.parent_id) {
      const groupId = newProduct.parent_id || newProduct.id;
      setPendingProduct(newProduct);
      setReplaceModalVisible(false); // 关闭替换弹窗
      setVariantModalVisible(true);   // 打开变体选择窗口
      fetchVariants(groupId);
      return;
    }
    // 无变体产品直接替换
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => item.key === replacingKey ? {
        ...item,
        id: newProduct.id,
        name: newProduct.name,
        model: newProduct.model,
        image_path: newProduct.image_path,
        category_name: newProduct.category_name,
        brand_name: newProduct.brand_name || brands.find(b => b.id === newProduct.brand_id)?.name || '',
        retail_price: newProduct.retail_price || 0,
        cost_price: newProduct.cost_price || 0,
        sale_price: newProduct.sale_price || 0,
        unit_price: newProduct.sale_price || newProduct.retail_price || 0,
        variant_attrs: newProduct.variant_attrs,
        min_sale_price: newProduct.min_sale_price || 0,
        key: `prod_${newProduct.id}_${Date.now()}`,
      } : item)
    );
    setReplaceModalVisible(false);
    setReplacingKey(null);
    message.success('产品已替换');
  };

  // 替换模式下的变体确认：选择子体 SKU 后执行替换
  const doReplaceWithVariant = (matchedVariant) => {
    if (!replacingKey) return;
    setDirty(true);
    setQuoteItems(prev =>
      prev.map(item => item.key === replacingKey ? {
        ...item,
        id: matchedVariant.id,
        name: matchedVariant.name,
        model: matchedVariant.model || '',
        image_path: matchedVariant.image_path || '',
        category_name: matchedVariant.category_name || '',
        brand_name: matchedVariant.brand_name || brands.find(b => b.id === matchedVariant.brand_id)?.name || '',
        retail_price: matchedVariant.retail_price || 0,
        cost_price: matchedVariant.cost_price || 0,
        sale_price: matchedVariant.sale_price || 0,
        unit_price: matchedVariant.sale_price || matchedVariant.retail_price || 0,
        variant_attrs: matchedVariant.variant_attrs || {},
        min_sale_price: matchedVariant.min_sale_price || 0,
        key: `prod_${matchedVariant.id}_${Date.now()}`,
      } : item)
    );
    setReplacingKey(null);
    setPendingProduct(null);
    setVariantModalVisible(false);
    message.success('产品已替换');
  };

  const handleAddFee = (name, type, value) => {
    if (!name?.trim()) return;
    setDirty(true);
    setFees(prev => [...prev, {
      key: Date.now(),
      fee_name: name.trim(),
      fee_type: type || 'fixed',
      fee_value: value || 0,
    }]);
    message.success('费用已添加');
  };

  // --- Template ---

  const handleApplyTemplate = (template) => {
    let items;
    try {
      items = typeof template.items === 'string' ? JSON.parse(template.items) : template.items;
    } catch { items = []; }
    if (!items || items.length === 0) { message.warning('模板无产品数据'); return; }
    setDirty(true);
    Modal.confirm({
      title: '应用模板',
      content: `模板「${template.name}」将替换当前所有报价项目，是否继续？`,
      okText: '确认应用',
      cancelText: '取消',
      onOk: () => {
        setQuoteItems(items.map((p, i) => ({ ...p, key: `tpl_${Date.now()}_${i}`, is_gift: p.is_gift || false, room: p.room || '' })));
        message.success(`已应用模板「${template.name}」`);
      },
    });
  };

  // --- Save ---

  const doSave = async ({ title, customer_id }) => {
    setSaving(true);
    try {
      const payload = {
        items: JSON.stringify(quoteItems.map(({ key, ...rest }) => rest)),
        total_price: finalTotal,
        cost_price: quoteItems.reduce((s, i) => s + ((i.cost_price || 0) * i.quantity), 0),
        profit_price: finalTotal - quoteItems.reduce((s, i) => s + ((i.cost_price || 0) * i.quantity), 0),
        quote_fees: fees.map(({ key, ...rest }) => rest),
        discount_percent: discountPercent,
        discount_mode: discountMode,
        rooms,
        roomSortOrder,
        design_type: 'quote',
      };
      // 只传明确提供的字段，避免 undefined 覆盖原值
      if (title !== undefined) payload.title = title;
      if (customer_id !== undefined) payload.customer_id = customer_id || null;
      if (!isEditing) payload.status = '初稿';
      const res = isEditing
        ? await request.put(`/designs/${editDesignId}`, payload)
        : await request.post('/designs', payload);
      setSaving(false);
      setDirty(false);
      return res?.data?.id || (isEditing ? parseInt(editDesignId) : null);
    } catch {
      message.error('保存失败');
      setSaving(false);
      return null;
    }
  };

  const handleSave = async () => {
    if (quoteItems.length === 0) { message.warning('请先添加产品'); return; }
    const belowMinItems = quoteItems.filter(i => !i.is_gift && i.min_sale_price > 0 && (i.unit_price || 0) < i.min_sale_price);
    if (belowMinItems.length > 0) {
      message.warning(`有 ${belowMinItems.length} 个产品售价低于最低零售价，请调整后再生成方案`);
      return;
    }
    await doSaveAndFinish();
  };

  const doSaveAndFinish = async () => {
    // 编辑模式：直接保存，保留原标题和原客户
    if (isEditing) {
      const designId = await doSave({ customer_id: prefilledCustomer?.id ?? undefined });
      if (designId) {
        setDirty(false);
        notification.success({
          message: '方案已保存',
          description: '是否立即导出报价方案？',
          btn: React.createElement(Button, { size: 'small', type: 'primary', onClick: () => window.open(`/designs/export-preview/${designId}`, '_blank') }, '导出报价方案'),
          duration: 5,
        });
      }
      return;
    }
    // 新建模式
    if (prefilledCustomer) {
      const title = generateDesignTitle(prefilledCustomer, 'quote');
      // 检查同客户下是否有同名方案
      try {
        const checkRes = await request.get('/designs', { params: { customer_id: prefilledCustomer.id, limit: 100 } });
        const existing = (checkRes.data?.list || []).find(d => d.title === title);
        if (existing) {
          Modal.confirm({
            title: '方案名称重复',
            content: `该客户已有同名方案「${title}」，是否继续保存？`,
            okText: '继续保存',
            cancelText: '取消',
            onOk: async () => {
              const designId = await doSave({ title, customer_id: prefilledCustomer.id });
              if (designId) {
                setDirty(false);
                message.success('方案已保存');
                notification.success({
                  message: '方案已保存',
                  description: '是否立即导出报价方案？',
                  btn: React.createElement(Button, { size: 'small', type: 'primary', onClick: () => window.open(`/designs/export-preview/${designId}`, '_blank') }, '导出报价方案'),
                  duration: 5,
                });
              }
            },
          });
          return;
        }
      } catch { console.error('模板项解析失败'); }
      const designId = await doSave({ title, customer_id: prefilledCustomer.id });
      if (designId) {
        setDirty(false);
        notification.success({
          message: '方案已保存',
          description: '是否立即导出报价方案？',
          btn: React.createElement(Button, { size: 'small', type: 'primary', onClick: () => window.open(`/designs/export-preview/${designId}`, '_blank') }, '导出报价方案'),
          duration: 5,
        });
      }
    } else {
      saveInfoForm.resetFields();
      saveInfoForm.setFieldsValue({ title: generateDesignTitle({}, 'quote'), customer_id: null, remark: '', shouldExport: false });
      setSaveInfoModalVisible(true);
    }
  };

  const handleSaveWithInfo = async () => {
    try {
      const values = await saveInfoForm.validateFields();
      const title = values.title || generateDesignTitle({}, 'quote');
      const customerId = values.customer_id || null;
      // 检查同客户下是否有同名方案
      if (customerId && !isEditing) {
        try {
          const checkRes = await request.get('/designs', { params: { customer_id: customerId, limit: 100 } });
          const existing = (checkRes.data?.list || []).find(d => d.title === title);
          if (existing) {
            setDupConfirm({ title, existingId: existing.id, customerId, shouldExport: values.shouldExport });
            return;
          }
        } catch { console.error('重复检查失败'); }
      }
      const designId = await doSave({ title, customer_id: customerId });
      if (!designId) return;
      setDirty(false);
      if (values.shouldExport) {
        setSaveInfoModalVisible(false);
        window.open('/designs/export-preview/' + designId, '_blank');
      } else {
        message.success('方案已保存');
        setSaveInfoModalVisible(false);
        notification.success({
          message: '方案已保存',
          description: '是否立即导出报价方案？',
          btn: React.createElement(Button, { size: 'small', type: 'primary', onClick: () => window.open(`/designs/export-preview/${designId}`, '_blank') }, '导出报价方案'),
          duration: 5,
        });
      }
    } catch {
      // validation failed
    }
  };

  const handleSaveAsTemplate = async (form) => {
    if (quoteItems.length === 0) { message.warning('请先添加产品'); return false; }
    try {
      const values = await form.validateFields();
      const payload = {
        name: values.name,
        type: 'quote',
        items: JSON.stringify(quoteItems.map(({ key, ...rest }) => rest)),
        product_count: quoteItems.length,
        total_price: finalTotal,
      };
      let res;
      if (editingTemplateId) {
        res = await request.put(`/design-templates/${editingTemplateId}`, payload);
        setEditingTemplateId(null);
      } else {
        res = await request.post('/design-templates', payload);
      }
      if (res?.code !== 200) {
        message.error(res?.message || '保存失败');
        return false;
      }
      message.success(editingTemplateId ? '模板已更新' : '模板已保存（已自动脱敏）');
      form.resetFields();
      await refreshTemplates();
      return true;
    } catch (e) {
      console.error('保存模板失败:', e);
      message.error(e?.response?.data?.message || e?.message || '保存失败');
      return false;
    }
  };

  const handleAdjustPrice = () => {
    setDirty(true);
    if (discountMode === 'unified') {
      setQuoteItems(prev => prev.map(item => {
        if (item.is_gift) return item;
        const basePrice = item.unit_price || item.retail_price || 0;
        const newPrice = parseFloat((basePrice * discountPercent / 100).toFixed(2));
        const min = item.min_sale_price || 0;
        return { ...item, unit_price: min > 0 && newPrice < min ? min : newPrice };
      }));
    }
    setAdjustModalVisible(false);
    message.success(discountMode === 'unified' ? (discountPercent === 100 ? '价格已重置' : `已应用 ${discountPercent}% 折扣`) : '单独折扣模式已生效');
  };

  const handleItemDiscountChange = (key, value) => {
    setDirty(true);
    setQuoteItems(prev => prev.map(item => item.key === key ? { ...item, item_discount: value != null ? value : 100 } : item));
  };

  return {
    addProductToQuote, handleAddProduct,
    handleQuantityChange, handleDeleteItem,
    handleMoveRoom,
    handleUnitPriceChange, handleToggleGift,
    handleReplaceItem, doReplace, doReplaceWithVariant,
    handleAddFee, handleApplyTemplate,
    doSave, handleSave, doSaveAndFinish,
    handleSaveWithInfo, handleSaveAsTemplate,
    handleAdjustPrice, handleItemDiscountChange,
    saving, setSaving,
  };
}
