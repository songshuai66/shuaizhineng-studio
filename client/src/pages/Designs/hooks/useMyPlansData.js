import { useState, useEffect } from 'react';
import request from '../../../utils/request';

export const useMyPlansData = () => {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [keyword, setKeyword] = useState('');
  const [planName, setPlanName] = useState('');
  const [filterBusinessLine, setFilterBusinessLine] = useState(undefined);

  const fetchList = async (overridePage, overridePageSize, filters = {}) => {
    try {
      setLoading(true);
      const k = filters.keyword !== undefined ? filters.keyword : keyword;
      const pn = filters.planName !== undefined ? filters.planName : planName;
      const bl = filters.filterBusinessLine !== undefined ? filters.filterBusinessLine : filterBusinessLine;
      const params = {
        page: overridePage !== undefined ? overridePage : page,
        pageSize: overridePageSize !== undefined ? overridePageSize : pageSize,
      };
      if (k) params.keyword = k;
      if (pn) params.plan_name = pn;
      if (bl) params.business_line = bl;

      const res = await request.get('/designs', { params });
      const data = res.data || res;
      setList(data.list || data.rows || []);
      setTotal(data.total || 0);
    } catch (err) {
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [page, pageSize]);

  return {
    list, setList, loading, total,
    page, setPage, pageSize, setPageSize,
    keyword, setKeyword, planName, setPlanName,
    filterBusinessLine, setFilterBusinessLine,
    fetchList,
  };
};
