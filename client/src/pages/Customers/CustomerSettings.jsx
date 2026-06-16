import { useState, useEffect, useRef } from 'react';
import { Tabs, Switch, Card, Typography, Button, Modal, Input, Select, Space, Tag, Divider, message } from 'antd';
import { PlusOutlined, LockOutlined, FormOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import DraggableTable from '../../components/DraggableTable';
import FilterOptionsEditor from './components/FilterOptionsEditor';
import TimeoutSettingsPanel from './components/TimeoutSettingsPanel';
import { useCustomerSettings } from '../../hooks/useCustomerSettings';
import { CORE_VISIBLE_KEYS, FORM_REQUIRED_FIELD_KEYS } from '../../config/customerFields';
import { DEFAULT_PAGE_ORDER, DEFAULT_PAGE_CONFIG, SYSTEM_FIELD_MANIFEST } from '../../config/customerFieldDefaults';

const { Title, Text } = Typography;

// 页面配置（仅保留活跃页面）
const PAGE_DISPLAY_KEYS = {
  'customer_pool': '客户池',
  'my_customers': '我的客户',
  'add_customer': '新增客户',
};

// 系统锁定字段：从 SYSTEM_FIELD_MANIFEST 派生（单一数据源）
const SYSTEM_LOCKED_FIELDS = SYSTEM_FIELD_MANIFEST;
const SYSTEM_LOCKED_KEYS = new Set(SYSTEM_LOCKED_FIELDS.map(f => f.field_key));

const SECTION_ORDER = { '基本信息': 0, '房屋信息': 1, '状态信息': 2, '拓展信息': 3 };

// 新增客户表单中的分区（不含状态信息，仅编辑时显示）
const FORM_SECTIONS = [
  { key: '基本信息', label: '基本信息', color: '#007AFF', iconBg: '#e8f4fd' },
  { key: '房屋信息', label: '房屋信息', color: '#34C759', iconBg: '#e8f8ed' },
  { key: '拓展信息', label: '拓展信息', color: '#5856D6', iconBg: '#eeeefc' },
];
const FORM_SECTION_KEYS = new Set(FORM_SECTIONS.map(s => s.key));

// 新增客户表单中不显示的字段（系统自动填充，不由用户填写）
const FORM_HIDDEN_KEYS = new Set(['customer_manager_id', 'creator_name', 'last_manager_name']);

const FIELD_TYPE_OPTIONS = [
  { label: '文本', value: 'text' },
  { label: '数字', value: 'number' },
  { label: '日期', value: 'date' },
  { label: '下拉选项', value: 'select' },
];

function getStored(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function setStored(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function getStoredArray(key) {
  try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; }
}
function setStoredArray(key, data) { localStorage.setItem(key, JSON.stringify(data)); }

function getFieldSource(fieldKey) {
  if (SYSTEM_LOCKED_KEYS.has(fieldKey)) return 'system';
  return 'custom';
}

const CustomerSettings = () => {
  const [activeSection, setActiveSection] = useState('display');
  const [activePage, setActivePage] = useState('customer_pool');
  const [allFields, setAllFields] = useState([]);
  const [configs, setConfigs] = useState({});
  const [sortOrder, setSortOrder] = useState([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [newField, setNewField] = useState({ name: '', field_key: '', type: 'text', section: '拓展信息' });
  const { optionsMap, refresh: refreshOptions } = useCustomerSettings();
  const isAdmin = true;
  const [isGlobalMode, setIsGlobalMode] = useState(false);

  // 用 ref 保持最新值，解决 syncToApi 闭包陷阱（setTimeout 内读到旧 state）
  const configsRef = useRef(configs);
  const sortOrderRef = useRef(sortOrder);
  const allFieldsRef = useRef(allFields);
  configsRef.current = configs;
  sortOrderRef.current = sortOrder;
  allFieldsRef.current = allFields;

  // 将 API 返回的 page_config JSON 展开到每页的 display_config
  const buildConfigFromApi = (apiFields) => {
    const configs = {};
    Object.keys(PAGE_DISPLAY_KEYS).forEach(k => { configs[k] = {}; });
    apiFields.forEach(f => {
      let pc = {};
      try { if (f.page_config) pc = typeof f.page_config === 'string' ? JSON.parse(f.page_config) : f.page_config; } catch {}
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        if (pc[k]) configs[k][f.field_key] = pc[k];
      });
    });
    return configs;
  };

  // 从 API 的 sort_order 构建排序
  const buildOrderFromApi = (allFields) => {
    return allFields
      .sort((a, b) => (a.api_sort_order ?? 999) - (b.api_sort_order ?? 999))
      .map(f => f.field_key);
  };

  const fetchFieldConfigs = () => {
    const baseFields = [...SYSTEM_LOCKED_FIELDS];

    Promise.all([
      request.get('/customer-field-configs'),
      request.get('/status-category-configs'),
    ]).then(([fieldRes, ccRes]) => {
      const apiRaw = fieldRes.data || [];
      const apiFields = apiRaw
        .filter(f => f.visible === 1 || f.visible === true)
        .map(f => ({
          id: f.id,
          field_key: f.field_key,
          name: f.field_label,
          type: f.field_type || 'text',
          section: f.section || '拓展信息',
          source: 'custom',
          is_filterable: f.is_filterable,
          api_sort_order: f.sort_order || 0,
          page_config: f.page_config,
        }));

      const categoryConfigs = (ccRes.data?.data || ccRes.data || {});

      const merged = [];
      baseFields.forEach(f => {
        const ccKeyMap = { follow_status: 'follow_status' };
        const ccKey = ccKeyMap[f.field_key];
        if (ccKey) {
          const cfg = categoryConfigs[ccKey];
          if (cfg && cfg.visible === 0) return;
        }
        merged.push({ ...f, source: getFieldSource(f.field_key) });
      });

      apiFields.forEach(f => {
        if (!merged.find(ff => ff.field_key === f.field_key)) {
          merged.push({ ...f, source: 'custom' });
        }
      });

      const baseFieldPos = {};
      baseFields.forEach((f, i) => { baseFieldPos[f.field_key] = i; });

      merged.sort((a, b) => {
        const so = (SECTION_ORDER[a.section] ?? 99) - (SECTION_ORDER[b.section] ?? 99);
        if (so !== 0) return so;
        const aBase = baseFieldPos[a.field_key] ?? 999;
        const bBase = baseFieldPos[b.field_key] ?? 999;
        if (aBase !== bBase) return aBase - bBase;
        return (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, 'zh');
      });

      setAllFields(merged);
      // 合并 API + localStorage：localStorage 优先（用户最近操作），API 补底
      const apiConfigs = buildConfigFromApi(apiFields);
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        const localCfg = getStored(`display_config_${k}`);
        if (Object.keys(localCfg).length > 0) {
          // localStorage 有数据 → 覆盖 API（用户最近手动改过）
          apiConfigs[k] = { ...apiConfigs[k], ...localCfg };
        }
        // API 有但 localStorage 没有 → 保留 API 数据（可能是其他端同步的）
        // 都没有 → 空对象（getDisplay 用 CORE_VISIBLE_KEYS 兜底）
      });
      setConfigs(apiConfigs);
      // 排序：localStorage > 硬编码默认 > API > 系统兜底
      const orderFromApi = buildOrderFromApi(apiFields);
      const localOrder = getStoredArray(`display_order_${activePage}`);
      const mergedOrderKeys = merged.map(f => f.field_key);
      // API 标准排序（最后兜底）
      const apiCanonical = [...new Set([...orderFromApi, ...mergedOrderKeys])];
      // 当前页面排序
      const currentPageOrder = (localOrder && localOrder.length > 0)
        ? [...new Set([...localOrder, ...mergedOrderKeys])]               // 1. localStorage
        : (DEFAULT_PAGE_ORDER[activePage]
          ? [...new Set([...DEFAULT_PAGE_ORDER[activePage], ...mergedOrderKeys])] // 2. 硬编码默认
          : apiCanonical);                                                 // 3. API 兜底
      setSortOrder(currentPageOrder);
      // 其他页面：只在无 localStorage 时初始化（优先用硬编码默认，其次 API）
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        if (k === activePage) return;
        const existing = getStoredArray(`display_order_${k}`);
        if (!existing || existing.length === 0) {
          const def = DEFAULT_PAGE_ORDER[k];
          setStoredArray(`display_order_${k}`, def
            ? [...new Set([...def, ...mergedOrderKeys])]
            : apiCanonical);
        }
      });
    }).catch(() => {
      const sorted = [...baseFields];
      sorted.sort((a, b) => {
        const so = (SECTION_ORDER[a.section] ?? 99) - (SECTION_ORDER[b.section] ?? 99);
        if (so !== 0) return so;
        return baseFields.findIndex(f => f.field_key === a.field_key) - baseFields.findIndex(f => f.field_key === b.field_key);
      });
      setAllFields(sorted.map(f => ({ ...f, source: getFieldSource(f.field_key) })));
      // 加载失败时回退 localStorage
      const fbConfigs = {};
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        fbConfigs[k] = getStored(`display_config_${k}`);
      });
      setConfigs(fbConfigs);
      const localOrder = getStoredArray(`display_order_${activePage}`);
      const fbOrder = localOrder || DEFAULT_PAGE_ORDER[activePage] || sorted.map(f => f.field_key);
      setSortOrder(fbOrder);
      // 同样初始化 localStorage 兜底排序（优先用硬编码默认）
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        const existing = getStoredArray(`display_order_${k}`);
        if (!existing || existing.length === 0) {
          setStoredArray(`display_order_${k}`, DEFAULT_PAGE_ORDER[k] || fbOrder);
        }
      });
    });
  };

  useEffect(() => {
    fetchFieldConfigs();
  }, []);

  useEffect(() => {
    const order = getStoredArray(`display_order_${activePage}`);
    if (order && order.length > 0) {
      setSortOrder(order);
    } else {
      // 无有效本地排序 → 从 allFields 计算默认顺序
      const fields = allFieldsRef.current;
      if (fields.length > 0) {
        const defaultOrder = fields.map(f => f.field_key);
        setSortOrder(defaultOrder);
        setStoredArray(`display_order_${activePage}`, defaultOrder);
      }
    }
  }, [activePage]);

  const currentConfig = configs[activePage] || {};

  const orderedFields = (() => {
    if (sortOrder.length === 0) return allFields;
    const map = {};
    allFields.forEach(f => { map[f.field_key] = f; });
    const result = [];
    sortOrder.forEach(key => {
      if (map[key]) { result.push(map[key]); delete map[key]; }
    });
    Object.values(map).forEach(f => result.push(f));
    return result;
  })();

  // 将当前配置同步到 API（通过 ref 读取最新值，避免闭包陷阱）
  const syncToApi = () => {
    const currentConfigs = configsRef.current;
    const currentAllFields = allFieldsRef.current;
    const currentSortOrder = sortOrderRef.current;
    const all = {};
    Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
      all[k] = currentConfigs[k] || {};
    });
    // 构建每个字段的 page_config 和 sort_order
    const fieldMap = {};
    currentAllFields.forEach(f => {
      fieldMap[f.field_key] = { id: f.id, field_key: f.field_key };
    });
    const updates = [];
    // sort_order 来自当前排序
    currentSortOrder.forEach((key, i) => {
      if (fieldMap[key]) {
        fieldMap[key].sort_order = i;
        fieldMap[key].used = true;
      }
    });
    // page_config 来自 configs
    Object.entries(fieldMap).forEach(([key, info]) => {
      const pc = {};
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        const cfg = (currentConfigs[k] || {})[key];
        if (cfg) pc[k] = cfg;
      });
      if (info.id || Object.keys(pc).length > 0 || info.sort_order !== undefined) {
        updates.push({
          id: info.id,
          field_key: key,
          sort_order: info.sort_order ?? 999,
          page_config: JSON.stringify(pc),
        });
      }
    });
    if (updates.length > 0) {
      request.put('/customer-field-configs/batch', { fields: updates, is_global: isGlobalMode }).catch(() => {});
    }
  };

  const handleToggle = (fieldKey, type) => {
    const key = `display_config_${activePage}`;
    const updated = { ...currentConfig };
    if (!updated[fieldKey]) updated[fieldKey] = { display: getDisplay(fieldKey), search: getSearch(fieldKey) };
    updated[fieldKey] = { ...updated[fieldKey], [type]: !updated[fieldKey][type] };
    // 关闭显示时，同步关闭可搜索
    if (type === 'display' && updated[fieldKey].display === false) {
      updated[fieldKey] = { ...updated[fieldKey], search: false };
    }
    setStored(key, updated);
    setConfigs(prev => {
      const next = { ...prev, [activePage]: updated };
      // 延迟同步到 API（等 state 更新后）
      setTimeout(() => syncToApi(), 0);
      return next;
    });
    if (type === 'display' && updated[fieldKey].display !== false) {
      const orderKey = `display_order_${activePage}`;
      const currentOrder = getStoredArray(orderKey) || [];
      if (!currentOrder.includes(fieldKey)) {
        const newOrder = [...currentOrder, fieldKey];
        setStoredArray(orderKey, newOrder);
        setSortOrder(newOrder);
      }
    }
  };

  const getDisplay = (fieldKey) => {
    const cfg = currentConfig[fieldKey];
    if (cfg) return cfg.display !== false;
    // 无 localStorage 配置时：新增表单全显示 → 硬编码默认 → 系统兜底
    if (activePage === 'add_customer') return true;
    const defCfg = DEFAULT_PAGE_CONFIG[activePage]?.[fieldKey];
    if (defCfg) return defCfg.display !== false;
    return CORE_VISIBLE_KEYS.has(fieldKey);
  };

  const getSearch = (fieldKey) => {
    const cfg = currentConfig[fieldKey];
    if (cfg) return cfg.search !== false;
    // 无 localStorage 配置时：硬编码默认 → 系统兜底
    const defCfg = DEFAULT_PAGE_CONFIG[activePage]?.[fieldKey];
    if (defCfg) return defCfg.search !== false;
    return CORE_VISIBLE_KEYS.has(fieldKey);
  };

  const handleSortEnd = (oldIndex, newIndex) => {
    const reordered = [...orderedFields];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    const orderKeys = reordered.map(f => f.field_key);
    setSortOrder(orderKeys);
    setStoredArray(`display_order_${activePage}`, orderKeys);
    setTimeout(() => syncToApi(), 0);
  };

  // 分区排序：仅重排当前 section，其余 section 字段保持原位置
  const handleSectionSortEnd = (sectionKey) => (oldIndex, newIndex) => {
    const sectionFieldKeys = orderedFields
      .filter(f => f.section === sectionKey)
      .map(f => f.field_key);
    if (sectionFieldKeys.length === 0) return;
    const reordered = [...sectionFieldKeys];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    const newOrder = [];
    const seen = new Set();
    FORM_SECTIONS.forEach(sec => {
      if (sec.key === sectionKey) {
        reordered.forEach(k => { newOrder.push(k); seen.add(k); });
      } else {
        orderedFields.filter(f => f.section === sec.key).forEach(f => {
          if (!seen.has(f.field_key)) { newOrder.push(f.field_key); seen.add(f.field_key); }
        });
      }
    });
    sortOrder.filter(k => !FORM_SECTION_KEYS.has(orderedFields.find(f => f.field_key === k)?.section || '')).forEach(k => {
      if (!seen.has(k)) { newOrder.push(k); seen.add(k); }
    });
    setSortOrder(newOrder);
    setStoredArray(`display_order_${activePage}`, newOrder);
  };

  const handleAddField = async () => {
    if (!newField.name.trim()) return;
    const fieldKey = newField.field_key || newField.name.replace(/[^一-龥a-zA-Z0-9]/g, '_').toLowerCase();
    try {
      await request.post('/customer-field-configs', {
        field_key: fieldKey,
        field_label: newField.name.trim(),
        field_type: newField.type,
        section: newField.section,
        visible: 1,
        required: 0,
      });
      // 新增字段默认配置：列表显示开启，搜索关闭
      const defaultCfg = { display: true, search: false };
      Object.keys(PAGE_DISPLAY_KEYS).forEach(k => {
        const cfgKey = `display_config_${k}`;
        const cfg = getStored(cfgKey);
        cfg[fieldKey] = defaultCfg;
        setStored(cfgKey, cfg);
      });
      setAddModalVisible(false);
      setNewField({ name: '', field_key: '', type: 'text', section: '拓展信息' });
      fetchFieldConfigs();
    } catch (e) {
      message.error(e?.message || '添加失败');
    }
  };

  const handleEditField = async () => {
    if (!editingField) return;
    try {
      await request.put(`/customer-field-configs/${editingField.id}`, {
        field_label: editingField.name,
        field_type: editingField.type || 'text',
        section: editingField.section,
      });
      setEditModalVisible(false);
      setEditingField(null);
      fetchFieldConfigs();
    } catch (e) {
      message.error(e?.message || '编辑失败');
    }
  };

  const handleDeleteField = (id) => {
    if (!id) { message.error('无法删除：字段ID缺失'); return; }
    Modal.confirm({
      title: '确认删除',
      content: '删除后该字段将从所有页面中移除，确定要删除吗？',
      okText: '确定删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await request.delete(`/customer-field-configs/${id}`);
          message.success('已删除');
          fetchFieldConfigs();
        } catch (e) {
          message.error(e?.message || '删除失败');
        }
      },
    });
  };

  const sourceBadge = (source) => {
    const map = {
      system: { icon: <LockOutlined />, label: '系统', color: '#8e8e93' },
      custom: { icon: <FormOutlined />, label: '自定义', color: '#34c759' },
    };
    const item = map[source] || map.custom;
    return <Tag icon={item.icon} color={item.color} style={{ fontSize: 11 }}>{item.label}</Tag>;
  };

  const columns = [
    {
      title: '来源', width: 90,
      render: (_, r) => sourceBadge(r.source || getFieldSource(r.field_key)),
    },
    {
      title: '字段名称', dataIndex: 'name', key: 'name',
    },
    {
      title: <span data-dev="设置 > 字段显示 > 列 > 显示开关">显示</span>, width: 60, align: 'center',
      render: (_, r) => <Switch size="small" data-dev={`设置 > 字段显示 > 显示开关 > ${r.field_key}`} checked={getDisplay(r.field_key)} onChange={() => handleToggle(r.field_key, 'display')} />,
    },
    {
      title: <span data-dev="设置 > 字段显示 > 列 > 可搜索开关">可搜索</span>, width: 70, align: 'center',
      render: (_, r) => <Switch size="small" data-dev={`设置 > 字段显示 > 可搜索开关 > ${r.field_key}`} checked={getSearch(r.field_key)} onChange={() => handleToggle(r.field_key, 'search')} />,
    },
    {
      title: <span data-dev="设置 > 字段显示 > 列 > 操作">操作</span>, width: 100,
      render: (_, r) => {
        const source = r.source || getFieldSource(r.field_key);
        if (source === 'system') return <Text type="secondary" style={{ fontSize: 12 }}>锁定</Text>;
        return (
          <Space size={4}>
            <Button type="link" size="small" onClick={() => {
              setEditingField(r);
              setEditModalVisible(true);
            }}>编辑</Button>
            {source === 'custom' && (
              <Button type="link" danger size="small" onClick={() => handleDeleteField(r.id)}>删除</Button>
            )}
          </Space>
        );
      },
    },
  ];

  const addCustomerColumns = [
    {
      title: '来源', width: 90,
      render: (_, r) => sourceBadge(r.source || getFieldSource(r.field_key)),
    },
    {
      title: '字段名称', dataIndex: 'name', key: 'name',
    },
    {
      title: '显示', width: 60, align: 'center',
      render: (_, r) => (
        <Switch
          size="small"
          checked={FORM_REQUIRED_FIELD_KEYS.has(r.field_key) ? true : getDisplay(r.field_key)}
          disabled={FORM_REQUIRED_FIELD_KEYS.has(r.field_key)}
          onChange={() => handleToggle(r.field_key, 'display')}
        />
      ),
    },
    {
      title: '操作', width: 100,
      render: (_, r) => {
        const source = r.source || getFieldSource(r.field_key);
        if (source === 'system' || FORM_REQUIRED_FIELD_KEYS.has(r.field_key)) return <Text type="secondary" style={{ fontSize: 12 }}>锁定</Text>;
        return (
          <Space size={4}>
            <Button type="link" size="small" onClick={() => {
              setEditingField(r);
              setEditModalVisible(true);
            }}>编辑</Button>
            {source === 'custom' && (
              <Button type="link" danger size="small" onClick={() => handleDeleteField(r.id)}>删除</Button>
            )}
          </Space>
        );
      },
    },
  ];

  const sidebarItems = [
    { key: 'display', label: '字段显示', dataDev: '设置 > 侧边栏 > 字段显示' },
    { key: 'filters', label: '筛选选项', dataDev: '设置 > 侧边栏 > 筛选选项' },
    { key: 'timeout', label: '超时策略', dataDev: '设置 > 侧边栏 > 超时策略' },
  ];

  return (
    <div style={{ display: 'flex', gap: 24, minHeight: 'calc(100vh - 200px)' }}>
      {/* 侧边栏 */}
      <div style={{ width: 180, flexShrink: 0 }}>
        <Card size="small" styles={{ body: { padding: 8 } }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {sidebarItems.map(item => (
              <div key={item.key}>
                <div
                  data-dev={item.dataDev}
                  onClick={() => setActiveSection(item.key)}
                  style={{
                    padding: '8px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 14,
                    fontWeight: activeSection === item.key ? 600 : 400,
                    color: activeSection === item.key ? '#007AFF' : '#1d1d1f',
                    background: activeSection === item.key ? '#e8f4fd' : 'transparent',
                    transition: 'all .15s',
                  }}
                >
                  {item.label}
                </div>
                {item.key === 'display' && activeSection === 'display' && (
                  <div style={{ marginLeft: 16, marginTop: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {Object.entries(PAGE_DISPLAY_KEYS).map(([k, v]) => (
                      <div
                        key={k}
                        data-dev={`设置 > 侧边栏 > 字段显示 > ${v}`}
                        onClick={() => setActivePage(k)}
                        style={{
                          padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 13,
                          fontWeight: activePage === k ? 500 : 400,
                          color: activePage === k ? '#007AFF' : '#86868b',
                          background: activePage === k ? '#e8f4fd' : 'transparent',
                        }}
                      >
                        {v}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 内容区 */}
      <div style={{ flex: 1 }}>
        {activeSection === 'display' && (
          <Card
            title={
              <Space>
                <Title level={5} style={{ margin: 0 }}>字段显示 — {PAGE_DISPLAY_KEYS[activePage]}</Title>
              </Space>
            }
            extra={
              <Space>
                {isAdmin && (
                  <Tag color={isGlobalMode ? 'red' : 'blue'} style={{ cursor: 'pointer' }}
                    data-dev={`设置 > 字段显示 > ${isGlobalMode ? '公司默认模式' : '个人偏好模式'}`}
                    onClick={() => setIsGlobalMode(!isGlobalMode)}>
                    {isGlobalMode ? '🔧 公司默认' : '👤 个人偏好'}
                  </Tag>
                )}
                <Button type="primary" size="small" icon={<PlusOutlined />}
                  data-dev="设置 > 字段显示 > 添加字段按钮"
                  onClick={() => {
                    setNewField({ name: '', field_key: '', type: 'text', section: '拓展信息' });
                    setAddModalVisible(true);
                  }}>
                  添加字段
                </Button>
              </Space>
            }
          >
            <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
              拖拽可调整字段排列顺序。🔒 系统字段仅控制显示和搜索，✏️ 自定义字段可自由管理（改名/删除）。添加的新字段会自动同步到所有页面。
            </Text>
            {activePage === 'add_customer' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {FORM_SECTIONS.map(sec => {
                  const secFields = orderedFields.filter(f => f.section === sec.key && FORM_SECTION_KEYS.has(f.section || '') && !FORM_HIDDEN_KEYS.has(f.field_key));
                  if (secFields.length === 0) return null;
                  return (
                    <div key={sec.key} style={{ background: '#fafafa', borderRadius: 10, border: `1px solid ${sec.color}20`, padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <div style={{ width: 4, height: 18, borderRadius: 2, background: sec.color }} />
                        <Text strong style={{ fontSize: 13, color: sec.color }}>{sec.label}</Text>
                        <Text type="secondary" style={{ fontSize: 11 }}>（{secFields.length}个字段）</Text>
                      </div>
                      <DraggableTable
                        dataSource={secFields}
                        columns={addCustomerColumns}
                        rowKey="field_key"
                        pagination={false}
                        size="small"
                        showDragHandle
                        onSortEnd={handleSectionSortEnd(sec.key)}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <DraggableTable
                dataSource={orderedFields}
                columns={columns}
                rowKey="field_key"
                pagination={false}
                size="small"
                showDragHandle
                onSortEnd={handleSortEnd}
              />
            )}
          </Card>
        )}

        {activeSection === 'filters' && (
          <FilterOptionsEditor optionsMap={optionsMap} onRefresh={refreshOptions} />
        )}

        {activeSection === 'timeout' && (
          <TimeoutSettingsPanel />
        )}
      </div>

      {/* 添加字段弹窗 */}
      <Modal
        title="添加自定义字段"
        open={addModalVisible}
        data-dev="设置 > 添加字段弹窗"
        onOk={handleAddField}
        onCancel={() => setAddModalVisible(false)}
        okText="添加"
        cancelText="取消"
        destroyOnHidden
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <Text style={{ fontSize: 13 }}>字段名称</Text>
            <Input
              value={newField.name}
              onChange={e => setNewField({ ...newField, name: e.target.value })}
              placeholder="如：邮箱、预算"
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <Text style={{ fontSize: 13 }}>字段类型</Text>
            <Select
              value={newField.type}
              onChange={v => setNewField({ ...newField, type: v })}
              options={FIELD_TYPE_OPTIONS}
              style={{ width: '100%', marginTop: 4 }}
            />
          </div>
          <div>
            <Text style={{ fontSize: 13 }}>所属分类</Text>
            <Select
              value={newField.section}
              onChange={v => setNewField({ ...newField, section: v })}
              options={[
                { label: '基本信息', value: '基本信息' },
                { label: '房屋信息', value: '房屋信息' },
                { label: '拓展信息', value: '拓展信息' },
              ]}
              style={{ width: '100%', marginTop: 4 }}
            />
          </div>
        </div>
      </Modal>

      {/* 编辑字段弹窗 */}
      <Modal
        title="编辑字段"
        open={editModalVisible}
        data-dev="设置 > 编辑字段弹窗"
        onOk={handleEditField}
        onCancel={() => setEditModalVisible(false)}
        okText="保存"
        cancelText="取消"
        destroyOnHidden
      >
        {editingField && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <Text style={{ fontSize: 13 }}>字段名称</Text>
              <Input
                value={editingField.name}
                onChange={e => setEditingField({ ...editingField, name: e.target.value })}
                style={{ marginTop: 4 }}
              />
            </div>
            <div>
              <Text style={{ fontSize: 13 }}>字段类型</Text>
              <Select
                value={editingField.type || 'text'}
                onChange={v => setEditingField({ ...editingField, type: v })}
                options={FIELD_TYPE_OPTIONS}
                style={{ width: '100%', marginTop: 4 }}
              />
            </div>
            <div>
              <Text style={{ fontSize: 13 }}>所属分类</Text>
              <Select
                value={editingField.section || '拓展信息'}
                onChange={v => setEditingField({ ...editingField, section: v })}
                options={[
                  { label: '基本信息', value: '基本信息' },
                  { label: '房屋信息', value: '房屋信息' },
                  { label: '拓展信息', value: '拓展信息' },
                ]}
                style={{ width: '100%', marginTop: 4 }}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CustomerSettings;
