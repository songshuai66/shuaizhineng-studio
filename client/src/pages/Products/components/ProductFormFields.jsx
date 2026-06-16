import React from 'react';
import { Form, Input, InputNumber, Select, TreeSelect, Radio, Upload, Button } from 'antd';
import { PlusOutlined, BarcodeOutlined } from '@ant-design/icons';
import { PRESET_UNITS } from '../hooks/useProductVariants';
import { generateInternalBarcode } from '../../../utils/barcodeGenerator';

const PROTOCOL_OPTIONS = [
  { label: '蓝牙Mesh 2.0', value: '蓝牙Mesh 2.0' },
  { label: '蓝牙Mesh', value: '蓝牙Mesh' },
  { label: 'WiFi', value: 'WiFi' },
  { label: 'PLC', value: 'PLC' },
  { label: 'Zigbee', value: 'Zigbee' },
];

const POWER_OPTIONS = [
  { label: '有线供电', value: '有线供电' },
  { label: '电池供电', value: '电池供电' },
  { label: '双模', value: '双模' },
];

const INSTALL_OPTIONS = [
  { label: '墙面', value: '墙面' },
  { label: '吸顶', value: '吸顶' },
  { label: '桌面', value: '桌面' },
  { label: '嵌入', value: '嵌入' },
  { label: '移动', value: '移动' },
];

