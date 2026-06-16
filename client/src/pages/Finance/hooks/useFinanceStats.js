import { useState, useEffect } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export default function useFinanceStats(apiPath, filterParams) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await request.get(apiPath, { params: filterParams });
        setStats(res.data?.summary || res.data || {});
      } catch (e) {
        message.error(e?.message || '加载统计数据失败');
      }
    };
    fetchStats();
  }, [apiPath, JSON.stringify(filterParams)]);

  return stats;
}
