import { useState, useCallback } from 'react';

export default function useRenovationForm(initialData) {
  const [mode, setMode] = useState(initialData?.mode || '半包');
  const [items, setItems] = useState(initialData?.items || []);
  const [fees, setFees] = useState(initialData?.fees || []);
  const [area, setArea] = useState(initialData?.area || 0);
  const [packageId, setPackageId] = useState(initialData?.package_id || null);

  const addItem = useCallback((category = '', roomId = null) => {
    setItems(prev => [...prev, {
      id: Date.now(),
      category,
      room_id: roomId,
      sort_order: prev.length,
      name: '',
      unit: '㎡',
      quantity: 0,
      spec_name: '',
      sale_unit_price: 0,
      cost_unit_price: 0,
      material_brand_model: '',
      craft_requirement: '',
      calc_method: 'manual',
      is_material: 0,
    }]);
  }, []);

  const addItemFromTemplate = useCallback((template, roomId = null) => {
    const defaultSpec = template.specs?.find(s => s.is_default) || template.specs?.[0] || {};
    setItems(prev => [...prev, {
      id: Date.now(),
      template_id: template.id,
      category: template.category,
      room_id: roomId,
      sort_order: prev.length,
      name: template.name,
      unit: template.unit || '㎡',
      quantity: 0,
      spec_name: defaultSpec.spec_name || '',
      sale_unit_price: defaultSpec.sale_price || 0,
      cost_unit_price: defaultSpec.cost_price || 0,
      material_brand_model: '',
      craft_requirement: '',
      calc_method: template.calc_method || 'manual',
      is_material: 0,
    }]);
  }, []);

  const addMaterialItem = useCallback((category = '') => {
    setItems(prev => [...prev, {
      id: Date.now(),
      category,
      sort_order: prev.length,
      name: '',
      unit: '项',
      quantity: 1,
      spec_name: '',
      sale_unit_price: 0,
      cost_unit_price: 0,
      material_brand_model: '',
      craft_requirement: '',
      calc_method: 'manual',
      is_material: 1,
    }]);
  }, []);

  const removeItem = useCallback((id) => { setItems(prev => prev.filter(i => i.id !== id)); }, []);

  const updateItem = useCallback((id, field, value) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i));
  }, []);

  const addFee = useCallback(() => {
    setFees(prev => [...prev, { fee_name: '', fee_type: 'fixed', fee_value: 0, applies_to: '总计' }]);
  }, []);

  const updateFee = useCallback((idx, field, value) => {
    setFees(prev => prev.map((f, i) => i === idx ? { ...f, [field]: value } : f));
  }, []);

  const removeFee = useCallback((idx) => { setFees(prev => prev.filter((_, i) => i !== idx)); }, []);

  const calcSubtotal = useCallback(() => {
    return items.reduce((sum, item) => sum + (item.quantity || 0) * (item.sale_unit_price || 0), 0);
  }, [items]);

  const calcCost = useCallback(() => {
    return items.reduce((sum, item) => sum + (item.quantity || 0) * (item.cost_unit_price || 0), 0);
  }, [items]);

  const calcTotal = useCallback(() => {
    let subtotal = calcSubtotal();
    let total = subtotal;
    fees.forEach(f => {
      if (f.fee_type === 'fixed') total += parseFloat(f.fee_value || 0);
      else total += subtotal * parseFloat(f.fee_value || 0) / 100;
    });
    return total;
  }, [calcSubtotal, fees]);

  const resetForm = useCallback((data) => {
    setMode(data?.mode || '半包');
    setItems(data?.items || []);
    setFees(data?.fees || []);
    setArea(data?.area || 0);
    setPackageId(data?.package_id || null);
  }, []);

  const loadTemplateItems = useCallback((templateItems) => {
    if (!templateItems || templateItems.length === 0) return;
    const newItems = templateItems.map((ti, idx) => ({
      id: Date.now() + idx,
      category: ti.category || '',
      sort_order: ti.sort_order || idx,
      name: ti.name || '',
      unit: ti.unit || '项',
      quantity: 1,
      spec_name: ti.spec_name || '',
      sale_unit_price: ti.sale_price || 0,
      cost_unit_price: ti.cost_price || 0,
      material_brand_model: ti.brand || '',
      craft_requirement: ti.craft || '',
      calc_method: ti.calc_method || 'manual',
      is_material: ti.is_material ? 1 : 0,
    }));
    setItems(newItems);
  }, []);

  const getFormData = useCallback(() => ({
    mode, items, fees, area, package_id: packageId, total_amount: calcTotal(),
  }), [mode, items, fees, area, packageId, calcTotal]);

  return {
    mode, setMode,
    items, addItem, addItemFromTemplate, addMaterialItem, removeItem, updateItem,
    fees, addFee, updateFee, removeFee,
    area, setArea,
    packageId, setPackageId,
    calcSubtotal, calcCost, calcTotal,
    resetForm, getFormData, loadTemplateItems,
  };
}
