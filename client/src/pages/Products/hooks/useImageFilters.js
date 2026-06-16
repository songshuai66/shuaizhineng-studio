import { useState, useMemo, useCallback } from 'react';

export function useImageFilters(products, categories, pendingMatchesMap) {
  const [filterCat, setFilterCat] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const nonParentProducts = useMemo(() => {
    const parentIds = new Set();
    products.forEach(p => {
      if (p.parent_id) parentIds.add(p.parent_id);
    });
    return products.filter(p => !parentIds.has(p.id));
  }, [products]);

  const getDescendantIds = useCallback((catId) => {
    const result = [catId];
    const children = categories.filter(c => (c.parent_id || 0) === catId);
    for (const child of children) {
      result.push(...getDescendantIds(child.id));
    }
    return result;
  }, [categories]);

  const categoryTree = useMemo(() => {
    const build = (parentId = 0) => categories
      .filter(c => (c.parent_id || 0) === parentId)
      .map(c => ({ title: c.name, value: c.id, children: build(c.id) }));
    return build();
  }, [categories]);

  const filteredProducts = useMemo(() => {
    let list = nonParentProducts;
    if (filterCat) {
      const ids = getDescendantIds(filterCat);
      list = list.filter(p => ids.includes(p.category_id));
    }
    if (filterStatus === 'uploaded') list = list.filter(p => p.image_path && p.image_source !== 'generated');
    if (filterStatus === 'generated') list = list.filter(p => p.image_path && p.image_source === 'generated');
    if (filterStatus === 'noImg') list = list.filter(p => !p.image_path);
    if (filterStatus === 'pending') list = list.filter(p => pendingMatchesMap[p.id]?.length > 0);
    return list;
  }, [nonParentProducts, filterCat, filterStatus, pendingMatchesMap, categories]);

  const uploadedCount = nonParentProducts.filter(p => p.image_path && p.image_source !== 'generated').length;
  const generatedCount = nonParentProducts.filter(p => p.image_path && p.image_source === 'generated').length;
  const noImgCount = nonParentProducts.filter(p => !p.image_path).length;
  const pendingCount = nonParentProducts.filter(p => pendingMatchesMap[p.id]?.length > 0).length;

  return {
    filterCat, setFilterCat,
    filterStatus, setFilterStatus,
    nonParentProducts, categoryTree, filteredProducts,
    uploadedCount, generatedCount, noImgCount, pendingCount,
  };
}
