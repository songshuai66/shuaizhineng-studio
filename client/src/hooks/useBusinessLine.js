import { useState, useEffect, useCallback, useMemo } from 'react';
import request from '../utils/request';

// 色板 — 按顺序分配给项目类别
const COLOR_PALETTE = [
  { color: '#007AFF', bg: '#e8f4fd' },
  { color: '#34c759', bg: '#e6f9ed' },
  { color: '#ff9500', bg: '#fff4e5' },
  { color: '#af52de', bg: '#f9f0ff' },
  { color: '#ff375f', bg: '#ffeef1' },
  { color: '#5ac8fa', bg: '#e6f7fe' },
  { color: '#ff6482', bg: '#ffeef2' },
  { color: '#30d158', bg: '#e6f9ed' },
  { color: '#bf5af2', bg: '#f5e6ff' },
  { color: '#ff9f0a', bg: '#fff5e6' },
];

function getColorIndex(name, total) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash) + name.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % total;
}

/**
 * 从 API 动态加载项目类别列表（数据源：project_categories）
 * 返回 { options, loading }，供业务线下拉框使用
 */
export function useBusinessLineOptions() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/project-categories');
      const data = Array.isArray(res.data) ? res.data : (res.data?.list || []);
      const names = [...new Set(data.filter(d => d.status === 1).map(d => d.name).filter(Boolean))];
      setList(names);
    } catch {
      setList([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);

  const options = useMemo(() =>
    list.map(name => ({ value: name, label: name })),
  [list]);

  return { options, loading, refresh: fetchList };
}

/**
 * 从 API 加载项目类别列表，附带颜色映射
 * 返回 { options, configMap, list, loading, refresh }
 */
export function useBusinessLines() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get('/project-categories');
      const data = Array.isArray(res.data) ? res.data : (res.data?.list || []);
      const names = [...new Set(data.filter(d => d.status === 1).map(d => d.name).filter(Boolean))];
      setList(names);
    } catch {
      setList(['智能整装', '标准装修', '全屋智能', '智能方案设计', '智能硬件']);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);

  const options = useMemo(() =>
    list.map((name) => {
      const ci = getColorIndex(name, COLOR_PALETTE.length);
      const palette = COLOR_PALETTE[ci];
      return { value: name, label: name, color: palette.color, bg: palette.bg };
    }),
  [list]);

  const configMap = useMemo(() => {
    const map = {};
    list.forEach((name) => {
      const ci = getColorIndex(name, COLOR_PALETTE.length);
      map[name] = COLOR_PALETTE[ci];
    });
    return map;
  }, [list]);

  return { options, configMap, list, loading, refresh: fetchList };
}
