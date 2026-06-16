import { useState } from 'react';
import { message, Modal, Input } from 'antd';
import request from '../../../utils/request';

export const useSolutionDesignHandlers = ({ brands }) => {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [floorPlanUrl, setFloorPlanUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [canvasDevices, setCanvasDevices] = useState([]);
  const [saving, setSaving] = useState(false);
  const [designTitle, setDesignTitle] = useState('');

  const handleUploadPlan = async (file) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await request.post('/designs/upload-plan', fd, {
        headers: { 'Content-Type': undefined },
      });
      const data = (res.data || res).data || res || {};
      setFloorPlanUrl(data.url || '');
      message.success('户型图上传成功');
    } catch { message.error('上传失败'); }
    setUploading(false);
    return false;
  };

  const handleCanvasClick = (e, canvasRef) => {
    if (!selectedProduct) { message.info('请先在左侧选择产品'); return; }
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
    const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);

    const exists = canvasDevices.find(d => d.product_id === selectedProduct.id);
    const deviceData = {
      product_id: selectedProduct.id,
      name: selectedProduct.name,
      model: selectedProduct.model,
      brand_name: selectedProduct.brand_name || brands.find(b => b.id === selectedProduct.brand_id)?.name || '',
      category_name: selectedProduct.category_name || '',
      retail_price: selectedProduct.retail_price || 0,
      cost_price: selectedProduct.cost_price || 0,
      image_path: selectedProduct.image_path || '',
      variant_attrs: selectedProduct.variant_attrs || null,
      x: parseFloat(x),
      y: parseFloat(y),
      quantity: 1,
    };
    if (exists) {
      setCanvasDevices(prev => prev.map(d =>
        d.product_id === selectedProduct.id ? { ...d, quantity: d.quantity + 1 } : d
      ));
    } else {
      setCanvasDevices(prev => [...prev, { id: Date.now(), ...deviceData }]);
    }
  };

  const handleDeviceQuantityChange = (id, value) => {
    setCanvasDevices(prev => prev.map(d => d.id === id ? { ...d, quantity: value || 1 } : d));
  };

  const handleDeleteDevice = (id) => {
    setCanvasDevices(prev => prev.filter(d => d.id !== id));
  };

  const handleRemovePlan = () => {
    setFloorPlanUrl('');
    setCanvasDevices([]);
  };

  const doSave = async (title, { canvasDevices: devices, floorPlanUrl: planUrl }) => {
    setSaving(true);
    const totalAmount = devices.reduce((s, d) => s + (d.retail_price || 0) * (d.quantity || 0), 0);
    const totalCost = devices.reduce((s, d) => s + (d.cost_price || 0) * (d.quantity || 0), 0);
    try {
      await request.post('/designs', {
        title,
        file_path: planUrl,
        items: JSON.stringify(devices),
        total_price: totalAmount,
        cost_price: totalCost,
        profit_price: totalAmount - totalCost,
        status: '初稿',
      });
      message.success('方案保存成功');
    } catch { message.error('保存失败'); }
    setSaving(false);
  };

  const handleSave = () => {
    if (!designTitle.trim()) {
      Modal.confirm({
        title: '保存方案',
        content: (
          <Input placeholder="请输入方案名称" onChange={e => setDesignTitle(e.target.value)}
            style={{ marginTop: 8 }} />
        ),
        onOk: async () => {
          if (!designTitle.trim()) { message.warning('请输入方案名称'); return; }
          await doSave(designTitle, { canvasDevices, floorPlanUrl });
        },
      });
      return;
    }
    doSave(designTitle, { canvasDevices, floorPlanUrl });
  };

  return {
    selectedProduct, setSelectedProduct,
    floorPlanUrl, setFloorPlanUrl,
    uploading,
    canvasDevices, setCanvasDevices,
    saving,
    designTitle, setDesignTitle,
    handleUploadPlan,
    handleCanvasClick,
    handleDeviceQuantityChange,
    handleDeleteDevice,
    handleRemovePlan,
    handleSave,
  };
};
