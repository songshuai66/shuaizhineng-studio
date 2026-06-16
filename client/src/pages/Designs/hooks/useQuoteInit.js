import { useState, useEffect, useRef } from 'react';
import request from '../../../utils/request';
import useQuoteDraft from './useQuoteDraft';

const formatDemand = (val) => {
  if (!val) return '';
  let items;
  if (typeof val === 'string') {
    try { items = JSON.parse(val); } catch { return val; }
  } else {
    items = val;
  }
  if (Array.isArray(items)) {
    return items.map(i => i.text || '').filter(Boolean).join('、');
  }
  return String(val);
};

export default function useQuoteInit({
  editDesignId,
  prefilledCustomerId,
  setQuoteItems,
  setFees,
  setDiscountPercent,
  setDiscountMode,
  setRooms,
  setRoomSortOrder,
  setDirty,
  dirty,
  quoteItems,
  fees,
  discountPercent,
  discountMode,
  rooms,
  roomSortOrder,
}) {
  const [prefilledCustomer, setPrefilledCustomer] = useState(null);
  const [customerOptions, setCustomerOptions] = useState([]);
  const [designMeta, setDesignMeta] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);
  const draftRecoveredRef = useRef(false);

  // 检查 sessionStorage 是否有草稿（在 API 加载前判断）
  useEffect(() => {
    try {
      const userId = JSON.parse(localStorage.getItem('user') || '{}').id;
      if (!userId) return;
      const key = `draft_ai_quote_${userId}_${editDesignId ? Number(editDesignId) : 'new'}`;
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.quoteItems?.length) draftRecoveredRef.current = true;
      }
    } catch {}
  }, [editDesignId]);

  // 加载已有方案数据（编辑模式）
  useEffect(() => {
    if (!editDesignId) return;
    request.get(`/designs/${editDesignId}`).then(res => {
      if (res?.code === 200 && res.data) {
        const d = res.data;
        // 草稿已恢复 → 保留用户未保存的修改，只加载元信息和客户
        if (!draftRecoveredRef.current) {
          const items = d.items_parsed || [];
          const withKeys = items.map((item, i) => ({ ...item, key: item.key || `${item.id || 'item'}_${i}` }));
          setQuoteItems(withKeys);
          setFees((d.quote_fees || []).map((f, i) => ({ ...f, key: f.key || `fee_${i}` })));
          setDiscountPercent(d.discount_percent ?? 100);
          setDiscountMode(d.discount_mode || 'unified');
          if (d.rooms?.length) setRooms(d.rooms);
          if (d.roomSortOrder?.length) setRoomSortOrder(d.roomSortOrder);
        }
        setDesignMeta({ title: d.title || '', address: d.address || '', description: d.description || '', status: d.status || '' });
        if (d.customer_id) {
          request.get(`/customers/${d.customer_id}`).then(cRes => {
            if (cRes?.code === 200 && cRes.data) {
              const c = cRes.data;
              const extData = (typeof c.ext_data === 'string' ? JSON.parse(c.ext_data || '{}') : c.ext_data) || {};
              setPrefilledCustomer({
                id: c.id,
                name: c.name,
                phone: c.phone,
                community: c.community || extData.community || '',
                house_area: c.house_area || extData.house_area || '',
                demand: formatDemand(c.customer_demand || extData.customer_demand || ''),
              });
            }
          }).catch((e) => { console.error('[QuoteInit] 加载客户信息失败', e); });
        }
      }
    }).catch((e) => { console.error('[QuoteInit] 加载方案失败', e); });
  }, [editDesignId, refreshKey]);

  // 根据 URL 参数预填客户信息
  useEffect(() => {
    if (prefilledCustomerId) {
      request.get(`/customers/${prefilledCustomerId}`).then(res => {
        if (res?.code === 200 && res.data) {
          const c = res.data;
          const extData = (typeof c.ext_data === 'string' ? JSON.parse(c.ext_data || '{}') : c.ext_data) || {};
          setPrefilledCustomer({
            id: c.id,
            name: c.name,
            phone: c.phone,
            community: c.community || extData.community || '',
            house_area: c.house_area || extData.house_area || '',
            demand: formatDemand(c.customer_demand || extData.customer_demand || ''),
          });
        }
      }).catch(() => {});
    }
  }, [prefilledCustomerId]);

  // 加载客户列表（用于方案信息弹窗）
  useEffect(() => {
    request.get('/customers', { params: { limit: 200, mine: 'true' } }).then(res => {
      if (res?.code === 200 && res.data?.list) {
        setCustomerOptions(res.data.list.map(c => ({ label: c.name, value: c.id })));
      } else if (Array.isArray(res?.data)) {
        setCustomerOptions(res.data.map(c => ({ label: c.name, value: c.id })));
      }
    }).catch(() => {});
  }, []);

  // sessionStorage 草稿同步
  useQuoteDraft({
    editDesignId, dirty, setDirty,
    quoteItems, setQuoteItems,
    fees, setFees,
    discountPercent, setDiscountPercent,
    discountMode, setDiscountMode,
    rooms, setRooms,
    prefilledCustomer, setPrefilledCustomer,
    roomSortOrder, setRoomSortOrder,
    designMeta, setDesignMeta,
  });

  return { prefilledCustomer, setPrefilledCustomer, customerOptions, designMeta };
}
