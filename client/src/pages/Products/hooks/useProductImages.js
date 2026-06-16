import { useState, useRef } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useProductImages({ fetchData, pagination }) {
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageMatchResults, setImageMatchResults] = useState([]);
  const [imageBinding, setImageBinding] = useState(false);
  const [aiMatching, setAiMatching] = useState(false);
  const [aiConfigReady, setAiConfigReady] = useState(false);
  const imageProcessingRef = useRef(false);

  const handleImageUpload = async (fileList) => {
    if (!fileList || fileList.length === 0 || imageProcessingRef.current) return;
    imageProcessingRef.current = true;
    setImageUploading(true);
    try {
      const formData = new FormData();
      fileList.forEach(f => formData.append('images', f));
      const uploadRes = await request.post('/upload/product-images', formData);
      const files = uploadRes.data || [];
      if (files.length === 0) { message.warning('上传失败'); setImageUploading(false); imageProcessingRef.current = false; return; }

      const matchRes = await request.post('/products/match-images', {
        filenames: files.map(f => f.originalName),
      });
      const matches = matchRes.data || [];

      const merged = files.map(f => {
        const m = matches.find(mm => mm.filename === f.originalName);
        return {
          ...f,
          matchedProduct: m?.match || null,
          score: m?.score || 0,
          confidence: m?.confidence || 'low',
          manualProduct: undefined,
        };
      });
      setImageMatchResults(merged);
      message.success(`上传 ${files.length} 张图片成功`);
    } catch { message.error('上传失败'); }
    setImageUploading(false);
    imageProcessingRef.current = false;
  };

  const handleImageBind = async () => {
    const bindings = imageMatchResults
      .map(r => {
        const product = r.manualProduct || r.matchedProduct;
        return product ? { product_id: product.id, image_url: r.url } : null;
      })
      .filter(Boolean);
    if (bindings.length === 0) { message.warning('没有可绑定的产品'); return; }
    setImageBinding(true);
    try {
      await request.post('/products/batch-image-bind', { bindings });
      message.success(`成功绑定 ${bindings.length} 张图片`);
      setImageModalVisible(false);
      setImageMatchResults([]);
      fetchData(pagination.current);
    } catch { message.error('绑定失败'); }
    setImageBinding(false);
  };

  const checkAIConfig = async () => {
    try {
      const res = await request.get('/ai-config');
      const cfg = res.data || res;
      setAiConfigReady(cfg.is_active === 1 && cfg.api_endpoint && cfg.api_key);
    } catch { setAiConfigReady(false); }
  };

  const handleAIMatch = async () => {
    const targets = imageMatchResults.filter(r => r.confidence === 'low' || r.confidence === 'medium' || r.manualProduct === null);
    if (targets.length === 0) { message.info('没有需要 AI 匹配的图片'); return; }
    setAiMatching(true);
    try {
      const items = targets.map(r => ({
        filename: r.originalName,
        imageUrl: r.url,
        existingMatch: r.matchedProduct ? { id: r.matchedProduct.id, name: r.matchedProduct.name, score: r.score } : null,
      }));
      const res = await request.post('/products/ai-match-images', { items });
      const aiResults = res.data || [];
      const updated = aiResults.filter(r => r.match && (r.confidence === 'high' || r.confidence === 'medium'));
      setImageMatchResults(prev => prev.map(r => {
        const ai = aiResults.find(a => a.filename === r.originalName);
        if (ai && ai.match && ai.score >= 40) {
          return { ...r, matchedProduct: ai.match, score: ai.score, confidence: ai.confidence, _aiReasoning: ai.reasoning };
        }
        return r;
      }));
      message.success(updated.length > 0 ? `AI 匹配完成，更新了 ${updated.length} 条记录` : 'AI 未找到匹配合适的产品');
    } catch (err) {
      message.error(err?.message || 'AI 匹配失败');
    }
    setAiMatching(false);
  };

  return {
    imageModalVisible, setImageModalVisible,
    imageUploading,
    imageMatchResults, setImageMatchResults,
    imageBinding,
    aiMatching,
    aiConfigReady,
    handleImageUpload,
    handleImageBind,
    checkAIConfig,
    handleAIMatch,
  };
}
