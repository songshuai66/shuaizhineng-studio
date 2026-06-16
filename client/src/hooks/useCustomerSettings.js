import { useEffect, useCallback } from 'react';
import { useCustomerSettingsStore } from '../stores/customerSettingsStore';
import request from '../utils/request';

/**
 * 全局客户设置 Hook — 底层由 Zustand store 驱动，5 个页面共享同一份数据。
 * API 兼容旧版 useCustomerSettings，调用方无需修改。
 */
export function useCustomerSettings() {
  const store = useCustomerSettingsStore();

  useEffect(() => {
    store.fetchOptions();
  }, []); // fetchOptions 内部有 fetched 防重保护，不会重复请求

  const getServiceStatusOptions = useCallback((businessLine) => {
    return store.getServiceStatusOptions(businessLine);
  }, [store]);

  const getCategoryConfig = useCallback((parentType) => {
    return store.getCategoryConfig(parentType);
  }, [store]);

  const getVisibleStatusNodes = useCallback((parentType) => {
    return store.getVisibleStatusNodes(parentType);
  }, [store]);

  return {
    optionsMap: store.optionsMap,
    serviceStatusTemplates: store.serviceStatusTemplates,
    getServiceStatusOptions,
    statusInfoNodes: store.statusInfoNodes,
    getVisibleStatusNodes,
    categoryConfigs: store.categoryConfigs,
    getCategoryConfig,
    followStatusColorMap: store.followStatusColorMap,
    loading: store.loading,
    refresh: store.refresh,
  };
}

/**
 * 获取单个分类的选项（同步版本，用于非Hook场景，API 失败时兜底）
 */
export function getCustomerSettingOptions(categoryKey) {
  const DEFAULTS = {
    // customer_source / customer_level 已转为自定义字段，不再预设默认值
    follow_status: [
      { label: '未跟进', value: '未跟进' }, { label: '跟进中', value: '跟进中' },
      { label: '跟进超时', value: '跟进超时' }, { label: '暂停中', value: '暂停中' },
      { label: '已成交', value: '已成交' }, { label: '已丢单', value: '已丢单' },
    ],
    room_type: [
      { label: '客厅', value: '客厅' }, { label: '卧室', value: '卧室' },
      { label: '厨房', value: '厨房' }, { label: '卫生间', value: '卫生间' },
      { label: '阳台', value: '阳台' }, { label: '书房', value: '书房' },
      { label: '餐厅', value: '餐厅' }, { label: '儿童房', value: '儿童房' },
    ],
    lost_reason: [
      { label: '价格太高', value: '价格太高' }, { label: '选择其他公司', value: '选择其他公司' },
      { label: '需求不匹配', value: '需求不匹配' }, { label: '服务不满意', value: '服务不满意' },
      { label: '暂时搁置', value: '暂时搁置' },
    ],
    follow_method: [
      { label: '电话跟进', value: '电话跟进' }, { label: '微信跟进', value: '微信跟进' },
      { label: '上门拜访', value: '上门拜访' }, { label: '短信跟进', value: '短信跟进' },
      { label: '邮件跟进', value: '邮件跟进' },
    ],
    follow_timeout: [
      { label: '1天', value: '1天' }, { label: '3天', value: '3天' },
      { label: '7天', value: '7天' }, { label: '15天', value: '15天' },
      { label: '30天', value: '30天' },
    ],
    // store_info / appointment_status 已随旧模块移除
    payment_method: [
      { label: '现金', value: '现金' }, { label: '银行转账', value: '银行转账' },
      { label: '微信支付', value: '微信支付' }, { label: '支付宝', value: '支付宝' },
      { label: 'POS刷卡', value: 'POS刷卡' }, { label: '分期付款', value: '分期付款' },
    ],
    settlement_account: [
      { label: '公司主账户', value: '公司主账户' },
      { label: '支付宝企业账户', value: '支付宝企业账户' },
      { label: '微信企业账户', value: '微信企业账户' },
    ],
    // customer_status / decoration_style / price_level / delivery_status 已废弃或转为自定义字段
  };

  return DEFAULTS[categoryKey] || [];
}

export default useCustomerSettings;
