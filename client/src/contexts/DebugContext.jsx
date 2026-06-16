import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const DebugContext = createContext(null);

const STORAGE_KEY = 'debug_mode_enabled';

let tooltipEl = null;
let contextMenuEl = null;
let currentTarget = null;
// 当前挂载的容器（用于在弹窗内外切换时重新挂载）
let currentMountContainer = null;

const TOOLTIP_STYLE = `
  position: fixed; z-index: 99999; pointer-events: auto;
  background: #1d1d1f; color: #fff; padding: 6px 12px;
  border-radius: 6px; font-size: 13px; line-height: 1.6;
  font-family: 'SF Mono','Fira Code','Consolas','Monaco',monospace;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35); display: none;
  max-width: 420px; white-space: nowrap; user-select: text;
  cursor: text;
`;

const MENU_STYLE = `
  position: fixed; z-index: 99999;
  background: #1d1d1f; border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.4);
  display: none; overflow: hidden;
  min-width: 100px;
`;

// 找到合适的挂载容器：如果在弹窗内，挂到弹窗容器上，否则挂到 body
function getMountContainer(el) {
  const modalWrap = el.closest('.ant-modal-wrap');
  if (modalWrap) return modalWrap;
  const drawer = el.closest('.ant-drawer-content');
  if (drawer) return drawer;
  return document.body;
}

function ensureMounted(el) {
  const container = getMountContainer(el);
  // 如果切换了容器，重新挂载
  if (currentMountContainer !== container) {
    if (tooltipEl && tooltipEl.parentElement) {
      tooltipEl.remove();
    }
    if (contextMenuEl && contextMenuEl.parentElement) {
      contextMenuEl.remove();
    }
    currentMountContainer = container;
  }
  // 确保 tooltip 和 menu 在容器内
  if (tooltipEl && !tooltipEl.parentElement) {
    container.appendChild(tooltipEl);
  }
  if (contextMenuEl && !contextMenuEl.parentElement) {
    container.appendChild(contextMenuEl);
  }
}

function getTooltip() {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = '__debug_tooltip';
    tooltipEl.style.cssText = TOOLTIP_STYLE;
    document.body.appendChild(tooltipEl);
    currentMountContainer = document.body;
  }
  return tooltipEl;
}

function getContextMenu() {
  if (!contextMenuEl) {
    contextMenuEl = document.createElement('div');
    contextMenuEl.id = '__debug_context_menu';
    contextMenuEl.style.cssText = MENU_STYLE;
    document.body.appendChild(contextMenuEl);
    currentMountContainer = document.body;
  }
  return contextMenuEl;
}

function showTooltip(e) {
  const el = e.target.closest('[data-dev]');
  if (!el) return;
  currentTarget = el;
  ensureMounted(el);
  const tip = getTooltip();
  tip.textContent = el.getAttribute('data-dev');
  tip.style.display = 'block';
  positionTooltip(e, tip);
}

function hideTooltip() {
  currentTarget = null;
  const tip = getTooltip();
  tip.style.display = 'none';
}

function positionTooltip(e, tip) {
  const gap = 8;
  let x = e.clientX + gap;
  let y = e.clientY - 32;

  const rect = tip.getBoundingClientRect();
  if (x + rect.width > window.innerWidth - 10) {
    x = e.clientX - rect.width - gap;
  }
  if (y < 10) y = e.clientY + 16;
  if (y + rect.height > window.innerHeight - 10) {
    y = window.innerHeight - rect.height - 10;
  }

  tip.style.left = x + 'px';
  tip.style.top = y + 'px';
}

function copyToClipboard(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1;';
  textarea.setAttribute('readonly', '');
  document.body.appendChild(textarea);
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, 9999);
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  }
  document.body.removeChild(textarea);
  return success;
}

