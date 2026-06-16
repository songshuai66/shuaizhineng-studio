import { message } from 'antd';
import request from '../../../utils/request';

const fileListToUrl = (fileList) => {
  if (!fileList || fileList.length === 0) return undefined;
  const file = fileList[0];
  if (file.uid === '-1') return file.url; // 编辑回显的占位文件，保留原URL
  return file.url || file.response?.data?.url || file.response?.url || '';
};

export function useProductSubmit({ isCreate, productId, isModal, onSuccess, navigate }) {
  const handleSubmit = async (form, hasVariants, variantCombinations, variantIdMap) => {
    try {
      const values = await form.validateFields();
      const imageUrl = fileListToUrl(values.image_path);
      const payload = { ...values };
      if (imageUrl !== undefined) {
        payload.image_path = imageUrl;
      } else {
        delete payload.image_path;
      }

      if (!isCreate && productId) {
        await request.put(`/products/${productId}`, payload);
        if (hasVariants && variantCombinations.length > 0) {
          await Promise.all(variantCombinations.map(c => {
            const vid = variantIdMap[c.label];
            if (!vid) return Promise.resolve();
            return request.patch(`/products/${vid}/prices`, {
              retail_price: c.retail_price ?? 0,
              cost_price: c.cost_price ?? 0,
              sale_price: c.sale_price ?? 0,
              market_price: c.market_price ?? 0,
              min_sale_price: c.min_sale_price ?? null,
              install_price: c.install_price ?? null,
              image_path: c.image_path ?? null,
            });
          }));
        }
        message.success('更新成功');
      } else if (isCreate && hasVariants && variantCombinations.length > 0) {
        const parentRes = await request.post('/products', payload);
        const parentId = parentRes.data?.id;
        if (!parentId) { message.error('创建父产品失败'); return; }
        const combinations = variantCombinations.map(c => ({
          name: `${payload.name} ${c.label}`,
          variant_attrs: c.variant_attrs,
          retail_price: c.retail_price ?? 0,
          cost_price: c.cost_price ?? 0,
          sale_price: c.sale_price ?? 0,
          market_price: c.market_price ?? 0,
          min_sale_price: c.min_sale_price ?? null,
          install_price: c.install_price ?? null,
          image_path: c.image_path ?? null,
        }));
        await request.post('/products/batch-variants', { parent_id: parentId, combinations });
        message.success(`创建成功，已生成 ${combinations.length} 个变体`);
      } else {
        await request.post('/products', payload);
        message.success('新增成功');
      }

      if (isModal) {
        onSuccess?.();
      } else {
        navigate('/products/list');
      }
    } catch (e) {
      if (e?.errorFields) {
        form.scrollToField(e.errorFields[0].name, { behavior: 'smooth', block: 'center' });
        return;
      }
      message.error(e?.message || '操作失败');
    }
  };

  return { handleSubmit };
}
