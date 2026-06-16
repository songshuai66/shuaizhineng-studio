import React from 'react';
import { Card, Row, Col, Space, Input, InputNumber, Select, Button, DatePicker } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { RangePicker } = DatePicker;

export function CustomerSearchBar({
  keyword, setKeyword, handleSearch, handleReset,
  filterableFields, dynamicFilters, setDynamicFilters,
  createDateRange, setCreateDateRange, updateDateRange, setUpdateDateRange,
  isSearchable, getFilterOptions,
  userOpts = [],
  optionsMap = {},
  // 页面差异化 props
  pagePrefix = '客户池',
  followStatusOpts,
  filterFollowStatus, setFilterFollowStatus,
  filterCreator, setFilterCreator,
  filterSalesperson, setFilterSalesperson,
  gutter = [16, 16],
}) {
  return (
    <Card style={{ marginBottom: 16 }}>
      <Row gutter={gutter} align="middle">
        <Col flex="auto">
          <Space wrap size={12}>
            <Input
              placeholder="姓名/手机/小区"
              prefix={<SearchOutlined />}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 260 }}
              allowClear
              data-dev={`${pagePrefix} > 搜索 > 搜索框 | keyword`}
            />
            {/* 跟进状态（客户池专用） */}
            {followStatusOpts && isSearchable('follow_status') && followStatusOpts.length > 0 && (
              <Select
                mode="multiple"
                placeholder="跟进状态"
                options={followStatusOpts}
                value={filterFollowStatus}
                onChange={setFilterFollowStatus}
                allowClear
                maxTagCount={1}
                style={{ width: 160 }}
                data-dev={`${pagePrefix} > 搜索 > 跟进状态 | follow_status`}
              />
            )}
            {/* 创建者（客户池专用） */}
            {filterCreator !== undefined && isSearchable('creator_name') && userOpts.length > 0 && (
              <Select
                placeholder="创建者"
                options={userOpts}
                value={filterCreator || undefined}
                onChange={setFilterCreator}
                allowClear
                style={{ width: 120 }}
              />
            )}
            {/* 客户经理（我的客户专用） */}
            {filterSalesperson !== undefined && isSearchable('customer_manager_name') && userOpts.length > 0 && (
              <Select
                placeholder="客户经理"
                options={userOpts}
                value={filterSalesperson || undefined}
                onChange={setFilterSalesperson}
                allowClear
                style={{ width: 120 }}
              />
            )}
            {/* 动态筛选字段 — 按字段类型渲染不同搜索框 */}
            {filterableFields.filter(f => isSearchable(f.field_key) && f.field_key !== 'business_status').map(field => {
              const fieldType = field.type || 'text';
              const fieldKey = field.field_key;

              // 选项融合：filter_options 优先，没有则取 optionsMap（字典表）
              const filterOpts = getFilterOptions(field);
              const dictOpts = optionsMap[fieldKey] || [];
              const mergedOpts = filterOpts.length > 0 ? filterOpts : dictOpts;

              // select 类型：下拉单选
              if (fieldType === 'select') {
                return (
                  <Select
                    key={fieldKey}
                    placeholder={field.name}
                    options={mergedOpts}
                    value={dynamicFilters[fieldKey] || undefined}
                    onChange={(v) => setDynamicFilters(prev => ({ ...prev, [fieldKey]: v }))}
                    allowClear
                    style={{ width: 140 }}
                  />
                );
              }

              // date 类型：日期区间
              if (fieldType === 'date') {
                return (
                  <RangePicker
                    key={fieldKey}
                    value={dynamicFilters[fieldKey] || null}
                    onChange={(dates) => setDynamicFilters(prev => ({ ...prev, [fieldKey]: dates }))}
                    placeholder={[field.name + '起', field.name + '止']}
                    style={{ width: 220 }}
                  />
                );
              }

              // number 类型：数字输入
              if (fieldType === 'number') {
                return (
                  <InputNumber
                    key={fieldKey}
                    placeholder={field.name}
                    value={dynamicFilters[fieldKey] || undefined}
                    onChange={(v) => setDynamicFilters(prev => ({ ...prev, [fieldKey]: v }))}
                    style={{ width: 140 }}
                  />
                );
              }

              // text / textarea / 默认：文本输入框
              return (
                <Input
                  key={fieldKey}
                  placeholder={field.name}
                  value={dynamicFilters[fieldKey] || ''}
                  onChange={(e) => setDynamicFilters(prev => ({ ...prev, [fieldKey]: e.target.value }))}
                  allowClear
                  style={{ width: 160 }}
                />
              );
            })}
            {isSearchable('created_at') && (
              <RangePicker
                value={createDateRange}
                onChange={setCreateDateRange}
                placeholder={['创建日期', '结束日期']}
                data-dev={`${pagePrefix} > 搜索 > 创建日期 | createDateRange`}
              />
            )}
            {isSearchable('updated_at') && (
              <RangePicker
                value={updateDateRange}
                onChange={setUpdateDateRange}
                placeholder={['更新日期', '结束日期']}
                data-dev={`${pagePrefix} > 搜索 > 更新日期 | updateDateRange`}
              />
            )}
          </Space>
        </Col>
        <Col>
          <Space>
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch} data-dev={`${pagePrefix} > 搜索 > 搜索按钮`}>搜索</Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset} data-dev={`${pagePrefix} > 搜索 > 重置按钮`}>重置</Button>
          </Space>
        </Col>
      </Row>
    </Card>
  );
}
