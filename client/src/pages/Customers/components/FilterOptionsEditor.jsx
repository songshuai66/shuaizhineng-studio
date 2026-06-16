import { useState, useEffect, useRef } from 'react';
import { Card, Table, Button, Modal, Input, Tag, Space, message, Typography } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import request from '../../../utils/request';

const { Text } = Typography;

// 系统联动字段：选项值来自其他模块，不可在此编辑
const LINKED_FIELD_KEYS = new Set([
  'follow_status', 'service_status', 'business_category',
  'customer_manager_id', 'project_id', 'project_status',
]);

// 客户模块可编辑的字典类筛选字段（key → 中文名 + 字典type）
// 后续新增筛选字段只需在此数组中追加即可
// 系统字段（非自定义字段）中需要通过字典管理选项的字段
// source/level/decoration_style 已转为自定义字段，由 customer_field_configs 管理
const CUSTOMER_DICT_FIELDS = [
  { key: 'lost_reason', label: '丢单原因', dictType: 'lost_reason' },
];

// 快速查找表
const DICT_LABEL_MAP = Object.fromEntries(CUSTOMER_DICT_FIELDS.map(f => [f.key, f.label]));
const KEY_TO_DICT_TYPE = Object.fromEntries(CUSTOMER_DICT_FIELDS.map(f => [f.key, f.dictType]));
const CUSTOMER_DICT_KEYS = new Set(CUSTOMER_DICT_FIELDS.map(f => f.key));

export default function FilterOptionsEditor({ optionsMap, onRefresh }) {
  const [editKey, setEditKey] = useState(null);
  const [editValues, setEditValues] = useState([]);
  const [newValue, setNewValue] = useState('');
  const [editFieldId, setEditFieldId] = useState(null); // 自定义字段的shujuku ID
  const [customFields, setCustomFields] = useState([]);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // 加载自定义下拉字段
  useEffect(() => {
    request.get('/customer-field-configs')
      .then(res => {
        if (!mountedRef.current) return;
        const data = res.data || [];
        const selects = data
          .filter(f => f.field_type === 'select' && !LINKED_FIELD_KEYS.has(f.field_key))
          .map(f => {
            let opts = [];
            try { if (f.filter_options) opts = JSON.parse(f.filter_options); } catch {}
            return {
              key: f.field_key,
              id: f.id,
              label: f.field_label,
              values: Array.isArray(opts) ? opts : [],
              isCustom: true,
            };
          });
        setCustomFields(selects);
      })
      .catch(() => {});
  }, []);

  // 字典中的选项（仅展示客户模块相关的）
  const dictFields = Object.entries(optionsMap || {})
    .filter(([, v]) => Array.isArray(v) && v.length > 0)
    .filter(([key]) => CUSTOMER_DICT_KEYS.has(key))
    .map(([key, opts]) => ({
      key,
      id: null,
      label: DICT_LABEL_MAP[key] || key,
      values: opts.map(o => o.label || o.value || o),
      isCustom: false,
    }));

  // 合并：自定义字段 + 字典字段（自定义优先，去重）
  const allFields = [...customFields];
  dictFields.forEach(d => {
    if (!allFields.find(f => f.key === d.key)) {
      allFields.push(d);
    }
  });

  const handleSave = async (key, values, isCustom, fieldId) => {
    if (isCustom && fieldId) {
      // 自定义字段 → 存到 API
      try {
        await request.put(`/customer-field-configs/${fieldId}`, {
          filter_options: JSON.stringify(values),
          is_filterable: values.length > 0 ? 1 : 0,
        });
        message.success('保存成功');
        if (onRefresh) onRefresh();
        // 刷新本地列表
        setCustomFields(prev => prev.map(f => f.id === fieldId ? { ...f, values } : f));
      } catch { message.error('保存失败'); }
    } else {
      // 字典字段 → 通过 API 同步到shujuku
      try {
        const dictType = KEY_TO_DICT_TYPE[key] || key;
        await request.post('/dictionaries/sync', { type: dictType, values });
        message.success('保存成功');
        if (onRefresh) onRefresh();
      } catch (err) { message.error(err?.message || '保存失败'); }
    }
  };

  const fieldLabel = (key, label) => label || DICT_LABEL_MAP[key] || key;

  return (
    <Card title="筛选选项管理" data-dev="客户设置 > 筛选选项 | filter_options">
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        可编辑字段的筛选下拉选项。自定义下拉字段添加后会自动出现在此处。
        系统联动字段（如业务线、跟进状态）的选项由关联模块同步，不可手动编辑。
      </Text>
      <Table
        dataSource={allFields}
        columns={[
          { title: '字段', dataIndex: 'label', key: 'label', width: 140,
            render: (val, r) => fieldLabel(r.key, r.label) },
          {
            title: '选项值', dataIndex: 'values', key: 'values',
            render: (vals) => vals.length > 0
              ? <Space wrap size={4}>{vals.map((v, i) => <Tag key={i}>{v}</Tag>)}</Space>
              : <Text type="secondary">暂无选项，点击编辑添加</Text>,
          },
          {
            title: '操作', key: 'action', width: 80, align: 'center',
            render: (_, record) => (
              <Button type="link" icon={<EditOutlined />} onClick={() => {
                setEditKey(record.key);
                setEditFieldId(record.id);
                setEditValues([...record.values]);
                setNewValue('');
              }}>编辑</Button>
            ),
          },
        ]}
        pagination={false}
        size="small"
      />
      <Modal
        title={`编辑选项 — ${allFields.find(f => f.key === editKey)?.label || DICT_LABEL_MAP[editKey] || editKey}`}
        open={!!editKey}
        onOk={async () => {
          const field = allFields.find(f => f.key === editKey);
          await handleSave(editKey, editValues, field?.isCustom || false, editFieldId);
          setEditKey(null);
        }}
        onCancel={() => setEditKey(null)}
        okText="保存"
        cancelText="取消"
        destroyOnHidden
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap size={4}>
            {editValues.map((v, i) => (
              <Tag key={v} closable onClose={() => setEditValues(prev => prev.filter((_, j) => j !== i))}>{v}</Tag>
            ))}
          </Space>
          <Space.Compact style={{ width: '100%' }}>
            <Input
              value={newValue}
              onChange={e => setNewValue(e.target.value)}
              placeholder="输入新选项后回车"
              onPressEnter={() => {
                if (newValue.trim() && !editValues.includes(newValue.trim())) {
                  setEditValues([...editValues, newValue.trim()]);
                  setNewValue('');
                }
              }}
            />
            <Button onClick={() => {
              if (newValue.trim() && !editValues.includes(newValue.trim())) {
                setEditValues([...editValues, newValue.trim()]);
                setNewValue('');
              }
            }}>添加</Button>
          </Space.Compact>
        </Space>
      </Modal>
    </Card>
  );
}
