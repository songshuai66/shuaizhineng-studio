import { create } from 'zustand';
import request from '../utils/request';
import { FOLLOW_STATUSES, FOLLOW_STATUS_COLOR_MAP } from '../config/customerFields';

const TYPE_TO_FIELD_KEY = {
  business_category: 'business_category',
  room_type: 'room_type',
  lost_reason: 'lost_reason',
  // customer_status / appointment_status / store / price_level 已随旧模块废弃
  payment_method: 'payment_method',
  settlement_account: 'settlement_account',
  follow_method: 'follow_method',
  follow_timeout: 'follow_timeout',
  expense_category: 'expense_category',
  delivery_status: 'delivery_status',
  project_status: 'project_status',
  service_priority: 'service_priority',
  movement_type: 'movement_type',
};

export const useCustomerSettingsStore = create((set, get) => ({
  optionsMap: {},
  serviceStatusTemplates: {},
  statusInfoNodes: {
    follow_status: FOLLOW_STATUSES.map(s => ({ node_name: s.name, color: s.color, sort_order: s.sortOrder })),
  },
  categoryConfigs: { follow_status: { visible: 1, required: 0 } },
  followStatusColorMap: { ...FOLLOW_STATUS_COLOR_MAP },
  loading: false,
  fetched: false,

  fetchOptions: async () => {
    const { fetched, loading } = get();
    if (fetched || loading) return;
    set({ loading: true });

    try {
      const res = await request.get('/dictionaries', { params: { pageSize: 500 } });
      const dictData = res.data?.list || res.data || [];

      const grouped = {};
      dictData.forEach(item => {
        if (item.status !== 1 && item.status !== undefined) return;
        if (!grouped[item.type]) grouped[item.type] = [];
        grouped[item.type].push({ label: item.label, value: item.value || item.label });
      });

      const mapped = {};
      Object.entries(TYPE_TO_FIELD_KEY).forEach(([dictType, fieldKey]) => {
        if (grouped[dictType]) mapped[fieldKey] = grouped[dictType];
      });

      // business_category from project_categories
      try {
        const tplRes = await request.get('/project-categories');
        const tplList = tplRes.data?.list || tplRes.data || [];
        if (tplList.length > 0) {
          const names = [...new Set(tplList.filter(t => t.status === 1).map(t => t.name).filter(Boolean))];
          if (names.length > 0) mapped['business_category'] = names.map(n => ({ label: n, value: n }));
        }
      } catch { /* fallback to dictionaries data */ }

      set({ optionsMap: mapped });

      // Parallel: service status templates + category configs
      // 跟进状态已是前端常量，不再从 API 加载
      const [ssRes, ccResult] = await Promise.allSettled([
        request.get('/service-status-templates', { params: { parent_type: 'business_line' } }),
        request.get('/status-category-configs'),
      ]);

      if (ssRes.status === 'fulfilled') {
        const ssData = ssRes.value.data?.data || ssRes.value.data || {};
        set({ serviceStatusTemplates: ssData });
      }

      // 跟进状态选项和颜色已在初始 state 中由 FOLLOW_STATUSES 常量生成，无需从 API 加载

      if (ccResult.status === 'fulfilled') {
        set({ categoryConfigs: ccResult.value.data?.data || ccResult.value.data || { follow_status: { visible: 1, required: 0 } } });
      }
    } catch (err) {
      console.warn('字典API加载失败:', err);
      set({ serviceStatusTemplates: {} });
    } finally {
      set({ loading: false, fetched: true });
    }
  },

  getServiceStatusOptions: (businessLine) => {
    const { serviceStatusTemplates } = get();
    if (!businessLine || !serviceStatusTemplates[businessLine]) return [];
    return serviceStatusTemplates[businessLine].map(item => ({
      label: item.node_name,
      value: item.node_name,
    }));
  },

  getCategoryConfig: (parentType) => {
    const { categoryConfigs } = get();
    return categoryConfigs[parentType] || { visible: 1, required: 0 };
  },

  getVisibleStatusNodes: (parentType) => {
    const { categoryConfigs, statusInfoNodes } = get();
    const cfg = categoryConfigs[parentType];
    if (cfg && cfg.visible === 0) return [];
    return statusInfoNodes[parentType] || [];
  },

  refresh: () => {
    set({ fetched: false, loading: false });
    get().fetchOptions();
  },
}));
