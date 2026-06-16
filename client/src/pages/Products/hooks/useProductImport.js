import { useState, useRef } from 'react';
import { message } from 'antd';
import * as XLSX from 'xlsx';
import request from '../../../utils/request';

export function useProductImport({ categories, brands, fetchData }) {
  const [importVisible, setImportVisible] = useState(false);
  const [importUploading, setImportUploading] = useState(false);
  const [categoryMatchModal, setCategoryMatchModal] = useState({ open: false, unmatched: [], matches: {}, selections: {}, parentSelections: {} });
  const [categoryMatchLoading, setCategoryMatchLoading] = useState(false);
  const [mergeModal, setMergeModal] = useState({ open: false, duplicates: {}, products: [], strategies: {} });
  const [mergeLoading, setMergeLoading] = useState(false);
  const pendingImportRef = useRef(null);

  const handleDownloadTemplate = () => {
    const headers = ['产品名称', '型号', '类别', '品牌', '单位', '官方价', '成本价', '零售价', '市场基准价', '条形码', '外部编码', '规格', '库存', '产品来源', '描述', '状态', '图片路径'];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '模板');
    XLSX.writeFile(wb, '产品批量导入模板.xlsx');
  };

  const buildProductsFromRows = (rows) => {
    const headerMap = {
      '产品名称': 'name', '型号': 'model', '类别': 'category_name', '品牌': 'brand_name',
      '单位': 'unit', '官方价': 'retail_price', '成本价': 'cost_price', '零售价': 'sale_price', '市场基准价': 'market_price',
      '条形码': 'barcode', '外部编码': 'external_code', '规格': 'spec', '库存': 'stock',
      '产品来源': 'source', '描述': 'description', '状态': 'status', '图片路径': 'image_path',
    };
    const products = [];
    for (const row of rows) {
      const raw = {};
      Object.entries(row).forEach(([h, v]) => {
        const key = headerMap[h];
        if (key && v !== '' && v !== null && v !== undefined) {
          raw[key] = String(v).trim();
        }
      });
      if (!raw.name) continue;
      const product = { name: raw.name, spec: raw.spec || '' };
      if (raw.category_name) {
        const cat = categories.find(c => c.name === raw.category_name);
        product.category_id = cat ? cat.id : null;
        product._categoryName = raw.category_name;
      }
      if (raw.brand_name) {
        const brand = brands.find(b => b.name === raw.brand_name);
        product.brand_id = brand ? brand.id : null;
      }
      product.model = raw.model;
      product.unit = raw.unit;
      product.retail_price = Number(raw.retail_price) || 0;
      product.cost_price = Number(raw.cost_price) || 0;
      product.sale_price = Number(raw.sale_price) || 0;
      product.market_price = Number(raw.market_price) || 0;
      product.barcode = raw.barcode;
      product.external_code = raw.external_code;
      product.stock = parseInt(raw.stock) || 0;
      product.source = raw.source;
      product.description = raw.description;
      product.image_path = raw.image_path;
      if (raw.status) {
        product.status = parseInt(String(raw.status).match(/\d+/)?.[0]) || 1;
      }
      products.push(product);
    }
    return products;
  };

  const executeBatchImport = async (products) => {
    try {
      const res = await request.post('/products/batch-import', { products });
      message.success(res?.message || `导入完成：${products.length} 条`);
    } catch (err) {
      message.error(err?.response?.data?.message || '批量导入失败');
    }
    setImportVisible(false);
    setCategoryMatchModal({ open: false, unmatched: [], matches: {}, selections: {}, parentSelections: {} });
    setMergeModal({ open: false, duplicates: {}, products: [], strategies: {} });
    fetchData(1);
  };

  const doBatchImport = async (products) => {
    try {
      const names = [...new Set(products.map(p => p.name))];
      const checkRes = await request.post('/products/check-duplicates', { names });
      const duplicates = (checkRes.data || checkRes).data?.duplicates || {};
      const dupNames = Object.keys(duplicates);

      if (dupNames.length > 0) {
        const strategies = {};
        for (const name of dupNames) {
          strategies[name] = 'skip';
        }
        setMergeModal({ open: true, duplicates, products, strategies });
        return;
      }
    } catch (err) {
      console.warn('重复检测失败，继续导入:', err);
    }
    await executeBatchImport(products);
  };

  const handleMergeConfirm = async () => {
    setMergeLoading(true);
    try {
      const { duplicates, products, strategies } = mergeModal;
      const toUpdate = [];
      const toImport = [];

      for (const p of products) {
        const strategy = strategies[p.name] || 'skip';
        if (strategy === 'update') {
          const existing = duplicates[p.name]?.[0];
          if (existing) toUpdate.push({ id: existing.id, product: p });
        } else if (strategy === 'create') {
          toImport.push(p);
        }
      }

      for (const { id, product } of toUpdate) {
        try {
          await request.put(`/products/${id}`, product);
        } catch (err) {
          message.error(`更新产品失败`);
        }
      }
      if (toUpdate.length > 0) {
        message.success(`已更新 ${toUpdate.length} 个已有产品`);
      }

      if (toImport.length > 0) {
        await executeBatchImport(toImport);
      } else {
        setImportVisible(false);
        setCategoryMatchModal({ open: false, unmatched: [], matches: {}, selections: {}, parentSelections: {} });
        setMergeModal({ open: false, duplicates: {}, products: [], strategies: {} });
        fetchData(1);
        message.info('导入完成');
      }
    } catch (err) {
      message.error('合并处理失败');
    }
    setMergeLoading(false);
  };

  const handleImport = async (file) => {
    setImportUploading(true);
    try {
      const rows = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const wb = XLSX.read(e.target.result, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            resolve(XLSX.utils.sheet_to_json(sheet, { defval: '' }));
          } catch (err) { reject(err); }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
      if (!rows || rows.length === 0) { message.warning('文件中没有数据'); setImportUploading(false); return false; }
      console.log('导入解析数据:', JSON.stringify(rows));

      const rawCatNames = [...new Set(rows.map(r => String(r['类别'] || '').trim()).filter(Boolean))];
      const unmatched = rawCatNames.filter(name => !categories.some(c => c.name === name));

      const products = buildProductsFromRows(rows);
      if (products.length === 0) { message.warning('文件中没有有效数据'); setImportUploading(false); return false; }

      if (unmatched.length > 0) {
        let matches = {};
        try {
          const matchRes = await request.post('/product-categories/match', { names: unmatched });
          const data = matchRes.data || matchRes;
          matches = data.matches || {};
        } catch (err) {
          console.warn('模糊匹配接口调用失败，将手动选择:', err);
        }
        const defaultSelections = {};
        for (const name of unmatched) {
          const list = matches[name] || [];
          if (list.length > 0 && list[0].score >= 50) {
            defaultSelections[name] = list[0].id;
          }
        }
        pendingImportRef.current = rows;
        setCategoryMatchModal({ open: true, unmatched, matches, selections: defaultSelections, parentSelections: {} });
        setImportUploading(false);
        return false;
      }

      await doBatchImport(products);
    } catch {
      message.error('文件解析失败，请检查格式');
    }
    setImportUploading(false);
    return false;
  };

  const handleCategoryMatchConfirm = async () => {
    setCategoryMatchLoading(true);
    try {
      const { selections, parentSelections, unmatched } = categoryMatchModal;
      const nameToId = {};

      for (const name of unmatched) {
        const sel = selections[name];
        if (!sel) continue;
        if (sel === '__create__') {
          const parentId = parentSelections[name] || 0;
          const res = await request.post('/product-categories', { name, parent_id: parentId });
          const newId = (res.data || res).data?.id;
          if (newId) nameToId[name] = newId;
        } else {
          nameToId[name] = sel;
        }
      }

      const rows = pendingImportRef.current || [];
      const products = buildProductsFromRows(rows).map(p => {
        if (p._categoryName && nameToId[p._categoryName]) {
          p.category_id = nameToId[p._categoryName];
        }
        delete p._categoryName;
        return p;
      });

      await doBatchImport(products);
    } catch {
      message.error('类别创建失败');
    }
    setCategoryMatchLoading(false);
  };

  return {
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
  };
}
