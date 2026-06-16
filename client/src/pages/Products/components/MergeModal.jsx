import React from 'react';
import { Modal, Select } from 'antd';

export default function MergeModal({
  modal, setModal,
  loading,
  onConfirm,
}) {
  return (
    <Modal
      title="检测到重名产品"
      open={modal.open}
      onCancel={() => setModal({ open: false, duplicates: {}, products: [], strategies: {} })}
      onOk={onConfirm}
      confirmLoading={loading}
      okText="确认执行"
      cancelText="取消"
      width={640}
    >
      <p style={{ color: '#86868b', fontSize: 13, marginBottom: 16 }}>
        以下产品在库中已存在，请选择处理方式：
      </p>
      {Object.entries(modal.duplicates).map(([name, existing]) => {
        const strategy = modal.strategies[name] || 'skip';
        return (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10, padding: '10px 14px', borderRadius: 10, background: '#f9f9fc', border: '1px solid #f0f0f5' }}>
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#1d1d1f' }}>{name}</span>
            <span style={{ fontSize: 11, color: '#aeaeb2', flexShrink: 0 }}>
              已有 {existing.length} 个同名
            </span>
            <Select
              value={strategy}
              onChange={val => setModal(prev => ({
                ...prev,
                strategies: { ...prev.strategies, [name]: val },
              }))}
              style={{ width: 130 }}
              data-dev="产品清单 > 导入 > 合并策略 | merge_strategy"
            >
              <Select.Option value="skip">跳过不导入</Select.Option>
              <Select.Option value="update">覆盖更新</Select.Option>
              <Select.Option value="create">创建新产品</Select.Option>
            </Select>
          </div>
        );
      })}
    </Modal>
  );
}
