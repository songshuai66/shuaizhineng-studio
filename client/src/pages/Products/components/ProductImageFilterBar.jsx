import React from 'react';
import { Button, TreeSelect, Tag, Space, Popconfirm, Typography } from 'antd';
import { CheckCircleOutlined, DeleteOutlined } from '@ant-design/icons';

const { Text } = Typography;

export default function ProductImageFilterBar({
  filterCat, setFilterCat,
  filterStatus, setFilterStatus,
  categoryTree,
  productsCount, uploadedCount, generatedCount, noImgCount, pendingCount,
  filteredCount,
  selectedIds,
  selectAllFiltered, deselectAll,
  handleBatchConfirm, batchConfirming,
  handleBatchClearImages,
}) {
  return (
    <div style={{ display: 'flex', gap: 10, marginBottom: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <TreeSelect
        placeholder="全部分类"
        value={filterCat}
        onChange={setFilterCat}
        allowClear
        treeDefaultExpandAll
        style={{ width: 180 }}
        treeData={categoryTree}
        filterTreeNode={(input, node) => node.title.toLowerCase().includes(input.toLowerCase())}
        showSearch
        data-dev="产品图片 > 筛选 > 分类 | category_filter"
      />
      <Space size={4}>
        {[
          { key: 'all', label: `全部 (${productsCount})` },
          { key: 'pending', label: `待确认 (${pendingCount})` },
          { key: 'uploaded', label: `已确认 (${uploadedCount})` },
          { key: 'generated', label: `系统生成 (${generatedCount})` },
          { key: 'noImg', label: `无图 (${noImgCount})` },
        ].map(s => (
          <Tag
            key={s.key}
            color={filterStatus === s.key ? 'blue' : undefined}
            data-dev={`产品图片 > 筛选 > ${s.key} | filter_${s.key}`}
            style={{
              cursor: 'pointer', borderRadius: 6, padding: '2px 10px',
              border: filterStatus === s.key ? 'none' : '1px solid #e5e5ea',
              background: filterStatus === s.key ? undefined : '#fff',
              color: filterStatus === s.key ? undefined : '#86868b',
            }}
            onClick={() => setFilterStatus(s.key)}
          >
            {s.label}
          </Tag>
        ))}
      </Space>
      <div style={{ flex: 1 }} />
      {selectedIds.length > 0 ? (
        <Space size={6}>
          <Text style={{ fontSize: 12, color: '#007AFF' }}>已选 {selectedIds.length}</Text>
          <Button size="small" onClick={deselectAll}>取消</Button>
          <Button size="small" type="primary" icon={<CheckCircleOutlined />}
            onClick={handleBatchConfirm} loading={batchConfirming}
            data-dev="产品图片 > 批量操作 > 批量确认">
            批量确认
          </Button>
          <Popconfirm title={`清除 ${selectedIds.length} 个产品图片？`}
            onConfirm={handleBatchClearImages}>
            <Button size="small" danger icon={<DeleteOutlined />}
              data-dev="产品图片 > 批量操作 > 批量删除图片">
              删除图片
            </Button>
          </Popconfirm>
        </Space>
      ) : (
        <Button size="small" onClick={selectAllFiltered} data-dev="产品图片 > 批量操作 > 全选">
          全选
        </Button>
      )}
      <Text type="secondary" style={{ fontSize: 12 }}>
        共 {filteredCount} 个产品
      </Text>
    </div>
  );
}
