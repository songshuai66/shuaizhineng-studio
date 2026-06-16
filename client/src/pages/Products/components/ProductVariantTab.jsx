import React, { useState } from 'react';
import {
  Select, InputNumber, Button, Card, Switch, Space, Modal, Divider,
  Input, Table, Tag, Tooltip, Popover, Upload, Checkbox, message,
} from 'antd';
import {
  PlusOutlined, DeleteOutlined, CloseOutlined,
} from '@ant-design/icons';
import request from '../../../utils/request';

export default function ProductVariantTab({ variantState, isCreate }) {
  const {
    presetSpecTypes, editingPresets, setEditingPresets, newPreset, setNewPreset,
    addPreset, removePreset,
    hasVariants, setHasVariants,
    selectedSpecTypes,
    specTypeValues,
    variantDetails,
    newValueInputs, setNewValueInputs,
    showSkuCode, setShowSkuCode,
    toggleSpecType, removeSpecType,
    addSpecValue, removeSpecValue, updateVariantDetail,
    batchValues, batchFilters, addBatchFilter, removeBatchFilter, updateBatchFilter,
    applyBatchSetting, updateBatchValue, resetBatchState,
    variantCombinations,
  } = variantState;
  const [batchOpen, setBatchOpen] = useState(false);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Switch checked={hasVariants} onChange={(v) => { setHasVariants(v); if (!v) { variantState.setSelectedSpecTypes?.([]); variantState.setSpecTypeValues?.({}); variantState.setVariantDetails?.({}); } }} />
        <span style={{ fontSize: 14, fontWeight: 500, color: hasVariants ? '#007AFF' : '#86868b' }}>
          {hasVariants ? '已开启多规格' : '开启多规格'}
        </span>
      </div>

      {hasVariants && (
        <>
          {isCreate && (
          <Card
            size="small"
            title="选择常用规格类型"
            style={{ marginBottom: 12, borderRadius: 10 }}
            extra={<Button type="link" size="small" onClick={() => setEditingPresets(!editingPresets)}>{editingPresets ? '完成' : '编辑常用'}</Button>}
          >
            <Space wrap>
              {presetSpecTypes.map(t => {
                const isSelected = selectedSpecTypes.includes(t);
                return (
                  <Tag
                    key={t}
                    color={isSelected ? 'blue' : undefined}
                    closable={editingPresets}
                    onClose={editingPresets ? () => removePreset(t) : undefined}
                    style={{ cursor: editingPresets ? 'default' : 'pointer', padding: '4px 12px', fontSize: 13, borderRadius: 6, userSelect: 'none' }}
                    onClick={editingPresets ? undefined : () => toggleSpecType(t)}
                  >
                    {t} {!editingPresets && isSelected ? '✓' : ''}
                  </Tag>
                );
              })}
              {editingPresets && (
                <div style={{ display: 'flex', gap: 4 }}>
                  <Input
                    size="small"
                    placeholder="新增常用规格"
                    value={newPreset}
                    onChange={e => setNewPreset(e.target.value)}
                    onPressEnter={addPreset}
                    style={{ width: 120 }}
                  />
                  <Button size="small" icon={<PlusOutlined />} onClick={addPreset} />
                </div>
              )}
            </Space>
          </Card>
          )}

          {selectedSpecTypes.map(type => (
            <Card
              key={type}
              size="small"
              style={{ marginBottom: 8, borderRadius: 10 }}
              title={<span style={{ fontSize: 14, fontWeight: 600 }}>{type}</span>}
              extra={isCreate ? (
                <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removeSpecType(type)} />
              ) : null}
            >
              <Space wrap style={{ marginBottom: 8 }}>
                {(specTypeValues[type] || []).map(val => (
                  <Tag key={val} closable={isCreate} onClose={isCreate ? () => removeSpecValue(type, val) : undefined}>{val}</Tag>
                ))}
              </Space>
              {isCreate && (
              <div style={{ display: 'flex', gap: 4 }}>
                <Input
                  size="small"
                  placeholder={`添加${type}值`}
                  value={newValueInputs[type] || ''}
                  onChange={e => setNewValueInputs(prev => ({ ...prev, [type]: e.target.value }))}
                  onPressEnter={() => addSpecValue(type)}
                  style={{ width: 130 }}
                />
                <Button size="small" icon={<PlusOutlined />} onClick={() => addSpecValue(type)} />
              </div>
              )}
            </Card>
          ))}

          {variantCombinations.length > 0 && (
            <Card
              size="small"
              title={<span style={{ fontSize: 14, fontWeight: 600 }}>详细规格（{variantCombinations.length} 个 SKU）</span>}
              style={{ borderRadius: 10 }}
              extra={
                <Space size={8}>
                  <Checkbox checked={showSkuCode} onChange={e => setShowSkuCode(e.target.checked)} style={{ fontSize: 12 }}>商品编码</Checkbox>
                  <Popover
                    open={batchOpen}
                    onOpenChange={(visible) => { setBatchOpen(visible); if (!visible) resetBatchState(); }}
                    content={
                      <div style={{ width: 260 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 500 }}>筛选条件（可选）</span>
                          <Button type="text" size="small" icon={<CloseOutlined />} onClick={() => { setBatchOpen(false); resetBatchState(); }} />
                        </div>
                        {batchFilters.map((f, idx) => (
                          <div key={idx} style={{ display: 'flex', gap: 4, marginBottom: 4, alignItems: 'center' }}>
                            <Select
                              size="small"
                              placeholder="规格"
                              value={f.type || undefined}
                              onChange={v => updateBatchFilter(idx, 'type', v)}
                              options={selectedSpecTypes.map(t => ({ label: t, value: t }))}
                              style={{ width: 90 }}
                            />
                            <Select
                              size="small"
                              placeholder="值"
                              value={f.value || undefined}
                              onChange={v => updateBatchFilter(idx, 'value', v)}
                              options={(specTypeValues[f.type] || []).map(v => ({ label: v, value: v }))}
                              style={{ width: 90 }}
                              disabled={!f.type}
                            />
                            <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => removeBatchFilter(idx)} />
                          </div>
                        ))}
                        <Button type="link" size="small" icon={<PlusOutlined />} onClick={addBatchFilter} style={{ padding: 0, marginBottom: 8 }}>
                          添加筛选条件
                        </Button>
                        <Divider style={{ margin: '6px 0' }} />
                        <InputNumber placeholder="零售价" min={0} precision={2} value={batchValues.sale_price} onChange={v => updateBatchValue('sale_price', v)} style={{ width: '100%', marginBottom: 6 }} prefix="¥" />
                        <InputNumber placeholder="成本价" min={0} precision={2} value={batchValues.cost_price} onChange={v => updateBatchValue('cost_price', v)} style={{ width: '100%', marginBottom: 6 }} prefix="¥" />
                        <InputNumber placeholder="官方价" min={0} precision={2} value={batchValues.retail_price} onChange={v => updateBatchValue('retail_price', v)} style={{ width: '100%', marginBottom: 6 }} prefix="¥" />
                        <InputNumber placeholder="最低零售价" min={0} precision={2} value={batchValues.min_sale_price} onChange={v => updateBatchValue('min_sale_price', v)} style={{ width: '100%', marginBottom: 6 }} prefix="¥" />
                        <InputNumber placeholder="安装费" min={0} precision={2} value={batchValues.install_price} onChange={v => updateBatchValue('install_price', v)} style={{ width: '100%', marginBottom: 8 }} prefix="¥" />
                        <Button type="primary" size="small" block onClick={applyBatchSetting}>应用</Button>
                      </div>
                    }
                    trigger="click"
                    title={null}
                  >
                    <Button type="link" size="small" onClick={() => setBatchOpen(true)}>批量设置</Button>
                  </Popover>
                </Space>
              }
            >
              <Table
                dataSource={variantCombinations}
                rowKey="key"
                size="small"
                pagination={false}
                scroll={{ x: 600 }}
                columns={[
                  {
                    title: selectedSpecTypes.join('/'),
                    dataIndex: 'label',
                    width: 180,
                    render: (label) => (
                      <span>{label.split('/').map((part, i) => <Tag key={i} color="blue" style={{ fontSize: 11 }}>{part}</Tag>)}</span>
                    ),
                  },
                  ...(showSkuCode ? [{ title: '商品编码', dataIndex: 'barcode', width: 120, render: (_, r) => (
                    <Input size="small" placeholder="自动生成" value={variantDetails[r.label]?.barcode || ''} onChange={e => updateVariantDetail(r.label, 'barcode', e.target.value)} style={{ width: 100 }} />
                  )}] : []),
                  {
                    title: <span>零售价<span style={{ color: 'red' }}>*</span></span>,
                    dataIndex: 'sale_price',
                    width: 110,
                    render: (_, r) => (
                      <InputNumber size="small" min={0} precision={2} value={r.sale_price} onChange={v => updateVariantDetail(r.label, 'sale_price', v)} style={{ width: 90 }} prefix="¥" />
                    ),
                  },
                  {
                    title: '成本价',
                    dataIndex: 'cost_price',
                    width: 110,
                    render: (_, r) => (
                      <InputNumber size="small" min={0} precision={2} value={r.cost_price} onChange={v => updateVariantDetail(r.label, 'cost_price', v)} style={{ width: 90 }} prefix="¥" />
                    ),
                  },
                  {
                    title: '官方价',
                    dataIndex: 'retail_price',
                    width: 110,
                    render: (_, r) => (
                      <InputNumber size="small" min={0} precision={2} value={r.retail_price} onChange={v => updateVariantDetail(r.label, 'retail_price', v)} style={{ width: 90 }} prefix="¥" />
                    ),
                  },
                  {
                    title: <span>最低零售价<Tooltip title="不能低于该价格出售"><span style={{ color: '#86868b', fontSize: 10 }}> ⓘ</span></Tooltip></span>,
                    dataIndex: 'min_sale_price',
                    width: 110,
                    render: (_, r) => (
                      <InputNumber size="small" min={0} precision={2} value={r.min_sale_price} onChange={v => updateVariantDetail(r.label, 'min_sale_price', v)} style={{ width: 90 }} prefix="¥" />
                    ),
                  },
                  {
                    title: '安装费',
                    dataIndex: 'install_price',
                    width: 110,
                    render: (_, r) => (
                      <InputNumber size="small" min={0} precision={2} value={r.install_price} onChange={v => updateVariantDetail(r.label, 'install_price', v)} style={{ width: 90 }} prefix="¥" />
                    ),
                  },
                  {
                    title: '图片',
                    width: 80,
                    render: (_, r) => {
                      const img = variantDetails[r.label]?.image_path;
                      const handleUpload = async (file) => {
                        const fd = new FormData();
                        fd.append('files', file);
                        try {
                          const res = await request.post('/product-images/upload', fd, { headers: { 'Content-Type': undefined } });
                          const url = (res.data?.files || res.files || [])[0]?.url;
                          if (url) updateVariantDetail(r.label, 'image_path', url);
                        } catch { message.error('上传失败'); }
                        return false;
                      };
                      return (
                        <Upload maxCount={1} beforeUpload={handleUpload} showUploadList={false}>
                          {img ? (
                            <img src={img} alt="" style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover', cursor: 'pointer' }} />
                          ) : (
                            <Button size="small" icon={<PlusOutlined />} style={{ fontSize: 11 }} />
                          )}
                        </Upload>
                      );
                    },
                  },
                ]}
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
}
