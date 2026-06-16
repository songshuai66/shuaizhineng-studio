import { useState, useCallback, useMemo } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';
import fuzzyMatch from '../utils/fuzzyMatch';

export function useImageOperations(fetchData, products) {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [matches, setMatches] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const nonParentProducts = useMemo(() => {
    const parentIds = new Set();
    products.forEach(p => {
      if (p.parent_id) parentIds.add(p.parent_id);
    });
    return products.filter(p => !parentIds.has(p.id));
  }, [products]);

  const handleUpload = useCallback(async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('files', file);
      const res = await request.post('/product-images/upload', formData, {
        headers: { 'Content-Type': undefined },
      });
      const uploaded = res.data?.files || [];
      setUploadedFiles(prev => [...prev, ...uploaded]);

      const newMatches = uploaded.map(u => {
        let bestProduct = null, bestScore = 0;
        for (const p of nonParentProducts) {
          const score = fuzzyMatch(u.originalName, p);
          if (score > bestScore) { bestScore = score; bestProduct = p; }
        }
        return {
          ...u,
          matchedProduct: bestScore >= 40 ? bestProduct : null,
          matchScore: bestScore,
          manualProductId: bestScore >= 40 ? bestProduct?.id : null,
        };
      });
      setMatches(prev => [...prev, ...newMatches]);
      message.success('上传成功，已自动匹配');
    } catch {
      message.error('上传失败');
    } finally {
      setUploading(false);
    }
    return false;
  }, [nonParentProducts]);

  const handleSaveAll = useCallback(async () => {
    const validMappings = matches.filter(m => m.manualProductId);
    if (validMappings.length === 0) {
      message.warning('没有可保存的关联');
      return;
    }
    setSaving(true);
    try {
      await request.post('/product-images/batch-set', {
        mappings: validMappings.map(m => ({
          product_id: m.manualProductId,
          image_url: m.url,
        })),
      });
      message.success(`成功关联 ${validMappings.length} 个产品图片`);
      setUploadedFiles([]);
      setMatches([]);
      fetchData();
    } catch {
      message.error('保存失败');
    }
    setSaving(false);
  }, [matches, fetchData]);

  const handleConfirmMatch = useCallback(async (matchUrl, productId) => {
    try {
      await request.post('/product-images/batch-set', {
        mappings: [{ product_id: productId, image_url: matchUrl }],
      });
      message.success('已确认关联');
      setMatches(prev => prev.filter(m => !(m.url === matchUrl && m.manualProductId === productId)));
      setUploadedFiles(prev => prev.filter(u => u.url !== matchUrl));
      fetchData();
    } catch {
      message.error('确认失败');
    }
  }, [fetchData]);

  const handleDeleteImage = useCallback(async (productId) => {
    try {
      await request.put(`/products/${productId}`, { image_path: '', image_source: null });
      message.success('已清除产品图片');
      fetchData();
    } catch { message.error('操作失败'); }
  }, [fetchData]);

  const handleConfirmImage = useCallback(async (productId) => {
    try {
      await request.put(`/products/${productId}/confirm-image`);
      message.success('图片已确认');
      fetchData();
    } catch { message.error('操作失败'); }
  }, [fetchData]);

  const handleReplaceImage = useCallback(async (productId, file) => {
    try {
      const formData = new FormData();
      formData.append('files', file);
      const uploadRes = await request.post('/product-images/upload', formData, {
        headers: { 'Content-Type': undefined },
      });
      const uploaded = (uploadRes.data || uploadRes).data?.files || [];
      if (uploaded.length === 0) return message.error('上传失败');
      const url = uploaded[0].url;
      await request.put(`/products/${productId}`, { image_path: url, image_source: 'uploaded' });
      message.success('图片已替换并确认');
      fetchData();
    } catch { message.error('操作失败'); }
  }, [fetchData]);

  const pendingMatchesMap = useMemo(() => {
    const map = {};
    matches.forEach(m => {
      if (m.manualProductId) {
        if (!map[m.manualProductId]) map[m.manualProductId] = [];
        map[m.manualProductId].push(m);
      }
    });
    return map;
  }, [matches]);

  const parentNameMap = useMemo(() => {
    const map = {};
    products.forEach(p => {
      if (!p.parent_id) {
        const pname = p.name || '';
        products.forEach(c => {
          if (c.parent_id === p.id) map[c.id] = pname;
        });
      }
    });
    return map;
  }, [products]);

  return {
    uploadedFiles, setUploadedFiles,
    matches, setMatches,
    uploading, saving,
    pendingMatchesMap, parentNameMap,
    handleUpload, handleSaveAll, handleConfirmMatch,
    handleDeleteImage, handleConfirmImage, handleReplaceImage,
  };
}
