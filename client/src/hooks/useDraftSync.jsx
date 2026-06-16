import React, { useEffect, useRef, useCallback, useState } from 'react';
import { Modal } from 'antd';
import request from '../utils/request';

const LS_PREFIX = 'draft_';

function buildKey(pageType, userId, designId) {
  return `${LS_PREFIX}${pageType}_${userId}_${designId ?? 'new'}`;
}

export default function useDraftSync({
  pageType,
  designId,
  data,
  isSaved = false,
  dirty = false,
  onRecover,
  onDiscard,
  autoSaveMs = 30000,
  syncMs = 120000,
}) {
  const userId = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').id; } catch { return 0; } })();
  const key = buildKey(pageType, userId, designId);

  const dataRef = useRef(data);
  dataRef.current = data;

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const [draftBar, setDraftBar] = useState(null);
  const lastSavedHashRef = useRef('');

  // 清除草稿
  const clearDraft = useCallback(() => {
    localStorage.removeItem(key);
    request.delete('/design-drafts', {
      params: { page_type: pageType, design_id: designId ?? undefined },
    }).catch(() => {});
  }, [key, pageType, designId]);

  // 保存到 localStorage（只有产品数据才保存）
  const saveToLocal = useCallback((reason = 'auto') => {
    if (sessionStorage.getItem('draft_skip_save') === '1') return;
    if (!dirtyRef.current) return;
    const d = dataRef.current;
    const hasProducts = (d?.quoteItems?.length > 0) || (d?.canvasDevices?.length > 0);
    if (!hasProducts) return;

    const hash = JSON.stringify(d?.quoteItems);
    if (hash === lastSavedHashRef.current) return;
    const payload = { data: d, updated_at: Date.now(), save_reason: reason };
    try {
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) { /* quota exceeded */ }
  }, [key]);

  // 同步到houduan
  const syncToBackend = useCallback(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      request.post('/design-drafts', {
        page_type: pageType,
        design_id: designId ?? null,
        draft_data: parsed.data,
      }).catch(() => {});
    } catch {}
  }, [key, pageType, designId]);

  // 丢弃草稿
  const discardDraft = useCallback(() => {
    Modal.confirm({
      title: '确认丢弃草稿',
      content: '丢弃后未保存的修改将无法恢复，确定吗？',
      okText: '确认丢弃',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: () => {
        clearDraft();
        setDraftBar(null);
        if (onDiscard) onDiscard();
      },
    });
  }, [clearDraft, onDiscard]);

  const pendingRecoverRef = useRef(null);

  // 自动恢复：页面加载时检测
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed.data || Object.keys(parsed.data).length === 0) return;

      const hasProducts = (parsed.data?.quoteItems?.length > 0) || (parsed.data?.canvasDevices?.length > 0);
      if (!hasProducts) return;

      if (parsed.save_reason === 'unload') {
        // 浏览器关闭：不自动恢复数据，只显示提示条，等用户手动确认
        pendingRecoverRef.current = parsed.data;
        setDraftBar({
          message: '检测到上次浏览器关闭时有未保存的方案，是否恢复？',
          type: 'manual',
        });
      } else {
        // SPA 切换：静默恢复数据，不显示任何提示
        onRecover(parsed.data);
      }
    } catch (e) { /* corrupted data */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 数据变动即保存（debounce 2s）
  useEffect(() => {
    const timer = setTimeout(() => { saveToLocal('auto'); }, 2000);
    return () => clearTimeout(timer);
  }, [data, saveToLocal]);

  // 定时自动保存到 localStorage（兜底）
  useEffect(() => {
    const timer = setInterval(() => { saveToLocal('auto'); }, autoSaveMs);
    return () => clearInterval(timer);
  }, [saveToLocal, autoSaveMs]);

  // 定时同步到houduan
  useEffect(() => {
    const timer = setInterval(() => { syncToBackend(); }, syncMs);
    return () => clearInterval(timer);
  }, [syncToBackend, syncMs]);

  // 组件卸载时保存（SPA 路由切换）
  useEffect(() => {
    return () => { saveToLocal('auto'); };
  }, [saveToLocal]);

  // beforeunload 保存（关闭标签页/刷新时）—— 标记 unload
  useEffect(() => {
    const onBeforeUnload = () => {
      if (sessionStorage.getItem('draft_skip_save') === '1') {
        sessionStorage.removeItem('draft_skip_save');
        return;
      }
      saveToLocal('unload');
      try {
        const raw = localStorage.getItem(key);
        if (raw && navigator.sendBeacon) {
          const parsed = JSON.parse(raw);
          const blob = new Blob([JSON.stringify({
            page_type: pageType,
            design_id: designId ?? null,
            draft_data: parsed.data,
            save_reason: 'unload',
          })], { type: 'application/json' });
          navigator.sendBeacon('/api/design-drafts', blob);
        }
      } catch {}
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [key, pageType, designId, saveToLocal]);

  // 保存成功后清除草稿，记录数据指纹
  useEffect(() => {
    if (isSaved) {
      lastSavedHashRef.current = JSON.stringify(dataRef.current?.quoteItems);
      clearDraft();
      setDraftBar(null);
    }
  }, [isSaved, clearDraft]);

  // 渲染提示条组件
  const DraftBar = draftBar ? (
    <div style={{
      background: '#e6f7ff', border: '1px solid #91d5ff',
      borderRadius: 6, padding: '8px 16px', margin: '6px 12px 0',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    }}>
      <span style={{ color: '#007AFF', fontSize: 13 }}>{draftBar.message}</span>
      <span style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button
          onClick={discardDraft}
          style={{
            background: '#fff', border: '1px solid #d9d9d9', borderRadius: 4,
            cursor: 'pointer', fontSize: 12, padding: '2px 12px',
          }}
        >不恢复</button>
        <button
          onClick={() => {
            if (pendingRecoverRef.current) {
              onRecover(pendingRecoverRef.current);
              pendingRecoverRef.current = null;
            }
            setDraftBar(null);
          }}
          style={{
            background: '#007AFF', border: 'none', borderRadius: 4,
            color: '#fff', cursor: 'pointer', fontSize: 12, padding: '2px 12px',
          }}
        >恢复</button>
      </span>
    </div>
  ) : null;

  return { discardDraft, DraftBar };
}
