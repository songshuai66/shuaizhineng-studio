import { useState, useEffect, useMemo, useRef } from 'react';
import request from '../../../utils/request';

export const useVariantSelector = () => {
  const [variantOptions, setVariantOptions] = useState([]);
  const [variantLoading, setVariantLoading] = useState(false);
  const [selectedVariantAttrs, setSelectedVariantAttrs] = useState({});
  const pendingDefault = useRef(false);

  const variantAttrGroups = useMemo(() => {
    const groups = {};
    variantOptions.forEach(v => {
      let attrs = {};
      try { attrs = typeof v.variant_attrs === 'string' ? JSON.parse(v.variant_attrs) : (v.variant_attrs || {}); } catch {}
      Object.entries(attrs).forEach(([key, val]) => {
        if (!groups[key]) groups[key] = new Set();
        groups[key].add(String(val));
      });
    });
    return Object.entries(groups).map(([key, vals]) => ({ key, values: [...vals] }));
  }, [variantOptions]);

  // 加载完变体后自动选中每个属性组的第一个值
  useEffect(() => {
    if (!pendingDefault.current || variantLoading) return;
    pendingDefault.current = false;
    const defaults = {};
    variantAttrGroups.forEach(g => {
      if (g.values.length > 0) defaults[g.key] = g.values[0];
    });
    setSelectedVariantAttrs(defaults);
  }, [variantAttrGroups, variantLoading]);

  const matchedVariant = useMemo(() => {
    if (variantOptions.length === 0 || Object.keys(selectedVariantAttrs).length === 0) return null;
    return variantOptions.find(v => {
      let attrs = {};
      try { attrs = typeof v.variant_attrs === 'string' ? JSON.parse(v.variant_attrs) : (v.variant_attrs || {}); } catch {}
      return Object.entries(selectedVariantAttrs).every(([k, val]) => val && String(attrs[k]) === String(val));
    }) || null;
  }, [variantOptions, selectedVariantAttrs]);

  const fetchVariants = async (groupId) => {
    setVariantLoading(true);
    setSelectedVariantAttrs({});
    pendingDefault.current = true;
    try {
      const res = await request.get('/products', { params: { parent_id: groupId, pageSize: 999 } });
      const list = (res.data || res).data?.list || (res.data || res).list || [];
      setVariantOptions(list);
    } catch {
      setVariantOptions([]);
    } finally {
      setVariantLoading(false);
    }
  };

  return {
    variantOptions,
    variantLoading,
    selectedVariantAttrs,
    setSelectedVariantAttrs,
    variantAttrGroups,
    matchedVariant,
    fetchVariants,
  };
};
