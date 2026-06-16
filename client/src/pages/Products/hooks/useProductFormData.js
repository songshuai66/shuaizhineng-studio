import { useState, useMemo } from 'react';
import { message } from 'antd';
import request from '../../../utils/request';

export function useProductFormData() {
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [addCatModal, setAddCatModal] = useState(false);
  const [addBrandModal, setAddBrandModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newBrandName, setNewBrandName] = useState('');

  const fetchOptions = async () => {
    try {
      const [catRes, brandRes] = await Promise.all([
        request.get('/product-categories'),
        request.get('/product-brands'),
      ]);
      setCategories((catRes.data || catRes || {}).list || []);
      setBrands((brandRes.data || brandRes || {}).list || []);
    } catch { message.error('加载选项数据失败'); }
  };

  const buildCategoryTree = (list, parentId = 0) => {
    return list
      .filter(c => (c.parent_id || 0) === parentId && c.status !== 0)
      .map(c => ({
        title: c.name,
        value: c.id,
        children: buildCategoryTree(list, c.id),
      }));
  };

  const categoryTreeData = useMemo(() => buildCategoryTree(categories), [categories]);

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      await request.post('/product-categories', { name: newCatName.trim() });
      message.success('分类添加成功');
      setAddCatModal(false);
      setNewCatName('');
      fetchOptions();
    } catch { message.error('添加失败'); }
  };

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) return;
    try {
      await request.post('/product-brands', { name: newBrandName.trim() });
      message.success('品牌添加成功');
      setAddBrandModal(false);
      setNewBrandName('');
      fetchOptions();
    } catch { message.error('添加失败'); }
  };

  return {
    categories, setCategories,
    brands, setBrands,
    addCatModal, setAddCatModal,
    addBrandModal, setAddBrandModal,
    newCatName, setNewCatName,
    newBrandName, setNewBrandName,
    fetchOptions,
    buildCategoryTree,
    categoryTreeData,
    handleAddCategory, handleAddBrand,
  };
}
