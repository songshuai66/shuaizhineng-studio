import { useEffect, useRef } from 'react';
import request from '../../../utils/request';

const SYNC_FLAG_KEY = 'field_config_synced_v2';

/**
 * 一次性同步：首次使用时把浏览器 localStorage 里的配置搬到数据库
 * 只在每个浏览器上跑一次。同步成功后会打标记，之后不再触发。
 */
export function useFieldConfigSync() {
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    // 已经同步过了，跳过
    if (localStorage.getItem(SYNC_FLAG_KEY) === 'true') return;

    const pages = ['customer_pool', 'my_customers', 'add_customer'];

    // 收集 display_configs
    const displayConfigs = {};
    let hasData = false;
    pages.forEach(k => {
      try {
        const raw = localStorage.getItem(`display_config_${k}`);
        if (raw) {
          displayConfigs[k] = JSON.parse(raw);
          hasData = true;
        }
      } catch {}
    });

    // 收集 display_orders
    const displayOrders = {};
    pages.forEach(k => {
      try {
        const raw = localStorage.getItem(`display_order_${k}`);
        if (raw) {
          displayOrders[k] = JSON.parse(raw);
          hasData = true;
        }
      } catch {}
    });

    // 没有旧数据，直接标记完成
    if (!hasData) {
      localStorage.setItem(SYNC_FLAG_KEY, 'true');
      return;
    }

    // 发送到后端同步
    request.post('/customer-field-configs/sync', { display_configs: displayConfigs, display_orders: displayOrders })
      .then(() => {
        localStorage.setItem(SYNC_FLAG_KEY, 'true');
        console.log('[FieldConfig] 已从 localStorage 同步到数据库');
      })
      .catch(err => {
        console.warn('[FieldConfig] 同步失败，下次再试:', err?.response?.data?.message || err.message);
      });
  }, []);
}