function showContextMenu(e) {
  const el = e.target.closest('[data-dev]');
  if (!el) return;
  e.preventDefault();
  ensureMounted(el);

  const menu = getContextMenu();
  const text = el.getAttribute('data-dev');
  const label = text.split('|')[0].trim();
  const key = text.includes('|') ? text.split('|')[1].trim() : '';

  menu.innerHTML = `
    <div style="padding: 6px 12px; font-size: 11px; color: #999; font-family: 'SF Mono','Fira Code','Consolas',monospace; border-bottom: 1px solid #333; word-break: break-all;">
      路径：${label}<br>key：<span style="color: #007AFF;">${key}</span>
    </div>
    <button id="__debug_copy_path" style="
      display: block; width: 100%; padding: 8px 16px;
      background: transparent; border: none; color: #fff;
      font-size: 13px; cursor: pointer; text-align: left;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    ">复制路径</button>
    <button id="__debug_copy_key" style="
      display: block; width: 100%; padding: 8px 16px;
      background: transparent; border: none; color: #fff;
      font-size: 13px; cursor: pointer; text-align: left;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    ">复制 key</button>
  `;

  menu.style.display = 'block';
  menu.style.left = e.clientX + 'px';
  menu.style.top = e.clientY + 'px';

  const mRect = menu.getBoundingClientRect();
  if (mRect.right > window.innerWidth - 8) {
    menu.style.left = (e.clientX - mRect.width) + 'px';
  }
  if (mRect.bottom > window.innerHeight - 8) {
    menu.style.top = (e.clientY - mRect.height) + 'px';
  }

  const setCopied = (btn) => {
    btn.textContent = '已复制!';
    btn.style.color = '#30d158';
    setTimeout(() => hideContextMenu(), 600);
  };

  const btnPath = document.getElementById('__debug_copy_path');
  const btnKey = document.getElementById('__debug_copy_key');
  if (btnPath) btnPath.addEventListener('click', () => { if (copyToClipboard(label)) setCopied(btnPath); });
  if (btnKey) btnKey.addEventListener('click', () => { if (copyToClipboard(key)) setCopied(btnKey); });
}

function hideContextMenu() {
  const menu = getContextMenu();
  menu.style.display = 'none';
}

export function DebugProvider({ children }) {
  const [debugMode, setDebugMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleDebug = useCallback(() => {
    setDebugMode(prev => {
      const next = !prev;
      try { localStorage.setItem(STORAGE_KEY, String(next)); } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const onMouseOut = (e) => {
      if (currentTarget && !currentTarget.contains(e.relatedTarget)) {
        hideTooltip();
      }
    };

    const onMouseMove = (e) => {
      if (currentTarget) {
        positionTooltip(e, getTooltip());
      }
    };

    const onClick = (e) => {
      if (!e.target.closest('#__debug_context_menu')) {
        hideContextMenu();
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') hideContextMenu();
    };

    if (debugMode) {
      document.body.classList.add('debug-on');
      document.addEventListener('mouseover', showTooltip, true);
      document.addEventListener('mouseout', onMouseOut, true);
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('contextmenu', showContextMenu, true);
      document.addEventListener('click', onClick, true);
      document.addEventListener('keydown', onKeyDown, true);
    } else {
      document.body.classList.remove('debug-on');
      document.removeEventListener('mouseover', showTooltip, true);
      document.removeEventListener('mouseout', onMouseOut, true);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('contextmenu', showContextMenu, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
      hideTooltip();
      hideContextMenu();
    }

    return () => {
      document.body.classList.remove('debug-on');
      document.removeEventListener('mouseover', showTooltip, true);
      document.removeEventListener('mouseout', onMouseOut, true);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('contextmenu', showContextMenu, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
      hideTooltip();
      hideContextMenu();
    };
  }, [debugMode]);

  return (
    <DebugContext.Provider value={{ debugMode, toggleDebug }}>
      {children}
    </DebugContext.Provider>
  );
}

export function useDebug() {
  const ctx = useContext(DebugContext);
  if (!ctx) throw new Error('useDebug must be used within DebugProvider');
  return ctx;
}
