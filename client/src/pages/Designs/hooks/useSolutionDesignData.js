import { useState, useEffect, useMemo, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';
import { getCached } from './productCache';

export const useSolutionDesignData = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterCat, setFilterCat] = useState(null);
  const [filterBrand, setFilterBrand] = useState(null);
  const [allIcons, setAllIcons] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cached, iconRes] = await Promise.all([
          getCached(() => Promise.all([
            request.get('/products', { params: { pageSize: 999 } }),
            request.get('/product-categories'),
            request.get('/product-brands'),
          ]).then(([prodRes, catRes, brandRes]) => ({
            products: (prodRes.data || prodRes || {}).list || [],
            categories: (catRes.data || catRes || {}).list || [],
            brands: (brandRes.data || brandRes || {}).list || [],
          }))),
          request.get('/product-icons', { params: { pageSize: 999 } }),
        ]);
        setProducts(cached.products);
        setCategories(cached.categories);
        setBrands(cached.brands);
        setAllIcons(((iconRes.data || iconRes || {}).data || iconRes.data || iconRes || {}).list || []);
      } catch { message.error('加载数据失败'); }
      setLoading(false);
    };
    load();
  }, []);

  const getGenericIcon = useCallback((categoryName, variantAttrs) => {
    if (!categoryName || allIcons.length === 0) return null;
    if (categoryName === '智能开关') {
      let attrs = {};
      if (variantAttrs) {
        try { attrs = typeof variantAttrs === 'string' ? JSON.parse(variantAttrs) : variantAttrs; } catch {}
      }
      const keyEntry = Object.entries(attrs).find(([k]) =>
        k.includes('按键') || k.includes('键') || k.includes('开关数') || k.includes('路数')
      );
      let keyCount = 1;
      if (keyEntry) {
        const numMatch = String(keyEntry[1]).match(/(\d+)/);
        if (numMatch) keyCount = parseInt(numMatch[1]);
      }
      const keyMap = { 1: '一开', 2: '二开', 3: '三开', 4: '四开' };
      const suffix = keyMap[keyCount] || '一开';
      return allIcons.find(i => i.category_name === '智能开关' && i.name.includes(suffix)) || null;
    }
    return allIcons.find(i => i.category_name === categoryName) || null;
  }, [allIcons]);

  const leafCategories = useMemo(() =>
    categories.filter(c => c.parent_id && c.parent_id !== 0),
  [categories]);

  // 计算每个父体产品的子变体最低售价
  const variantMinPrices = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (p.parent_id) {
        const price = p.sale_price || p.retail_price || 0;
        if (!map[p.parent_id] || price < map[p.parent_id]) {
          map[p.parent_id] = price;
        }
      }
    });
    return map;
  }, [products]);

  // 找到每个父体中retail_price最低的变体，取其retail_price和sale_price
  const variantMinRetailInfo = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (p.parent_id) {
        const retail = p.retail_price || 0;
        if (!map[p.parent_id] || retail < map[p.parent_id].retail_price) {
          map[p.parent_id] = { retail_price: retail, sale_price: p.sale_price || 0 };
        }
      }
    });
    return map;
  }, [products]);

  const childImages = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (p.parent_id && p.image_path && !map[p.parent_id]) {
        map[p.parent_id] = p.image_path;
      }
    });
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        if (!(p.name || '').toLowerCase().includes(kw) &&
            !(p.model || '').toLowerCase().includes(kw)) return false;
      }
      if (filterCat && p.category_id !== filterCat) return false;
      if (filterBrand && p.brand_id !== filterBrand) return false;
      if (p.parent_id) return false;
      return true;
    }).map(p => {
      const enriched = { ...p };
      if (!enriched.image_path && childImages[p.id]) {
        enriched.image_path = childImages[p.id];
      }
      if (p.variant_count > 0 && variantMinPrices[p.id] != null) {
        enriched.min_variant_price = variantMinPrices[p.id];
      }
      if (p.variant_count > 0 && variantMinRetailInfo[p.id]) {
        enriched.min_variant_retail_price = variantMinRetailInfo[p.id].retail_price;
        enriched.min_variant_sale_price = variantMinRetailInfo[p.id].sale_price;
      }
      return enriched;
    });
  }, [products, searchKeyword, filterCat, filterBrand, childImages, variantMinPrices, variantMinRetailInfo]);

  return {
    products, categories, brands, loading, allIcons,
    searchKeyword, setSearchKeyword,
    filterCat, setFilterCat,
    filterBrand, setFilterBrand,
    leafCategories, filteredProducts,
    getGenericIcon,
  };
};