export default function ProductFormFields({
  unitCustom, setUnitCustom, hasVariants,
  categoryTreeData, brands, platforms,
  setAddCatModal, setAddBrandModal,
  isView, showBasicPrices,
}) {
  const form = Form.useFormInstance();
  return (
    <>
      {/* === 基础信息 === */}
      <Form.Item label="基础信息" style={{ marginBottom: 0 }}>
        <div style={{ border: '1px solid #f0f0f5', borderRadius: 12, padding: '20px 20px 4px' }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="name" label="产品名称" rules={[{ required: true, message: '请输入产品名称' }]}
              style={{ flex: '1 1 260px' }}>
              <Input placeholder="请输入产品名称" data-dev="产品表单 > 基础 > 产品名称 | name" />
            </Form.Item>
            <Form.Item name="category_id" label="产品分类" rules={[{ required: true, message: '请选择分类' }]}
              style={{ flex: '1 1 200px' }}>
              <TreeSelect
                treeData={categoryTreeData}
                placeholder="选择分类"
                treeDefaultExpandAll
                showSearch
                treeNodeFilterProp="title"
                dropdownStyle={{ maxHeight: 400 }}
                data-dev="产品表单 > 基础 > 分类 | category_id"
              />
            </Form.Item>
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="brand_id" label="品牌" style={{ flex: '1 1 160px' }}>
              <Select
                showSearch
                placeholder="选择品牌"
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                options={brands.map(b => ({ label: b.name, value: b.id }))}
                dropdownRender={menu => (
                  <>
                    {menu}
                    <div style={{ padding: '4px 8px', borderTop: '1px solid #f0f0f0' }}>
                      <a onClick={() => { setAddBrandModal(true); }}>+ 新增品牌</a>
                    </div>
                  </>
                )}
                data-dev="产品表单 > 基础 > 品牌 | brand_id"
              />
            </Form.Item>
            <Form.Item name="model" label="型号" style={{ flex: '1 1 140px' }}>
              <Input placeholder="请输入型号" />
            </Form.Item>
          </div>

          {showBasicPrices && (
            <Form.Item name="image_path" label="产品图片" valuePropName="fileList" getValueFromEvent={e => Array.isArray(e) ? e : e?.fileList}>
              <Upload listType="picture-card" maxCount={1} beforeUpload={() => false}>
                <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>
              </Upload>
            </Form.Item>
          )}
        </div>
      </Form.Item>

      {/* === 规格参数 === */}
      <Form.Item label="规格参数" style={{ marginTop: 20, marginBottom: 0 }}>
        <div style={{ border: '1px solid #f0f0f5', borderRadius: 12, padding: '20px 20px 4px' }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="communication_protocol" label="通讯协议" style={{ flex: '1 1 160px' }}>
              <Select placeholder="选择协议" options={PROTOCOL_OPTIONS} allowClear />
            </Form.Item>
            <Form.Item name="power_supply" label="供电方式" style={{ flex: '1 1 160px' }}>
              <Select placeholder="选择供电方式" options={POWER_OPTIONS} allowClear />
            </Form.Item>
            <Form.Item name="installation_method" label="安装方式" style={{ flex: '1 1 160px' }}>
              <Select placeholder="选择安装方式" options={INSTALL_OPTIONS} allowClear />
            </Form.Item>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="rated_power" label="额定功率(W)" style={{ flex: '1 1 140px' }}>
              <InputNumber placeholder="额定功率" style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="standby_power" label="待机功耗(W)" style={{ flex: '1 1 140px' }}>
              <InputNumber placeholder="待机功耗" style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="dimensions" label="产品尺寸" style={{ flex: '1 1 180px' }}>
              <Input placeholder="如: 86×86×35mm" />
            </Form.Item>
            <Form.Item name="weight" label="重量" style={{ flex: '1 1 120px' }}>
              <Input placeholder="如: 200g" />
            </Form.Item>
          </div>
        </div>
      </Form.Item>

      {/* === 商务信息 === */}
      <Form.Item label="商务信息" style={{ marginTop: 20, marginBottom: 0 }}>
        <div style={{ border: '1px solid #f0f0f5', borderRadius: 12, padding: '20px 20px 4px' }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="retail_price" label="官方建议零售价(¥)" style={{ flex: '1 1 160px' }}>
              <InputNumber placeholder="厂家建议价" style={{ width: '100%' }} min={0} precision={2} />
            </Form.Item>
            <Form.Item name="market_price" label="市场基准价(¥)" style={{ flex: '1 1 160px' }}>
              <InputNumber placeholder="市场普遍售价" style={{ width: '100%' }} min={0} precision={2} />
            </Form.Item>
            <Form.Item name="sale_price" label={hasVariants ? '我的售价(¥) 自动' : '零售价(¥)*'} style={{ flex: '1 1 160px' }}
              rules={hasVariants ? [] : [{ required: true, message: '请输入零售价' }]}>
              <InputNumber placeholder={hasVariants ? '取子体最低价' : '实际销售价'} style={{ width: '100%' }} min={0} precision={2} disabled={hasVariants} />
            </Form.Item>
            <Form.Item name="min_sale_price" label="最低零售价(¥)" style={{ flex: '1 1 160px' }}>
              <InputNumber placeholder="不能低于该价格出售" style={{ width: '100%' }} min={0} precision={2} />
            </Form.Item>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="stock" label="库存" style={{ flex: '1 1 120px' }}>
              <InputNumber placeholder="库存" style={{ width: '100%' }} min={0} />
            </Form.Item>
            <Form.Item name="unit" label="单位" style={{ flex: '1 1 140px' }}>
              <Select
                placeholder="选择单位"
                options={PRESET_UNITS.map(u => ({ label: u, value: u }))}
                dropdownRender={menu => (
                  <>
                    {menu}
                    <div style={{ padding: '4px 8px', borderTop: '1px solid #f0f0f0' }}>
                      <a onClick={() => setUnitCustom(true)}>+ 自定义单位</a>
                    </div>
                  </>
                )}
              />
            </Form.Item>
            {unitCustom && (
              <Form.Item name="unit" label="自定义单位" style={{ flex: '1 1 120px' }}>
                <Input placeholder="请输入单位" />
              </Form.Item>
            )}
            <Form.Item name="status" label="状态" style={{ flex: '1 1 100px' }}>
              <Radio.Group>
                <Radio value={1}>在售</Radio>
                <Radio value={0}>下架</Radio>
              </Radio.Group>
            </Form.Item>
          </div>
        </div>
      </Form.Item>

      {/* === 条码 === */}
      <Form.Item label="条码" style={{ marginTop: 20, marginBottom: 0 }}>
        <div style={{ border: '1px solid #f0f0f5', borderRadius: 12, padding: '20px 20px 4px' }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Form.Item name="internal_barcode" label="内部条码" style={{ flex: '1 1 320px' }}>
              <Input.Search
                placeholder="手动输入或点击生成"
                enterButton={<><BarcodeOutlined /> 生成</>}
                onSearch={() => {
                  const vals = form.getFieldsValue();
                  const brandObj = brands.find(b => b.id === vals.brand_id);
                  const brandName = brandObj?.name || '';
                  const platIds = vals.platform_ids || [];
                  const platNames = platIds.map(id => platforms.find(p => p.id === id)?.name).filter(Boolean);
                  const code = generateInternalBarcode({ brandName, platformNames: platNames, seq: 1 });
                  form.setFieldsValue({ internal_barcode: code });
                }}
              />
            </Form.Item>
            <Form.Item name="barcode" label="外部条码" style={{ flex: '1 1 200px' }}>
              <Input placeholder="厂家EAN/UPC条码" />
            </Form.Item>
          </div>
        </div>
      </Form.Item>

      {/* === 其他 === */}
      <Form.Item label="其他" style={{ marginTop: 20, marginBottom: 0 }}>
        <div style={{ border: '1px solid #f0f0f5', borderRadius: 12, padding: '20px 20px 4px' }}>
          <Form.Item name="platform_ids" label="兼容平台">
            <Select
              mode="multiple"
              placeholder="选择兼容的智能家居平台"
              options={platforms.map(p => ({ label: p.name, value: p.id }))}
              allowClear
              data-dev="产品表单 > 其他 > 兼容平台 | platform_ids"
            />
          </Form.Item>
          <Form.Item name="spec_url" label="规格书链接">
            <Input placeholder="产品规格书URL" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="备注、注意事项等" />
          </Form.Item>
        </div>
      </Form.Item>
    </>
  );
}
