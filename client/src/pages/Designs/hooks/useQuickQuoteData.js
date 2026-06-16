import { useState, useEffect, useMemo } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';
import { getCached } from './productCache';

export const useQuickQuoteData = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [filterCat, setFilterCat] = useState(null);
  const [filterBrand, setFilterBrand] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cached, tmplRes] = await Promise.all([
          getCached(() => Promise.all([
            request.get('/products', { params: { pageSize: 999 } }),
            request.get('/product-categories'),
            request.get('/product-brands'),
          ]).then(([prodRes, catRes, brandRes]) => ({
            products: (prodRes.data || prodRes || {}).list || [],
            categories: (catRes.data || catRes || {}).list || [],
            brands: (brandRes.data || brandRes || {}).list || [],
          }))),
          request.get('/design-templates', { params: { type: 'quote' } }),
        ]);
        setProducts(cached.products);
        setCategories(cached.categories);
        setBrands(cached.brands);
        setTemplates((tmplRes.data || tmplRes || {}).list || []);
      } catch { message.error('加载数据失败'); }
      setLoading(false);
    };
    load();
  }, []);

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

  // 只显示父体/独立产品，排除子SKU变体
  const parentProducts = useMemo(() =>
    products.filter(p => !p.parent_id),
  [products]);

  const filteredProducts = useMemo(() => {
    return parentProducts.filter(p => {
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        const matchName = (p.name || '').toLowerCase().includes(kw);
        const matchModel = (p.model || '').toLowerCase().includes(kw);
        const matchBarcode = (p.barcode || '').toLowerCase().includes(kw);
        if (!matchName && !matchModel && !matchBarcode) return false;
      }
      if (filterCat && p.category_id !== filterCat) return false;
      if (filterBrand && p.brand_id !== filterBrand) return false;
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
  }, [parentProducts, searchKeyword, filterCat, filterBrand, variantMinPrices, variantMinRetailInfo, childImages]);

  const refreshTemplates = async () => {
    const res = await request.get('/design-templates', { params: { type: 'quote' } });
    setTemplates((res.data || res || {}).list || []);
  };

  return {
    products, categories, brands, templates, setTemplates, loading,
    searchKeyword, setSearchKeyword,
    filterCat, setFilterCat,
    filterBrand, setFilterBrand,
    leafCategories, filteredProducts,
    refreshTemplates,
  };
};
