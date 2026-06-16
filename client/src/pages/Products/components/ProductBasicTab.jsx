import React from 'react';
import {
  Form, Input, Select, TreeSelect, InputNumber, Button,
  Upload, Row, Col, Switch, Divider,
} from 'antd';
import {
  PlusOutlined, UploadOutlined, BarcodeOutlined,
} from '@ant-design/icons';
import { PRESET_UNITS } from '../hooks/useProductVariants';

const BoolSwitch = ({ value, onChange, ...rest }) => (
  <Switch {...rest} checked={value === 1} onChange={(v) => onChange?.(v ? 1 : 0)} />
);

const SectionLabel = ({ text }) => (
  <div style={{
    fontSize: 12, fontWeight: 600, color: '#86868b', textTransform: 'uppercase',
    letterSpacing: 0.5, marginBottom: 10, marginTop: 4,
  }}>
    {text}
  </div>
);

export default function ProductBasicTab({
  unitCustom, setUnitCustom,
  hasVariants,
  categoryTreeData, brands,
  setAddCatModal, setAddBrandModal,
}) {
  const form = Form.useFormInstance();

  return (
    <Row gutter={[32, 0]}>
      <Col span={12}>
        <SectionLabel text="基础信息" />
        <Form.Item name="name" label="产品名称" rules={[{ required: true, message: '请输入产品名称' }]}>
          <Input placeholder="请输入产品名称" data-dev="产品表单 > 基本信息 > 产品名称 | name" />
        </Form.Item>
        <Form.Item name="barcode" label="条形码" rules={[{ required: true, message: '请输入或生成条形码' }]}>
          <Input.Search
            placeholder="输入或生成条形码"
            enterButton={<><BarcodeOutlined /> 生成</>}
            onSearch={() => {
              const code = 'SN' + Date.now().toString(36).toUpperCase();
              form.setFieldsValue({ barcode: code });
            }}
          />
        </Form.Item>
        <Form.Item name="category_id" label="产品类别" rules={[{ required: true, message: '请选择产品类别' }]}>
          <TreeSelect
            placeholder="请选择产品类别"
            allowClear
            showSearch
            treeData={categoryTreeData}
            treeNodeFilterProp="title"
            filterTreeNode={(input, node) => node.title.toLowerCase().includes(input.toLowerCase())}
            dropdownRender={menu => (
              <>
                {menu}
                <Divider style={{ margin: '4px 0' }} />
                <Button type="link" icon={<PlusOutlined />} onClick={() => setAddCatModal(true)} style={{ padding: '4px 12px' }}>
                  新增分类
                </Button>
              </>
            )}
          />
        </Form.Item>
        <Form.Item name="brand_id" label="产品品牌" rules={[{ required: true, message: '请选择产品品牌' }]}>
          <Select
            placeholder="请选择产品品牌"
            allowClear
            showSearch
            optionFilterProp="label"
            options={brands.map(b => ({ label: b.name, value: b.id }))}
            dropdownRender={menu => (
              <>
                {menu}
                <Divider style={{ margin: '4px 0' }} />
                <Button type="link" icon={<PlusOutlined />} onClick={() => setAddBrandModal(true)} style={{ padding: '4px 12px' }}>
                  新增品牌
                </Button>
              </>
            )}
          />
        </Form.Item>
        <Form.Item name="model" label="产品型号">
          <Input placeholder="请输入产品型号" />
        </Form.Item>

        <SectionLabel text="价格信息" />
        {!hasVariants && (
          <>
            <Form.Item name="cost_price" label="成本价" rules={[{ required: true, message: '请输入成本价' }]}>
              <InputNumber placeholder="请输入成本价" min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
            </Form.Item>
            <Form.Item name="retail_price" label="官方价" rules={[{ required: true, message: '请输入官方价' }]}>
              <InputNumber placeholder="请输入官方价" min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
            </Form.Item>
            <Form.Item name="sale_price" label="零售价">
              <InputNumber placeholder="请输入零售价" min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
            </Form.Item>
            <Form.Item name="market_price" label="市场基准价">
              <InputNumber placeholder="请输入市场基准价" min={0} precision={2} style={{ width: '100%' }} prefix="¥" />
            </Form.Item>
          </>
        )}
        {hasVariants && (
          <div style={{ padding: '20px 0', textAlign: 'center', color: '#86868b', fontSize: 13 }}>
            多规格模式下，价格请在「多规格」Tab 中逐个设置
          </div>
        )}

        <SectionLabel text="单位与测量" />
        <Form.Item name="unit" label="单位" initialValue="个" rules={[{ required: true, message: '请选择单位' }]}>
          <Select
            placeholder="请选择单位"
            options={[
              ...PRESET_UNITS.map(u => ({ label: u, value: u })),
              { label: '自定义...', value: '__custom__' },
            ]}
            onChange={(val) => {
              if (val === '__custom__') {
                form.setFieldsValue({ unit: undefined });
                setUnitCustom(true);
              } else {
                setUnitCustom(false);
              }
            }}
          />
        </Form.Item>
        {unitCustom && (
          <Form.Item name="unit" label="自定义单位" rules={[{ required: true, message: '请输入自定义单位' }]}>
            <Input placeholder="请输入自定义单位" onChange={() => {}} />
          </Form.Item>
        )}
        {unitCustom && (
          <Button type="link" size="small" onClick={() => { setUnitCustom(false); form.setFieldsValue({ unit: '个' }); }} style={{ padding: 0, marginTop: -8, marginBottom: 8 }}>
            返回预设单位
          </Button>
        )}

      </Col>

      <Col span={12}>
        <SectionLabel text="产品图片" />
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="image_path" label="产品图片" valuePropName="fileList" getValueFromEvent={e => e?.fileList}>
              <Upload listType="picture-card" maxCount={5} beforeUpload={() => false}>
                <div><PlusOutlined /><div style={{ marginTop: 8 }}>上传</div></div>
              </Upload>
            </Form.Item>
          </Col>
        </Row>

        <SectionLabel text="功能开关" />
        <Row gutter={[16, 8]}>
          <Col span={12}>
            <Form.Item name="status" label="有效状态" initialValue={1}>
              <BoolSwitch checkedChildren="打开" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="allow_discount" label="参与打折" initialValue={1}>
              <BoolSwitch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="is_common" label="设为常用" initialValue={0}>
              <BoolSwitch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="show_on_blueprint" label="点位图显示" initialValue={1}>
              <BoolSwitch checkedChildren="显示" unCheckedChildren="隐藏" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="sn_enabled" label="序列号" initialValue={0}>
              <BoolSwitch checkedChildren="有" unCheckedChildren="无" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="batch_enabled" label="批次号" initialValue={0}>
              <BoolSwitch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="extra_fee_stats" label="附加费用统计" initialValue={1}>
              <BoolSwitch checkedChildren="统计" unCheckedChildren="不统计" />
            </Form.Item>
          </Col>
        </Row>

        <SectionLabel text="费用与编码" />
        <Form.Item name="install_price" label="固定安装费">
          <InputNumber placeholder="请输入固定安装费金额" min={0} precision={2} style={{ width: '100%' }} addonBefore="¥" />
        </Form.Item>
        <Form.Item name="debug_price" label="固定调试费">
          <InputNumber placeholder="请输入固定调试费金额" min={0} precision={2} style={{ width: '100%' }} addonBefore="¥" />
        </Form.Item>
        <Form.Item name="external_code" label="外部编码">
          <Input placeholder="请输入外部编码" />
        </Form.Item>
      </Col>
    </Row>
  );
}
