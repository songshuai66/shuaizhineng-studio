import React, { useState, useEffect } from 'react';
import {
  Form, Input, Button, Card, Tabs, Breadcrumb, message,
  Modal, Spin, Upload,
} from 'antd';
import { ArrowLeftOutlined, HomeOutlined, UploadOutlined } from '@ant-design/icons';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import request from '../../utils/request';
import { useProductVariants, PRESET_UNITS } from './hooks/useProductVariants';
import { useProductFormData } from './hooks/useProductFormData';
import { useProductSubmit } from './hooks/useProductSubmit';
import ProductVariantTab from './components/ProductVariantTab';
import ProductDetailTabs from './components/ProductDetailTabs';
import ProductFormFields from './components/ProductFormFields';

const urlToFileList = (url) => {
  if (!url) return [];
  return [{ uid: '-1', name: url.split('/').pop(), status: 'done', url, thumbUrl: url }];
};

export default function ProductForm({ open, mode, productId: propProductId, onClose, onSuccess }) {
  const navigate = useNavigate();
  const routeParams = useParams();
  const location = useLocation();

  const isModal = open !== undefined;
  const [internalMode, setInternalMode] = useState(mode || 'create');

  useEffect(() => {
    if (isModal && mode) setInternalMode(mode);
  }, [open, mode]);

  const productId = isModal ? propProductId : routeParams.id;
  const isView = isModal ? (internalMode === 'view') : (!!routeParams.id && !location.pathname.endsWith('/edit'));
  const isCreate = isModal ? (internalMode === 'create') : !routeParams.id;

  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [platforms, setPlatforms] = useState([]);

  const {
    categories, brands,
    addCatModal, setAddCatModal,
    addBrandModal, setAddBrandModal,
    newCatName, setNewCatName,
    newBrandName, setNewBrandName,
    fetchOptions, categoryTreeData,
    handleAddCategory, handleAddBrand,
  } = useProductFormData();

  const [unitCustom, setUnitCustom] = useState(false);

  const variantState = useProductVariants();
  const {
    hasVariants, setHasVariants,
    setSelectedSpecTypes, setSpecTypeValues,
    variantDetails, setVariantDetails,
    variantIdMap, setVariantIdMap,
    variantCombinations,
  } = variantState;

  const { handleSubmit } = useProductSubmit({ isCreate, productId, isModal, onSuccess, navigate });

  useEffect(() => {
    fetchOptions();
    fetchPlatforms();
    if (productId) fetchProduct(productId);
    else { form.resetFields(); setUnitCustom(false); }
  }, [productId]);

  useEffect(() => {
    const scrapeResult = location.state?.scrapeResult;
    if (!scrapeResult) return;

    window.history.replaceState({}, document.title);

    const formValues = {
      name: scrapeResult.name || '',
      model: scrapeResult.model || '',
      retail_price: scrapeResult.retail_price || undefined,
      sale_price: scrapeResult.sale_price || undefined,
      description: scrapeResult.description || '',
    };

    if (scrapeResult.mainImage) {
      formValues.image_path = [{ uid: '-1', name: scrapeResult.mainImage.split('/').pop(), status: 'done', url: scrapeResult.mainImage, thumbUrl: scrapeResult.mainImage }];
    }

    form.setFieldsValue(formValues);

    if (scrapeResult.specs) {
      const specMap = {
        dimensions: 'dimensions',
        weight: 'weight',
        power_supply: 'power_supply',
        communication_protocol: 'communication_protocol',
        installation_method: 'installation_method',
        rated_power: 'rated_power',
      };
      Object.entries(specMap).forEach(([from, to]) => {
        if (scrapeResult.specs[from]) form.setFieldValue(to, scrapeResult.specs[from]);
      });
    }
  }, [location.state?.scrapeResult]);

  const fetchPlatforms = async () => {
    try {
      const res = await request.get('/platforms');
      setPlatforms((res.data || res).list || []);
    } catch { message.error('加载平台列表失败'); }
  };

  const fetchProduct = async (id) => {
    setLoading(true);
    try {
      const res = await request.get(`/products/${id}`);
      const product = res.data || res;
      form.setFieldsValue({
        ...product,
        image_path: urlToFileList(product.image_path),
      });
      if (product.unit && !PRESET_UNITS.includes(product.unit)) {
        setUnitCustom(true);
      }
      if (product.variants && product.variants.length > 0) {
        setHasVariants(true);
        const typeSet = new Set();
        const valuesMap = {};
        const detailMap = {};
        const idMap = {};
        product.variants.forEach(v => {
          const attrs = v.variant_attrs_parsed || {};
          const entries = Object.entries(attrs);
          const label = entries.map(([, val]) => String(val)).join('/');
          entries.forEach(([key, val]) => {
            typeSet.add(key);
            if (!valuesMap[key]) valuesMap[key] = new Set();
            valuesMap[key].add(String(val));
          });
          detailMap[label] = {
            retail_price: v.retail_price,
            cost_price: v.cost_price,
            sale_price: v.sale_price,
            market_price: v.market_price,
            min_sale_price: v.min_sale_price,
            install_price: v.install_price,
            image_path: v.image_path,
            barcode: v.barcode,
          };
          idMap[label] = v.id;
        });
        setSelectedSpecTypes([...typeSet]);
        const sv = {};
        typeSet.forEach(t => { sv[t] = [...valuesMap[t]]; });
        setSpecTypeValues(sv);
        setVariantDetails(detailMap);
        setVariantIdMap(idMap);
        // 父体售价自动取子体最低价
        const minSalePrice = Math.min(...product.variants.map(v => v.sale_price || 0).filter(p => p > 0));
        if (minSalePrice > 0 && minSalePrice !== Infinity) {
          form.setFieldValue('sale_price', minSalePrice);
        }
      }
    } catch { message.error('加载产品信息失败'); }
    setLoading(false);
  };

  const handleClose = () => {
    if (isModal) {
      onClose?.();
    } else {
      navigate('/products/list');
    }
  };

  const basicTabChildren = (
    <>
      <ProductFormFields
        unitCustom={unitCustom}
        setUnitCustom={setUnitCustom}
        hasVariants={hasVariants}
        categoryTreeData={categoryTreeData}
        brands={brands}
        platforms={platforms}
        setAddCatModal={setAddCatModal}
        setAddBrandModal={setAddBrandModal}
        isView={isView}
        showBasicPrices={true}
      />
    </>
  );

  const variantTab = (
    <ProductVariantTab variantState={variantState} isCreate={isCreate} />
  );

  const tabItems = [
    { key: 'basic', label: '基本信息', children: basicTabChildren },
    ...(isCreate || (hasVariants && !isView) ? [{ key: 'variants', label: `多规格${variantCombinations.length > 0 ? ` (${variantCombinations.length})` : ''}`, children: variantTab }] : []),
    ...ProductDetailTabs(),
  ];

  const footerButtons = (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24, paddingTop: 16, borderTop: '1px solid #f2f2f7' }}>
      {isView ? (
        <>
          <Button type="primary" onClick={() => setInternalMode('edit')} size="large" style={{ borderRadius: 10, width: 160 }} data-dev="产品表单 > 操作 > 编辑 | to_edit">
            编辑
          </Button>
          <Button onClick={handleClose} size="large" style={{ borderRadius: 10, width: 120 }} data-dev="产品表单 > 操作 > 关闭 | close">
            关闭
          </Button>
        </>
      ) : (
        <>
          <Button type="primary" onClick={() => handleSubmit(form, hasVariants, variantCombinations, variantIdMap)} size="large" style={{ borderRadius: 10, width: 160 }} data-dev="产品表单 > 操作 > 提交 | submit">
            {isCreate ? '确认新增' : '保存修改'}
          </Button>
          <Button onClick={handleClose} size="large" style={{ borderRadius: 10, width: 120 }} data-dev="产品表单 > 操作 > 取消 | cancel">
            取消
          </Button>
        </>
      )}
    </div>
  );

  const formContent = (
    <>
      <Form form={form} layout="vertical" disabled={isView}>
        <Tabs defaultActiveKey="basic" items={tabItems} data-dev="产品表单 > 标签页 | tabs" />
      </Form>
      {footerButtons}
    </>
  );

  // --- Modal Mode ---
  if (isModal) {
    const modalTitle = isView ? '产品详情' : (isCreate ? '新增产品' : '编辑产品');
    return (
      <Modal
        title={modalTitle}
        open={open}
        onCancel={handleClose}
        width={1000}
        destroyOnHidden
        footer={null}
        styles={{ body: { maxHeight: '70vh', overflowY: 'auto', padding: '20px 24px' } }}
      >
        <Spin spinning={loading}>
          {formContent}
        </Spin>

        <Modal title="新增分类" open={addCatModal} onOk={handleAddCategory} onCancel={() => { setAddCatModal(false); setNewCatName(''); }} okText="确认" cancelText="取消">
          <Input placeholder="请输入分类名称" value={newCatName} onChange={e => setNewCatName(e.target.value)} />
        </Modal>

        <Modal title="新增品牌" open={addBrandModal} onOk={handleAddBrand} onCancel={() => { setAddBrandModal(false); setNewBrandName(''); }} okText="确认" cancelText="取消">
          <Input placeholder="请输入品牌名称" value={newBrandName} onChange={e => setNewBrandName(e.target.value)} />
        </Modal>
      </Modal>
    );
  }

  // --- Page Mode ---
  return (
    <div style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Breadcrumb
          items={[
            { title: <><HomeOutlined /> 首页</> },
            { title: <a onClick={() => navigate('/products/list')}>产品管理</a> },
            { title: isView ? '产品详情' : (isCreate ? '新增产品' : '编辑产品') },
          ]}
        />
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/products/list')} style={{ borderRadius: 10 }} data-dev="产品表单 > 导航 > 返回列表 | back">
          返回列表
        </Button>
      </div>

      <Spin spinning={loading}>
        <Card style={{ borderRadius: 14 }}>
          {formContent}
        </Card>
      </Spin>

      <Modal title="新增分类" open={addCatModal} onOk={handleAddCategory} onCancel={() => { setAddCatModal(false); setNewCatName(''); }} okText="确认" cancelText="取消">
        <Input placeholder="请输入分类名称" value={newCatName} onChange={e => setNewCatName(e.target.value)} />
      </Modal>

      <Modal title="新增品牌" open={addBrandModal} onOk={handleAddBrand} onCancel={() => { setAddBrandModal(false); setNewBrandName(''); }} okText="确认" cancelText="取消">
        <Input placeholder="请输入品牌名称" value={newBrandName} onChange={e => setNewBrandName(e.target.value)} />
      </Modal>
    </div>
  );
}
