import { useState, useCallback } from 'react';
import request from '../../../utils/request';

export default function useModelMapping() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchModels = useCallback(async (modelType) => {
    setLoading(true);
    try {
      const res = await request.get('/design-models', { params: { model_type: modelType } });
      setModels(res.data.data || []);
    } catch (err) {
      console.error('获取模型失败', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addModel = useCallback(async ({ name, model_type, shape, params, category_id }) => {
    const res = await request.post('/design-models', { name, model_type, shape, params, category_id });
    await fetchModels(model_type);
    return res.data.data;
  }, [fetchModels]);

  const updateModel = useCallback(async (id, data) => {
    await request.put(`/design-models/${id}`, data);
    await fetchModels();
  }, [fetchModels]);

  const deleteModel = useCallback(async (id) => {
    await request.delete(`/design-models/${id}`);
    await fetchModels();
  }, [fetchModels]);

  const associateCategory = useCallback(async (modelId, categoryId) => {
    await request.put(`/design-models/${modelId}/associate`, { category_id: categoryId });
    await fetchModels();
  }, [fetchModels]);

  const findModelForDevice = useCallback((deviceCategoryId) => {
    return models.find(m => m.category_id === deviceCategoryId);
  }, [models]);

  return {
    models, loading, fetchModels,
    addModel, updateModel, deleteModel,
    associateCategory, findModelForDevice,
  };
}
