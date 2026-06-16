import { useEffect, useRef } from 'react';
import request from '../../../utils/request';

/**
 * AiQuote 草稿持久化（后端 design_drafts 表 + sessionStorage 兜底）。
 *
 * 策略：
 * - 报价内容变化时 2s 后同时写入后端 API 和 sessionStorage
 * - SPA 路由切换（组件卸载）时立即写入
 * - 页面加载时优先从后端恢复，失败则回退 sessionStorage
 * - 手动保存方案后清除草稿（后端+本地）
 * - 关闭标签页 → sessionStorage 自动清空，后端草稿保留可跨标签页恢复
 */
export default function useQuoteDraft({
  editDesignId, dirty, setDirty,
  quoteItems, setQuoteItems,
  fees, setFees,
  discountPercent, setDiscountPercent,
  discountMode, setDiscountMode,
  rooms, setRooms,
  prefilledCustomer, setPrefilledCustomer,
  roomSortOrder, setRoomSortOrder,
  designMeta, setDesignMeta,
}) {
  const userId = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').id; } catch { return 0; } })();
  const key = `draft_ai_quote_${userId}_${editDesignId ? Number(editDesignId) : 'new'}`;
  const designIdForApi = editDesignId ? Number(editDesignId) : null;

  const dataRef = useRef({});
  dataRef.current = {
    quoteItems, fees, discountPercent, discountMode, rooms,
    prefilledCustomer, roomSortOrder, designMeta,
  };

  // 恢复本地草稿的辅助函数
  const restoreLocal = (data) => {
    if (data.quoteItems?.length) { setQuoteItems(data.quoteItems); setDirty(true); }
    if (data.fees?.length) setFees(data.fees);
    if (data.discountPercent != null) setDiscountPercent(data.discountPercent);
    if (data.discountMode) setDiscountMode(data.discountMode);
    if (data.rooms?.length) setRooms(data.rooms);
    if (data.prefilledCustomer) setPrefilledCustomer(data.prefilledCustomer);
    if (data.roomSortOrder?.length) setRoomSortOrder(data.roomSortOrder);
    if (data.designMeta) setDesignMeta(data.designMeta);
  };

  // 页面加载时恢复草稿（后端优先，sessionStorage 兜底）
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // 1) 尝试后端恢复
      try {
        const params = { page_type: 'ai_quote' };
        if (designIdForApi) params.design_id = designIdForApi;
        const res = await request.get('/design-drafts', { params });
        if (!cancelled && res?.data?.draft_data) {
          restoreLocal(res.data.draft_data);
          return; // 后端恢复成功，不再读 sessionStorage
        }
      } catch { /* 后端不可用时回退本地 */ }

      // 2) 回退 sessionStorage
      try {
        const raw = sessionStorage.getItem(key);
        if (!cancelled && raw) {
          restoreLocal(JSON.parse(raw));
        }
      } catch { /* corrupted */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 保存到后端
  const saveToServer = (data) => {
    request.post('/design-drafts', {
      page_type: 'ai_quote',
      design_id: designIdForApi,
      draft_data: data,
    }).catch(() => { /* 静默失败，本地已保存 */ });
  };

  // 数据变化 2s 后持久化（后端 + sessionStorage）
  useEffect(() => {
    if (!dirty) return;
    if (sessionStorage.getItem('draft_skip_save') === '1') return;
    const timer = setTimeout(() => {
      const data = dataRef.current;
      try { sessionStorage.setItem(key, JSON.stringify(data)); } catch { /* quota */ }
      saveToServer(data);
    }, 2000);
    return () => clearTimeout(timer);
  }, [quoteItems, fees, discountPercent, discountMode, rooms,
      prefilledCustomer, roomSortOrder, designMeta, dirty, key]);

  // 卸载时保存（SPA 路由切换）
  useEffect(() => {
    return () => {
      if (!dirty) return;
      if (sessionStorage.getItem('draft_skip_save') === '1') return;
      const data = dataRef.current;
      try { sessionStorage.setItem(key, JSON.stringify(data)); } catch { /* quota */ }
      saveToServer(data);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, key]);

  // 手动保存后清除草稿（后端 + 本地）
  useEffect(() => {
    if (!dirty) {
      try { sessionStorage.removeItem(key); } catch { /* ignore */ }
      request.delete('/design-drafts', {
        params: { page_type: 'ai_quote', design_id: designIdForApi },
      }).catch(() => {});
    }
  }, [dirty, key]);
}
