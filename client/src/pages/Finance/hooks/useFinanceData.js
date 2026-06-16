import { useState, useCallback } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export default function useFinanceData(apiPath) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState([]);

  const fetchData = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const res = await request.get(apiPath, { params });
      setData(res.data?.list || []);
      setTotal(res.data?.total || 0);
      setSummary(res.data?.summary || []);
    } catch (e) {
      message.error(e?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [apiPath]);

  return { data, loading, total, summary, fetchData, setData };
}
