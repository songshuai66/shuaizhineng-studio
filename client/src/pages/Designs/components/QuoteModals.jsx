import { useState, useEffect } from 'react';
import {
  Modal, Form, Input, InputNumber, Radio, Checkbox,
  Select, Button, Space, Typography, message,
} from 'antd';
import request from '../../../utils/request';
import { generateDesignTitle } from '../../../utils/designTitle';
import { getCatStyle } from '../constants';
import ProductSelectorPanel from './ProductSelectorPanel';

const { Text } = Typography;

const QuoteModals = ({
  // Adjust discount
  adjustModalVisible, setAdjustModalVisible, handleAdjustPrice,
  discountMode, setDiscountMode, discountPercent, setDiscountPercent,
  hardwareSubtotal, discountedHardware, quoteItems,
  // Save as template
  saveModalVisible, setSaveModalVisible, handleSaveAsTemplate,
  saveForm, finalTotal,
  editingTemplateId, editingTemplateName,
  // Product detail
  detailProduct, setDetailProduct, brands,
  // Replace product
  replaceModalVisible, setReplaceModalVisible,
  searchKeyword, setSearchKeyword, filterCat, setFilterCat,
  filterBrand, setFilterBrand, filteredProducts, leafCategories,
  loading, doReplace,
  // Save info
  saveInfoModalVisible, setSaveInfoModalVisible, handleSaveWithInfo,
  saveInfoForm, customerOptions, dupConfirm, setDupConfirm,
  saving, doSave,
}) => {
  const [overwriteIndividual, setOverwriteIndividual] = useState(true);
  const [templateSaving, setTemplateSaving] = useState(false);

  // 编辑模板时预填模板名称
  useEffect(() => {
    if (saveModalVisible && editingTemplateId) {
      saveForm.setFieldsValue({ name: editingTemplateName });
    }
  }, [saveModalVisible, editingTemplateId, editingTemplateName, saveForm]);

  return (<>
    {/* Adjust Discount Modal */}
    <Modal title="调整折扣" open={adjustModalVisible} onCancel={() => setAdjustModalVisible(false)}
      onOk={() => handleAdjustPrice(overwriteIndividual)}
      data-dev="智能报价 > 调整折扣 | adjust_discount">
      <Form layout="vertical">
        <Form.Item label="折扣模式">
          <Radio.Group value={discountMode} onChange={e => {
            const newMode = e.target.value;
            if (newMode === 'unified' && discountMode === 'individual') {
              const hasItemDiscount = quoteItems.some(item => (item.item_discount || 100) !== 100);
              if (hasItemDiscount) {
                Modal.confirm({
                  title: '检测到已有单独折扣',
                  content: '切换到统一折扣后，是否覆盖已单独设置折扣的产品？',
                  okText: '覆盖全部',
                  cancelText: '保留旧折扣',
                  onOk: () => { setOverwriteIndividual(true); setDiscountMode(newMode); },
                  onCancel: () => { setOverwriteIndividual(false); setDiscountMode(newMode); },
                });
                return;
              }
            }
            setDiscountMode(newMode);
          }}>
            <Radio.Button value="unified">统一折扣</Radio.Button>
            <Radio.Button value="individual">单独折扣</Radio.Button>
          </Radio.Group>
        </Form.Item>
        {discountMode === 'unified' && (
          <>
            <Form.Item label="折扣比例（%）">
              <InputNumber min={1} max={200} value={discountPercent} onChange={setDiscountPercent} style={{ width: '100%' }}
                addonAfter="%" />
            </Form.Item>
            {quoteItems.some(item => (item.item_discount || 100) !== 100) && (
              <Form.Item>
                <Checkbox checked={overwriteIndividual} onChange={e => setOverwriteIndividual(e.target.checked)}>
                  覆盖已单独设置折扣的产品
                </Checkbox>
              </Form.Item>
            )}
          </>
        )}
        {discountMode === 'individual' && (
          <Text type="secondary">请在表格售价列中为每个产品单独设置折扣</Text>
        )}
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>硬件小计 ¥{hardwareSubtotal.toFixed(2)} → 折扣后 ¥{discountedHardware.toFixed(2)}</Text>
      </Form>
    </Modal>

    {/* Save as Template Modal */}
    <Modal title={editingTemplateId ? `更新模板：${editingTemplateName}` : '保存为模板'} open={saveModalVisible} onCancel={() => setSaveModalVisible(false)} confirmLoading={templateSaving} onOk={async () => { setTemplateSaving(true); const ok = await handleSaveAsTemplate(saveForm); setTemplateSaving(false); if (ok) setSaveModalVisible(false); }} data-dev="智能报价 > 存为模板 | save_as_template">
      <Form form={saveForm} layout="vertical">
        <Form.Item name="name" label="模板名称" rules={[{ required: true, message: '请输入模板名称' }]}>
          <Input placeholder="如：三室两厅标准方案" />
        </Form.Item>
        <Text type="secondary">{quoteItems.length} 个产品，硬件 ¥{hardwareSubtotal.toFixed(2)}，总计 ¥{finalTotal.toFixed(2)}（存为模板将自动脱敏，清除客户信息）</Text>
      </Form>
    </Modal>

    {/* Product Detail Modal */}
    <Modal title="产品详情" open={!!detailProduct} onCancel={() => setDetailProduct(null)} data-dev="智能报价 > 产品详情 | product_detail" footer={
      <Space>
        <Button onClick={() => setDetailProduct(null)}>关闭</Button>
        <Button type="primary" onClick={() => {
          const pid = detailProduct?.parent_id || detailProduct?.id;
          if (pid) window.open(`/products/form/${pid}/edit`, '_blank');
          setDetailProduct(null);
        }}>编辑产品</Button>
      </Space>
    } width={420}>
      {detailProduct && (() => {
        const hasVariants = detailProduct.variant_count > 0;
        const displayRetail = hasVariants
          ? (detailProduct.min_variant_retail_price || detailProduct.retail_price || 0)
          : (detailProduct.retail_price || 0);
        const displaySale = hasVariants
          ? (detailProduct.min_variant_sale_price || detailProduct.sale_price || 0)
          : (detailProduct.sale_price || 0);
        const minVariantPrice = hasVariants ? detailProduct.min_variant_price : null;
        return (
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{
            width: 100, height: 100, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
            background: (() => { const cs = getCatStyle(detailProduct.category_name); return cs.bg; })(),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {detailProduct.image_path ? (
              <img src={detailProduct.image_path} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (() => {
              const cs = getCatStyle(detailProduct.category_name);
              const Icon = cs.icon;
              return <Icon style={{ color: cs.color, fontSize: 40 }} />;
            })()}
          </div>
          <div style={{ flex: 1 }}>
            <Text strong style={{ fontSize: 15 }}>{detailProduct.name}</Text>
            <div style={{ marginTop: 4, color: '#86868b', fontSize: 13 }}>
              <div>型号：{detailProduct.model || '-'}</div>
              <div>品牌：{detailProduct.brand_name || brands.find(b => b.id === detailProduct.brand_id)?.name || '-'}</div>
              <div>分类：{detailProduct.category_name || '-'}</div>
              {detailProduct.variant_count > 0 && <div>规格数：{detailProduct.variant_count}</div>}
            </div>
            <div style={{ marginTop: 8 }}>
              <Text style={{ fontSize: 13, color: '#86868b' }}>官方零售价：</Text>
              <Text style={{ fontSize: 13 }}>¥{Number(displayRetail).toFixed(2)}</Text>
            </div>
            <div>
              <Text style={{ fontSize: 13, color: '#86868b' }}>售价：</Text>
              <Text strong style={{ fontSize: 16, color: '#ff4d4f' }}>¥{Number(displaySale).toFixed(2)}</Text>
            </div>
            {hasVariants && minVariantPrice != null && (
              <div>
                <Text style={{ fontSize: 13, color: '#86868b' }}>SKU最低价：</Text>
                <Text style={{ fontSize: 13, color: '#1677ff' }}>¥{Number(minVariantPrice).toFixed(2)} 起</Text>
              </div>
            )}
            {detailProduct.min_sale_price > 0 && (
              <div>
                <Text style={{ fontSize: 13, color: '#86868b' }}>最低零售价：</Text>
                <Text style={{ fontSize: 13 }}>¥{Number(detailProduct.min_sale_price).toFixed(2)}</Text>
              </div>
            )}
            {detailProduct.cost_price > 0 && (
              <div>
                <Text style={{ fontSize: 13, color: '#86868b' }}>成本价：</Text>
                <Text style={{ fontSize: 13 }}>¥{Number(detailProduct.cost_price).toFixed(2)}</Text>
              </div>
            )}
            <div style={{ marginTop: 8 }}>
              <Text style={{ fontSize: 12, color: '#86868b' }}>{detailProduct.description || '暂无简介'}</Text>
            </div>
          </div>
        </div>
      );})()}
    </Modal>

    {/* Replace Product Modal */}
    <Modal title="替换产品" open={replaceModalVisible} onCancel={() => { setReplaceModalVisible(false); setSearchKeyword(''); setFilterCat(undefined); setFilterBrand(undefined); }} footer={null} width={380} data-dev="智能报价 > 替换产品 | replace_product">
      <ProductSelectorPanel
        searchKeyword={searchKeyword} setSearchKeyword={setSearchKeyword}
        filterCat={filterCat} setFilterCat={setFilterCat}
        filterBrand={filterBrand} setFilterBrand={setFilterBrand}
        filteredProducts={filteredProducts}
        leafCategories={leafCategories} brands={brands}
        onSelectProduct={doReplace}
        loading={loading}
      />
    </Modal>

    {/* 方案信息弹窗 */}
    <Modal
      title="方案信息"
      open={saveInfoModalVisible}
      data-dev="智能报价 > 方案信息 | save_info"
      onOk={dupConfirm ? undefined : handleSaveWithInfo}
      onCancel={() => { setSaveInfoModalVisible(false); setDupConfirm(null); }}
      confirmLoading={saving && !dupConfirm}
      footer={dupConfirm ? (
        <div style={{ textAlign: 'center' }}>
          <Button onClick={() => setDupConfirm(null)} style={{ marginRight: 12 }}>返回修改</Button>
          <Button
            onClick={() => {
              const designId = dupConfirm.existingId;
              window.open(`/designs/export-preview/${designId}`, '_blank');
            }}
            style={{ marginRight: 12 }}
          >查看原版方案</Button>
          <Button type="primary" loading={saving} onClick={async () => {
            const designId = await doSave({ title: dupConfirm.title, customer_id: dupConfirm.customerId });
            if (!designId) { message.error('保存失败，请重试'); return; }
            setSaveInfoModalVisible(false);
            setDupConfirm(null);
            if (dupConfirm.shouldExport) {
              window.open('/designs/export-preview/' + designId, '_blank');
            } else {
              message.success('方案已保存');
            }
          }}>继续保存</Button>
        </div>
      ) : undefined}
    >
      {dupConfirm ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div style={{ fontSize: 15, marginBottom: 8 }}>
            该客户已有同名方案
          </div>
          <Text type="secondary" style={{ fontSize: 14 }}>「{dupConfirm.title}」</Text>
          <div style={{ marginTop: 12 }}>
            <Text type="secondary">是否继续保存？</Text>
          </div>
        </div>
      ) : (
        <Form form={saveInfoForm} layout="vertical">
          <Form.Item name="title" label="方案名称" rules={[{ required: true, message: '请输入方案名称' }]}>
            <Input placeholder="如：三室两厅智能方案" />
          </Form.Item>
          <Form.Item name="customer_id" label="关联客户">
            <Select showSearch placeholder="搜索并选择客户" filterOption={(input, option) => (option?.label ?? '').includes(input)}
              options={customerOptions} allowClear
              onChange={async (customerId) => {
                saveInfoForm.setFieldsValue({ customer_id: customerId });
                if (!customerId) return;
                try {
                  const res = await request.get(`/customers/${customerId}`);
                  const c = res?.data;
                  if (c) saveInfoForm.setFieldsValue({ title: generateDesignTitle(c, 'quote') });
                } catch {}
              }}
            />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="方案备注信息" />
          </Form.Item>
          <Form.Item name="shouldExport" valuePropName="checked">
            <Checkbox>保存后打开导出预览</Checkbox>
          </Form.Item>
        </Form>
      )}
    </Modal>
  </>
  );
};

export default QuoteModals;
