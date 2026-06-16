import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useProductData() {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterModel, setFilterModel] = useState('');
  const [filterCat, setFilterCat] = useState(null);
  const [filterBrand, setFilterBrand] = useState(null);
  const [filterUnit, setFilterUnit] = useState(null);
  const [filterStatus, setFilterStatus] = useState(1);
  const [filterBlueprint, setFilterBlueprint] = useState(null);
  const [filterSource, setFilterSource] = useState(null);
  const [filterProductType, setFilterProductType] = useState(null);
  const [filterPlatform, setFilterPlatform] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [treeExpanded, setTreeExpanded] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const fullDataRef = useRef([]);

  const getDescendantIds = (catId) => {
    const result = [catId];
    const children = categories.filter(c => (c.parent_id || 0) === catId);
    for (const child of children) {
      result.push(...getDescendantIds(child.id));
    }
    return result;
  };

  const fetchData = useCallback(async (page = 1, overrides = {}) => {
    setLoading(true);
    const keyword = overrides.keyword !== undefined ? overrides.keyword : searchText;
    const model = overrides.model !== undefined ? overrides.model : filterModel;
    const cat = overrides.cat !== undefined ? overrides.cat : filterCat;
    const brand = overrides.brand !== undefined ? overrides.brand : filterBrand;
    const unit = overrides.unit !== undefined ? overrides.unit : filterUnit;
    const status = overrides.status !== undefined ? overrides.status : filterStatus;
    const blueprint = overrides.blueprint !== undefined ? overrides.blueprint : filterBlueprint;
    const source = overrides.source !== undefined ? overrides.source : filterSource;
    const productType = overrides.productType !== undefined ? overrides.productType : filterProductType;
    const platform = overrides.platform !== undefined ? overrides.platform : filterPlatform;
    try {
      const params = { page: 1, pageSize: 9999 };
      if (keyword) params.keyword = keyword;
      if (model) params.model = model;
      if (cat) params.category_ids = getDescendantIds(cat).join(',');
      if (brand) params.brand_id = brand;
      if (unit) params.unit = unit;
      if (status !== undefined && status !== null && status !== '') params.status = status;
      if (blueprint !== null && blueprint !== undefined && blueprint !== '') params.show_on_blueprint = blueprint;
      if (source) params.source = source;
      if (productType) params.product_type = productType;
      if (platform) params.platform_id = platform;
      const res = await request.get('/products', { params });
      const result = res.data || res || {};
      setData(result.list || []);
      setPagination(p => ({ ...p, current: page, total: result.total || 0 }));
      if (params.status !== undefined && params.status !== null && params.status !== '') {
        const { status: _, ...fullParams } = params;
        request.get('/products', { params: { ...fullParams, status: 'all' } }).then(fullRes => {
          fullDataRef.current = (fullRes.data || fullRes).data?.list || (fullRes.data || fullRes).list || [];
        }).catch(() => {});
      } else {
        fullDataRef.current = result.list || [];
      }
    } catch { message.error('加载失败'); }
    setLoading(false);
  }, [searchText, filterModel, filterCat, filterBrand, filterUnit, filterStatus, filterBlueprint, filterSource, filterProductType, filterPlatform, pagination.pageSize, categories]);

  const flattenedData = useMemo(() => {
    const childrenMap = {};
    const topLevel = [];
    data.forEach(p => {
      if (p.parent_id) {
        if (!childrenMap[p.parent_id]) childrenMap[p.parent_id] = [];
        childrenMap[p.parent_id].push(p);
      } else {
        topLevel.push(p);
      }
    });
    const flat = [];
    topLevel.forEach(p => {
      const children = childrenMap[p.id] || [];
      if (children.length > 0) {
        flat.push({ ...p, _rowType: 'group', _key: `group_${p.id}` });
        children.forEach(c => {
          flat.push({ ...c, _rowType: 'sku', _key: `sku_${c.id}` });
        });
      } else {
        flat.push({ ...p, _rowType: 'single', _key: `prod_${p.id}` });
      }
    });
    return flat;
  }, [data]);

  const paginatedData = useMemo(() => {
    const start = (pagination.current - 1) * pagination.pageSize;
    return flattenedData.slice(start, start + pagination.pageSize);
  }, [flattenedData, pagination.current, pagination.pageSize]);

  const fetchCategories = async () => {
    try {
      const res = await request.get('/product-categories');
      const result = res.data || res || {};
      const list = result.list || [];
      setCategories(list);
      setTreeExpanded(list.map(c => c.id));
    } catch { message.error('加载分类失败'); }
  };

  const fetchBrands = async () => {
    try {
      const res = await request.get('/product-brands');
      const result = res.data || res || {};
      setBrands(result.list || []);
    } catch { message.error('加载品牌失败'); }
  };

  const fetchAllProducts = async () => {
    if (allProducts.length > 0) return;
    try {
      const res = await request.get('/products', { params: { pageSize: 9999 } });
      setAllProducts((res.data || res).data?.list || (res.data || res).list || []);
    } catch { message.error('加载产品数据失败'); }
  };

  useEffect(() => { fetchData(); fetchCategories(); fetchBrands(); }, []);

  const buildTreeData = (list, parentId = 0) => {
    return list
      .filter(c => (c.parent_id || 0) === parentId)
      .map(c => ({
        title: (
          <span
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}
            onClick={() => { setFilterCat(c.id); fetchData(1, { cat: c.id }); }}
          >
            <span style={{ fontSize: 13 }}>{c.name}</span>
          </span>
        ),
        key: c.id,
        children: buildTreeData(list, c.id),
        isLeaf: !list.some(child => (child.parent_id || 0) === c.id),
      }));
  };

  const treeData = buildTreeData(categories);

  const categoryTreeSelectData = useMemo(() => {
    const build = (list, parentId = 0) => list
      .filter(c => (c.parent_id || 0) === parentId && c.status !== 0)
      .map(c => ({ title: c.name, value: c.id, children: build(list, c.id) }));
    return build(categories);
  }, [categories]);

  const categoryHierarchyLabels = useMemo(() => {
    const pathMap = {};
    const getPath = (id) => {
      if (pathMap[id]) return pathMap[id];
      const cat = categories.find(c => c.id === id);
      if (!cat) return '';
      const pid = cat.parent_id || 0;
      pathMap[id] = pid ? `${getPath(pid)} → ${cat.name}` : cat.name;
      return pathMap[id];
    };
    categories.forEach(c => getPath(c.id));
    return categories.map(c => ({ label: pathMap[c.id] || c.name, value: c.id }));
  }, [categories]);

  return {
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
  };
}
