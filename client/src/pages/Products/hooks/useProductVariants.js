import { useState, useMemo } from 'react';
import { message } from 'antd';

export const PRESET_UNITS = ['个', '套', '米', '台', '件', '组', '卷', '箱'];

const DEFAULT_SPEC_VALUES = {
  '颜色': ['白色', '灰色', '金色'],
  '按键数量': ['一开', '二开', '三开', '四开'],
};

export function useProductVariants() {
  const [presetSpecTypes, setPresetSpecTypes] = useState(() => {
    try {
      const saved = localStorage.getItem('presetSpecTypes');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['颜色', '按键数量', '型号'];
  });
  const [editingPresets, setEditingPresets] = useState(false);
  const [newPreset, setNewPreset] = useState('');

  const savePresets = (list) => {
    setPresetSpecTypes(list);
    localStorage.setItem('presetSpecTypes', JSON.stringify(list));
  };

  const addPreset = () => {
    const name = newPreset.trim();
    if (!name || presetSpecTypes.includes(name)) return;
    savePresets([...presetSpecTypes, name]);
    setNewPreset('');
  };

  const removePreset = (name) => {
    savePresets(presetSpecTypes.filter(t => t !== name));
    setSelectedSpecTypes(prev => prev.filter(t => t !== name));
    setSpecTypeValues(prev => { const n = { ...prev }; delete n[name]; return n; });
  };

  const [hasVariants, setHasVariants] = useState(false);
  const [selectedSpecTypes, setSelectedSpecTypes] = useState([]);
  const [specTypeValues, setSpecTypeValues] = useState({});
  const [variantDetails, setVariantDetails] = useState({});
  const [variantIdMap, setVariantIdMap] = useState({});
  const [newSpecTypeName, setNewSpecTypeName] = useState('');
  const [newValueInputs, setNewValueInputs] = useState({});
  const [showSkuCode, setShowSkuCode] = useState(false);

  const toggleSpecType = (type) => {
    const exists = selectedSpecTypes.includes(type);
    if (exists) {
      setSelectedSpecTypes(prev => prev.filter(t => t !== type));
      setSpecTypeValues(prev => { const n = { ...prev }; delete n[type]; return n; });
    } else {
      setSelectedSpecTypes(prev => [...prev, type]);
      setSpecTypeValues(prev => ({ ...prev, [type]: DEFAULT_SPEC_VALUES[type] || [] }));
    }
  };

  const removeSpecType = (type) => {
    setSelectedSpecTypes(prev => prev.filter(t => t !== type));
    setSpecTypeValues(prev => { const n = { ...prev }; delete n[type]; return n; });
  };

  const addCustomSpecType = () => {
    const name = newSpecTypeName.trim();
    if (!name || selectedSpecTypes.includes(name)) return;
    setSelectedSpecTypes(prev => [...prev, name]);
    setSpecTypeValues(prev => ({ ...prev, [name]: [] }));
    setNewSpecTypeName('');
  };

  const addSpecValue = (type) => {
    const val = (newValueInputs[type] || '').trim();
    if (!val || (specTypeValues[type] || []).includes(val)) return;
    setSpecTypeValues(prev => ({ ...prev, [type]: [...(prev[type] || []), val] }));
    setNewValueInputs(prev => ({ ...prev, [type]: '' }));
  };

  const removeSpecValue = (type, val) => {
    setSpecTypeValues(prev => ({ ...prev, [type]: (prev[type] || []).filter(v => v !== val) }));
  };

  const updateVariantDetail = (label, field, value) => {
    setVariantDetails(prev => ({ ...prev, [label]: { ...prev[label], [field]: value } }));
  };

  const [batchValues, setBatchValues] = useState({});
  const [batchFilters, setBatchFilters] = useState([]);

  const resetBatchState = () => {
    setBatchValues({});
    setBatchFilters([]);
  };

  const addBatchFilter = () => setBatchFilters(prev => [...prev, { type: '', value: '' }]);
  const removeBatchFilter = (idx) => setBatchFilters(prev => prev.filter((_, i) => i !== idx));
  const updateBatchFilter = (idx, field, val) => {
    setBatchFilters(prev => prev.map((f, i) => i === idx ? { ...f, [field]: val, ...(field === 'type' ? { value: '' } : {}) } : f));
  };

  const variantCombinations = useMemo(() => {
    const types = selectedSpecTypes.filter(k => (specTypeValues[k] || []).length > 0);
    if (types.length === 0) return [];
    const cartesian = (arrays) => {
      if (arrays.length === 0) return [[]];
      const [first, ...rest] = arrays;
      const restProduct = cartesian(rest);
      return first.flatMap(val => restProduct.map(r => [val, ...r]));
    };
    const valueArrays = types.map(t => specTypeValues[t] || []);
    if (valueArrays.some(a => a.length === 0)) return [];
    const combos = cartesian(valueArrays);
    return combos.map((vals, idx) => {
      const label = vals.join('/');
      const attrs = {};
      types.forEach((t, i) => { attrs[t] = vals[i]; });
      const detail = variantDetails[label] || {};
      return { key: idx, label, variant_attrs: attrs, ...detail };
    });
  }, [selectedSpecTypes, specTypeValues, variantDetails]);

  const applyBatchSetting = () => {
    const activeFilters = batchFilters.filter(f => f.type && f.value);
    const targets = activeFilters.length === 0
      ? variantCombinations
      : variantCombinations.filter(c => activeFilters.every(f => c.variant_attrs[f.type] === f.value));
    const updates = {};
    targets.forEach(c => {
      updates[c.label] = { ...variantDetails[c.label] };
      if (batchValues.sale_price != null) updates[c.label].sale_price = batchValues.sale_price;
      if (batchValues.cost_price != null) updates[c.label].cost_price = batchValues.cost_price;
      if (batchValues.retail_price != null) updates[c.label].retail_price = batchValues.retail_price;
      if (batchValues.min_sale_price != null) updates[c.label].min_sale_price = batchValues.min_sale_price;
      if (batchValues.install_price != null) updates[c.label].install_price = batchValues.install_price;
    });
    setVariantDetails(prev => ({ ...prev, ...updates }));
    message.success(`已批量应用到 ${targets.length} 个 SKU`);
  };

  const updateBatchValue = (field, value) => {
    setBatchValues(prev => ({ ...prev, [field]: value }));
  };

  return {
    presetSpecTypes, editingPresets, setEditingPresets, newPreset, setNewPreset,
    addPreset, removePreset,
    hasVariants, setHasVariants,
    selectedSpecTypes, setSelectedSpecTypes,
    specTypeValues, setSpecTypeValues,
    variantDetails, setVariantDetails,
    variantIdMap, setVariantIdMap,
    newSpecTypeName, setNewSpecTypeName,
    newValueInputs, setNewValueInputs,
    showSkuCode, setShowSkuCode,
    toggleSpecType, removeSpecType, addCustomSpecType,
    addSpecValue, removeSpecValue, updateVariantDetail,
    batchValues, batchFilters, resetBatchState, addBatchFilter, removeBatchFilter, updateBatchFilter,
    applyBatchSetting, updateBatchValue,
    variantCombinations,
  };
}
