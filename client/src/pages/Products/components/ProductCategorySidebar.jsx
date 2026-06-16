import React from 'react';
import { Card, Input, Button, Tree } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

export default function ProductCategorySidebar({
  filterCat, setFilterCat,
  pagination,
  treeData, treeExpanded, setTreeExpanded,
  categories,
  fetchData,
}) {
  const navigate = useNavigate();
  return (
    <Card
      size="small"
      style={{ width: 220, flexShrink: 0, borderRadius: 14, overflow: 'hidden' }}
      styles={{ body: { padding: '12px 8px' } }}
      title={<span style={{ fontSize: 14, fontWeight: 600 }} data-dev="产品清单 > 分类面板 > 标题 | category_title">产品分类</span>}
      extra={
        <Button
          type="text"
          size="small"
          icon={<PlusOutlined />}
          onClick={() => navigate('/products/categories')}
        />
      }
    >
      <div
        style={{
          padding: '6px 10px', marginBottom: 8, borderRadius: 8, cursor: 'pointer',
          background: !filterCat ? '#e8f4fd' : 'transparent',
          fontWeight: !filterCat ? 600 : 400,
          color: !filterCat ? '#007AFF' : '#1d1d1f',
        }}
        onClick={() => { setFilterCat(null); fetchData(1, { cat: null }); }}
      >
        全部
        <span style={{ float: 'right', color: '#86868b', fontSize: 12 }}>{pagination.total}</span>
      </div>
      <Input
        size="small"
        placeholder="搜索分类..."
        prefix={<SearchOutlined style={{ color: '#aeaeb2' }} />}
        style={{ marginBottom: 8, borderRadius: 8 }}
        onChange={e => {
          const v = e.target.value;
          if (!v) { setTreeExpanded(categories.map(c => c.id)); return; }
          const matched = categories.filter(c => c.name.includes(v)).map(c => c.id);
          setTreeExpanded(matched);
        }}
      />
      <Tree
        treeData={treeData}
        expandedKeys={treeExpanded}
        onExpand={keys => setTreeExpanded(keys)}
        selectedKeys={filterCat ? [filterCat] : []}
        onSelect={keys => {
          if (keys.length > 0) { setFilterCat(keys[0]); fetchData(1, { cat: keys[0] }); }
        }}
        blockNode
        style={{ fontSize: 13 }}
      />
    </Card>
  );
}
