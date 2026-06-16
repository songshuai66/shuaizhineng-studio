import React from 'react';
import { Card, Input, Select, TreeSelect, Button, Breadcrumb } from 'antd';
import { BarcodeOutlined, SearchOutlined, ReloadOutlined, HomeOutlined } from '@ant-design/icons';
import StatusTagFilter from './StatusTagFilter';

export default function ProductFilterToolbar({
  searchText, setSearchText,
  filterBrand, setFilterBrand,
  filterStatus, setFilterStatus,
  filterModel, setFilterModel,
  filterProductType, setFilterProductType,
  filterUnit, setFilterUnit,
  filterBlueprint, setFilterBlueprint,
  filterSource, setFilterSource,
  filterCat, setFilterCat,
  showAdvancedFilter, setShowAdvancedFilter,
  brands, categoryTreeSelectData,
  filterPlatform, setFilterPlatform, platforms,
  fetchData,
}) {
  return (
    <>
      <Breadcrumb
        style={{ marginBottom: 12 }}
        items={[
          { title: <><HomeOutlined /> 首页</> },
          { title: '产品管理' },
        ]}
      />
      <Card size="small" style={{ marginBottom: 12, borderRadius: 14 }} styles={{ body: { padding: '12px 16px' } }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            placeholder="产品名称/条码"
            prefix={<BarcodeOutlined style={{ color: '#aeaeb2' }} />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            onPressEnter={() => fetchData(1, { keyword: searchText })}
            style={{ width: 170, borderRadius: 10 }}
            allowClear
            data-dev="产品清单 > 筛选 > 关键字搜索 | keyword"
          />
          <Select
            placeholder="品牌"
            value={filterBrand}
            onChange={v => { setFilterBrand(v); fetchData(1, { brand: v }); }}
            allowClear
            size="small"
            style={{ width: 130, borderRadius: 10 }}
            options={brands.map(b => ({ label: b.name, value: b.id }))}
            data-dev="产品列表 > 筛选 > 品牌 | brand"
          />
          <StatusTagFilter
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            fetchData={fetchData}
          />
          <Select
            placeholder="兼容平台"
            value={filterPlatform}
            onChange={v => { setFilterPlatform(v); fetchData(1, { platform: v }); }}
            allowClear
            size="small"
            style={{ width: 130, borderRadius: 10 }}
            options={platforms.map(p => ({ label: p.name, value: p.id }))}
            data-dev="产品列表 > 筛选 > 平台 | platform"
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={() => fetchData(1, { keyword: searchText, model: filterModel })}
            style={{ borderRadius: 10 }}
            size="small"
            data-dev="产品清单 > 筛选 > 查询 | search_btn"
          >
            查询
          </Button>
          <Button
            icon={<ReloadOutlined />}
            size="small"
            onClick={() => {
              setSearchText('');
              setFilterModel('');
              setFilterCat(null);
              setFilterBrand(null);
              setFilterUnit(null);
              setFilterStatus(null);
              setFilterBlueprint(null);
              setFilterSource(null);
              setFilterProductType(null);
              setFilterPlatform(null);
              fetchData(1, { keyword: '', model: '', cat: null, brand: null, unit: null, status: null, blueprint: null, source: null, productType: null, platform: null });
            }}
            style={{ borderRadius: 10 }}
            data-dev="产品清单 > 筛选 > 重置 | reset"
          >
            重置
          </Button>
          <Button
            type="text"
            size="small"
            onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
            style={{ marginLeft: 4, color: '#86868b' }}
          >
            {showAdvancedFilter ? '收起筛选 ▲' : '高级筛选 ▼'}
          </Button>
        </div>

        {showAdvancedFilter && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTop: '1px solid #f2f2f7' }}>
            <Input
              placeholder="属性/型号"
              prefix={<SearchOutlined style={{ color: '#aeaeb2' }} />}
              value={filterModel}
              onChange={e => setFilterModel(e.target.value)}
              onPressEnter={() => fetchData(1, { model: filterModel })}
              style={{ width: 140, borderRadius: 10 }}
              allowClear
              size="small"
              data-dev="产品清单 > 筛选 > 型号搜索 | model"
            />
            <TreeSelect
              placeholder="类别"
              value={filterProductType}
              onChange={v => { setFilterProductType(v); fetchData(1, { productType: v }); }}
              allowClear
              size="small"
              style={{ width: 160 }}
              treeData={categoryTreeSelectData}
              treeNodeFilterProp="title"
              filterTreeNode={(input, node) => node.title.toLowerCase().includes(input.toLowerCase())}
              showSearch
              data-dev="产品列表 > 筛选 > 类别 | productType"
            />
            <Select
              placeholder="单位"
              value={filterUnit}
              onChange={v => { setFilterUnit(v); fetchData(1, { unit: v }); }}
              allowClear
              size="small"
              style={{ width: 80 }}
              options={[
                { label: '个', value: '个' }, { label: '套', value: '套' },
                { label: '米', value: '米' }, { label: '台', value: '台' },
                { label: '件', value: '件' }, { label: '组', value: '组' },
                { label: '卷', value: '卷' }, { label: '箱', value: '箱' },
              ]}
              data-dev="产品列表 > 筛选 > 单位 | unit"
            />
            <Select
              placeholder="点位图"
              value={filterBlueprint}
              onChange={v => { setFilterBlueprint(v); fetchData(1, { blueprint: v }); }}
              allowClear
              size="small"
              style={{ width: 100 }}
              options={[
                { label: '显示', value: '1' },
                { label: '隐藏', value: '0' },
              ]}
              data-dev="产品列表 > 筛选 > 点位图 | blueprint"
            />
            <Select
              placeholder="来源"
              value={filterSource}
              onChange={v => { setFilterSource(v); fetchData(1, { source: v }); }}
              allowClear
              size="small"
              style={{ width: 120 }}
              options={[
                { label: '自有产品', value: '自有产品' },
                { label: '合作机构', value: '合作机构' },
                { label: '云端导入', value: '云端导入' },
              ]}
              data-dev="产品列表 > 筛选 > 来源 | source"
            />
          </div>
        )}
      </Card>
    </>
  );
}
