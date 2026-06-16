import React from 'react';
import { Modal, Select } from 'antd';

export default function CategoryMatchModal({
  modal, setModal,
  loading,
  categoryHierarchyLabels,
  onConfirm,
}) {
  return (
    <Modal
      title="匹配导入类别"
      open={modal.open}
      onCancel={() => setModal({ open: false, unmatched: [], matches: {}, selections: {}, parentSelections: {} })}
      onOk={onConfirm}
      confirmLoading={loading}
      okText="确认导入"
      cancelText="取消"
      width={600}
    >
      <p style={{ color: '#86868b', fontSize: 13, marginBottom: 16 }}>
        以下类别未找到精确匹配，请为每项选择已有类别或创建新类别：
      </p>
      {modal.unmatched.map(name => {
        const matchList = modal.matches[name] || [];
        const matchIds = new Set(matchList.map(c => c.id));
        const value = modal.selections[name];
        const isCreate = value === '__create__';
        return (
          <div key={name} style={{ marginBottom: 16, padding: '12px 14px', borderRadius: 10, background: '#f9f9fc', border: '1px solid #f0f0f5' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 100, fontSize: 13, fontWeight: 600, color: '#1d1d1f', flexShrink: 0 }}>{name}</span>
              <span style={{ color: '#c7c7cc' }}>&rarr;</span>
              <Select
                value={value}
                onChange={val => setModal(prev => ({
                  ...prev,
                  selections: { ...prev.selections, [name]: val },
                }))}
                placeholder="选择已有类别或新建"
                style={{ flex: 1 }}
                showSearch
                filterOption={(input, option) => {
                  const label = option.children;
                  if (typeof label === 'string') return label.toLowerCase().includes(input.toLowerCase());
                  return String(option.value).toLowerCase().includes(input.toLowerCase());
                }}
                data-dev="产品清单 > 导入 > 类别匹配 | category_match"
              >
                {matchList.length > 0 && (
                  <Select.OptGroup label="模糊匹配建议">
                    {matchList.map(c => (
                      <Select.Option key={c.id} value={c.id}>
                        {c.name}（{c.score}%）
                      </Select.Option>
                    ))}
                  </Select.OptGroup>
                )}
                <Select.OptGroup label="全部已有类别">
                  {categoryHierarchyLabels.filter(c => !matchIds.has(c.value)).map(c => (
                    <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>
                  ))}
                </Select.OptGroup>
                <Select.OptGroup label="操作">
                  <Select.Option key="__create__" value="__create__">
                    新建类别「{name}」
                  </Select.Option>
                </Select.OptGroup>
              </Select>
            </div>
            {isCreate && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 100, fontSize: 12, color: '#86868b', flexShrink: 0, textAlign: 'right' }}>上级分类</span>
                <Select
                  value={modal.parentSelections?.[name] || undefined}
                  onChange={val => setModal(prev => ({
                    ...prev,
                    parentSelections: { ...prev.parentSelections, [name]: val },
                  }))}
                  placeholder="无（顶级分类）"
                  allowClear
                  style={{ flex: 1 }}
                  showSearch
                  filterOption={(input, option) => option.children.toLowerCase().includes(input.toLowerCase())}
                  data-dev="产品清单 > 导入 > 新建类别上级 | parent_select"
                >
                  {categoryHierarchyLabels.map(c => (
                    <Select.Option key={c.value} value={c.value}>{c.label}</Select.Option>
                  ))}
                </Select>
              </div>
            )}
          </div>
        );
      })}
    </Modal>
  );
}
