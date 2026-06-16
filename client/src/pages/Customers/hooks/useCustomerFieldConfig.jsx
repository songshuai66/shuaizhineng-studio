import { useState, useEffect, useRef, useMemo } from 'react';
import request from '../../../utils/request';
import { FORM_REQUIRED_FIELD_KEYS } from '../../../config/customerFields';
import { DEFAULT_PAGE_ORDER, SYSTEM_FIELD_MANIFEST } from '../../../config/customerFieldDefaults';

export function useCustomerFieldConfig({ optionsMap = {}, pageKey = 'customer_pool', formPageKey = 'add_customer' } = {}) {
  const [apiExtFields, setApiExtFields] = useState([]);
  const [filterableFields, setFilterableFields] = useState([]);
  const [fieldPermissions, setFieldPermissions] = useState({});
  const [seeded, setSeeded] = useState(0); // 触发 formDisplayConfig 重算
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    request.get('/field-permissions')
      .then(res => { if (mountedRef.current) setFieldPermissions(res.data || {}); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    request.get('/customer-field-configs').then(res => {
      if (!mountedRef.current) return;
      const apiFields = (res.data || []).map(f => ({
        id: f.id,
        name: f.field_label,
        field_key: f.field_key,
        type: f.field_type || 'text',
        required: f.required === 1 || f.required === true,
        visible: f.visible === 1 || f.visible === true,
        section: f.section || '拓展信息',
        options: f.options,
        is_filterable: f.is_filterable === 1 || f.is_filterable === true,
        filter_options: f.filter_options,
        sort_order: f.sort_order || 0,
        is_system: false,
      }));
      // 表单字段排序使用 formPageKey 的 display_order，未在 order 中的按 DB sort_order
      try {
        const order = JSON.parse(localStorage.getItem(`display_order_${formPageKey}`) || '[]');
        if (order.length > 0) {
          const rank = {};
          const maxRank = order.length;
          order.forEach((key, i) => { rank[key] = i; });
          apiFields.sort((a, b) => {
            const aRank = rank[a.field_key];
            const bRank = rank[b.field_key];
            if (aRank !== undefined && bRank !== undefined) return aRank - bRank;
            if (aRank !== undefined) return -1;
            if (bRank !== undefined) return 1;
            return (a.sort_order ?? maxRank) - (b.sort_order ?? maxRank);
          });
        }
      } catch {}
      if (!mountedRef.current) return;
      setApiExtFields(apiFields);
      setFilterableFields(apiFields);

      // 确保系统字段写入 DB（幂等，缺失检测）
      const existingKeys = new Set(apiFields.map(f => f.field_key));
      const missingFields = SYSTEM_FIELD_MANIFEST
        .filter(f => !existingKeys.has(f.field_key))
        .map(f => ({ field_key: f.field_key, field_label: f.name, section: f.section }));
      if (missingFields.length > 0) {
        request.post('/customer-field-configs/ensure-system-fields', { fields: missingFields }).catch(() => {});
      }

      // 补种 localStorage：如果本地缓存为空，从数据库（API）加载并写入 localStorage
      const pages = ['customer_pool', 'my_customers', 'add_customer'];
      pages.forEach(page => {
        const configKey = `display_config_${page}`;
        const orderKey = `display_order_${page}`;
        // 显隐配置
        if (!localStorage.getItem(configKey)) {
          const config = {};
          apiFields.forEach(f => {
            let pc = {};
            try { if (f.page_config) pc = typeof f.page_config === 'string' ? JSON.parse(f.page_config) : f.page_config; } catch {}
            if (pc[page]) {
              config[f.field_key] = pc[page];
            }
          });
          if (Object.keys(config).length > 0) {
            localStorage.setItem(configKey, JSON.stringify(config));
          }
        }
        // 排序：用该页面的默认排序，只保留 API 中存在的字段
        if (!localStorage.getItem(orderKey)) {
          const defaultOrder = DEFAULT_PAGE_ORDER[page] || [];
          const apiKeys = new Set(apiFields.map(f => f.field_key));
          const order = defaultOrder.filter(k => apiKeys.has(k));
          // 追加密默认排序中没有的 API 字段
          apiFields.forEach(f => { if (!order.includes(f.field_key)) order.push(f.field_key); });
          if (order.length > 0) {
            localStorage.setItem(orderKey, JSON.stringify(order));
          }
        }
      });
      setSeeded(n => n + 1); // 触发 useMemo 重算
    }).catch(() => {});
  }, []);

  // 读取新增客户表单的显示配置（控制字段显隐）
  const formDisplayConfig = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(`display_config_${formPageKey}`) || '{}'); } catch { return {}; }
  }, [formPageKey, seeded]);

  function isFormFieldVisible(fieldKey) {
    if (FORM_REQUIRED_FIELD_KEYS.has(fieldKey)) return true;
    const cfg = formDisplayConfig[fieldKey];
    return cfg ? cfg.display !== false : true;
  }

  const allCustomerFields = useMemo(() => apiExtFields, [apiExtFields]);

  // 表格列配置：按 pageKey 对应的 display_order 排序，只保留 visible=true 的字段
  const tableFieldConfigs = useMemo(() => {
    if (apiExtFields.length === 0) return [];
    try {
      const order = JSON.parse(localStorage.getItem(`display_order_${pageKey}`) || '[]');
      if (order.length === 0) return apiExtFields.filter(f => f.visible !== false);
      const rank = {};
      order.forEach((key, i) => { rank[key] = i; });
      const sorted = [...apiExtFields].sort((a, b) => {
        const aRank = rank[a.field_key];
        const bRank = rank[b.field_key];
        if (aRank !== undefined && bRank !== undefined) return aRank - bRank;
        if (aRank !== undefined) return -1;
        if (bRank !== undefined) return 1;
        return (a.sort_order ?? 999) - (b.sort_order ?? 999);
      });
      return sorted.filter(f => f.visible !== false);
    } catch {
      return apiExtFields.filter(f => f.visible !== false);
    }
  }, [apiExtFields, pageKey, seeded]);

  const fieldLabelMap = useMemo(() => {
    const map = {
      name: '客户姓名', phone: '电话',
      business_category: '业务类别',
      follow_status: '跟进状态',
      customer_demand: '客户需求', attachments: '附件上传', created_at: '创建时间', updated_at: '更新时间',
      creator_name: '创建者', customer_manager_name: '客户经理',
    };
    apiExtFields.forEach(f => { map[f.field_key] = f.name; });
    return map;
  }, [apiExtFields]);

  // 不在动态区域渲染的字段（JSX硬编码或特殊组件）
  const HARDCODED = new Set(['follow_status', 'attachments', 'customer_demand']);
  // 系统自动填充字段（创建者=当前用户，客户经理=管理者分配，最近客户经理=系统自动追踪），不须用户手填
  const FORM_AUTO = new Set(['customer_manager_id', 'creator_name', 'last_manager_name']);

  const basicVisibleFields = useMemo(() =>
    apiExtFields.filter(f => f.visible !== 0 && (f.section || '基本信息') === '基本信息' && isFormFieldVisible(f.field_key) && !HARDCODED.has(f.field_key) && !FORM_AUTO.has(f.field_key)),
  [apiExtFields, formDisplayConfig]);

  const houseVisibleFields = useMemo(() =>
    apiExtFields.filter(f => f.visible !== 0 && f.section === '房屋信息' && isFormFieldVisible(f.field_key) && !HARDCODED.has(f.field_key)),
  [apiExtFields, formDisplayConfig]);

  const extendVisibleFields = useMemo(() =>
    apiExtFields.filter(f => f.visible !== 0 && f.section === '拓展信息' && isFormFieldVisible(f.field_key) && !HARDCODED.has(f.field_key)),
  [apiExtFields, formDisplayConfig]);

  function getFilterOptions(field) {
    let opts = [];
    try {
      const raw = field.filter_options;
      opts = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
    } catch { opts = []; }
    if (opts.length > 0 && typeof opts[0] === 'string') opts = opts.map(o => ({ label: o, value: o }));
    return opts;
  }

  function getOptions(fieldKey) {
    return apiExtFields.find(f => f.field_key === fieldKey);
  }

  function getFieldOptions(field) {
    let opts = [];
    try {
      const raw = field.options;
      opts = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
    } catch { opts = []; }
    if (opts.length > 0 && typeof opts[0] === 'string') opts = opts.map(o => ({ label: o, value: o }));
    return opts;
  }

  function hasSelectableOpts(field) {
    if (field.is_filterable) {
      try {
        const raw = field.filter_options;
        const opts = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
        if (opts.length > 0) return true;
      } catch {}
    }
    try {
      const raw = field.options;
      const opts = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : [];
      return opts.length > 0;
    } catch { return false; }
  }

  return {
    apiExtFields, filterableFields,
    fieldPermissions,
    allCustomerFields, fieldLabelMap,
    tableFieldConfigs,
    basicVisibleFields,
    houseVisibleFields, extendVisibleFields,
    formDisplayConfig,
    getFilterOptions, getOptions, getFieldOptions, hasSelectableOpts,
  };
}
