import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export default function useTemplateData() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [filters, setFilters] = useState({ category: '', keyword: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize, ...filters };
      Object.keys(params).forEach(k => { if (!params[k]) delete params[k]; });
      const res = await request.get('/renovation-templates', { params });
      const d = res.data || {};
      setList(d.list || []);
      setTotal(d.total || 0);
      if (d.categories) setCategories(d.categories);
    } catch (e) { message.error('加载模板失败'); }
    finally { setLoading(false); }
  }, [page, pageSize, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const setFilter = (key, value) => { setFilters(prev => ({ ...prev, [key]: value })); setPage(1); };

  return { list, loading, total, categories, page, pageSize, setPage, setPageSize, filters, setFilter, refresh: fetchData };
}
