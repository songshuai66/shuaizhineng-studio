import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export default function usePackageData() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState({ keyword: '', status: '' });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize, ...filters };
      Object.keys(params).forEach(k => { if (!params[k] && params[k] !== 0) delete params[k]; });
      const res = await request.get('/renovation-packages', { params });
      const d = res.data || {};
      setList(d.list || []);
      setTotal(d.total || 0);
      if (d.summary) setSummary(d.summary);
    } catch (e) { message.error(e?.message || '加载失败'); }
    finally { setLoading(false); }
  }, [page, pageSize, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const setFilter = (key, value) => { setFilters(prev => ({ ...prev, [key]: value })); setPage(1); };

  const fetchDetail = useCallback(async (id) => {
    const res = await request.get(`/renovation-packages/${id}`);
    return res.data;
  }, []);

  return { list, loading, total, summary, page, pageSize, setPage, setPageSize, filters, setFilter, refresh: fetchData, fetchDetail };
}
