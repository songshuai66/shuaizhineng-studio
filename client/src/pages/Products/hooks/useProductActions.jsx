import { useState, useMemo } from 'react';
import { message, Modal, TreeSelect } from 'antd';
import { DeleteOutlined, ExportOutlined, FolderOpenOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import request from '../../../utils/request';

function extractIds(keys) {
  return keys.map(k => Number(String(k).replace(/^(group_|sku_|prod_)/, '')));
}

export function useProductActions({ fetchData, pagination, data, fullDataRef, filterStatus, selectedRowKeys, setSelectedRowKeys, categoryTreeData }) {
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchCatModalOpen, setBatchCatModalOpen] = useState(false);
  const [batchCatId, setBatchCatId] = useState(null);

  const handleDelete = async (id) => {
    try {
      await request.delete(`/products/${id}`);
      message.success('已移至已删除');
      fetchData(pagination.current);
    } catch { message.error('删除失败'); }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) { message.warning('请先选择产品'); return; }
    const ids = extractIds(selectedRowKeys);
    setBatchLoading(true);
    try {
      await request.post('/products/batch', { ids, action: 'delete' });
      message.success(`已将 ${ids.length} 个产品移至已删除`);
      setSelectedRowKeys([]);
      fetchData(pagination.current);
    } catch { message.error('批量删除失败'); }
    setBatchLoading(false);
  };

  const handleBatchHardDelete = async () => {
    if (selectedRowKeys.length === 0) { message.warning('请先选择产品'); return; }
    const ids = extractIds(selectedRowKeys);
    await doHardDelete(ids);
    setSelectedRowKeys([]);
  };

  const handleBatchHardDeleteByIds = async (ids) => {
    await doHardDelete(ids);
  };

  const doHardDelete = async (ids) => {
    setBatchLoading(true);
    try {
      await request.post('/products/batch', { ids, action: 'hardDelete' });
      message.success(`已永久删除 ${ids.length} 个产品`);
      fetchData(pagination.current);
    } catch { message.error('永久删除失败'); }
    setBatchLoading(false);
  };

  const handleBatchStatus = async (status) => {
    if (selectedRowKeys.length === 0) { message.warning('请先选择产品'); return; }
    const ids = extractIds(selectedRowKeys);
    setBatchLoading(true);
    try {
      await request.post('/products/batch', { ids, action: 'updateStatus', params: { status } });
      message.success(`成功更新 ${ids.length} 个产品状态`);
      setSelectedRowKeys([]);
      fetchData(pagination.current);
    } catch { message.error('批量更新失败'); }
    setBatchLoading(false);
  };

  const handleBatchExport = () => {
    if (selectedRowKeys.length === 0) { message.warning('请先选择产品'); return; }
    const ids = extractIds(selectedRowKeys);
    const selected = data.filter(r => ids.includes(r.id));
    const headers = ['产品名称', '型号', '类别', '品牌', '单位', '官方价', '成本价', '零售价', '条形码', '外部编码', '来源', '描述'];
    const rows = selected.map(r => [
      r.name, r.model, r.category_name || '', r.brand_name || '', r.unit, r.retail_price, r.cost_price, r.sale_price, r.market_price,
      r.barcode, r.external_code, r.source, r.description,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '导出产品');
    XLSX.writeFile(wb, `产品批量导出_${selectedRowKeys.length}条.xlsx`);
    message.success(`已导出 ${selectedRowKeys.length} 条产品`);
  };

  const batchMenuItems = useMemo(() => {
    if (filterStatus === 2) {
      return [
        { key: 'restore', label: '恢复（设为打开）', icon: <span style={{ color: 'green' }}>●</span> },
        { key: 'permanentDelete', label: '永久删除', icon: <DeleteOutlined />, danger: true },
        { type: 'divider' },
        { key: 'export', label: '批量导出', icon: <ExportOutlined /> },
      ];
    }
    return [
      { key: 'delete', label: '批量删除（移至已删除）', icon: <DeleteOutlined />, danger: true },
      { type: 'divider' },
      { key: 'assignCategory', label: '批量分类', icon: <FolderOpenOutlined /> },
      { key: 'status-1', label: '批量设为打开', icon: <span style={{ color: 'green' }}>●</span> },
      { key: 'status-0', label: '批量设为关闭', icon: <span style={{ color: 'orange' }}>●</span> },
      { type: 'divider' },
      { key: 'export', label: '批量导出', icon: <ExportOutlined /> },
    ];
  }, [filterStatus]);

  const handleBatchCategory = async () => {
    if (!batchCatId) { message.warning('请选择分类'); return; }
    if (selectedRowKeys.length === 0) { message.warning('请先选择产品'); return; }
    const ids = extractIds(selectedRowKeys);
    setBatchLoading(true);
    try {
      await request.post('/products/batch', { ids, action: 'assignCategory', params: { category_id: batchCatId } });
      message.success(`已将 ${ids.length} 个产品分配到分类`);
      setSelectedRowKeys([]);
      setBatchCatModalOpen(false);
      setBatchCatId(null);
      fetchData(pagination.current);
    } catch { message.error('分配分类失败'); }
    setBatchLoading(false);
  };

  const handleBatchMenu = ({ key }) => {
    if (key === 'delete') handleBatchDelete();
    else if (key === 'restore') handleBatchStatus(1);
    else if (key === 'permanentDelete') handleBatchHardDelete();
    else if (key === 'status-0') handleBatchStatus(0);
    else if (key === 'status-1') handleBatchStatus(1);
    else if (key === 'export') handleBatchExport();
    else if (key === 'assignCategory') { setBatchCatModalOpen(true); setBatchCatId(null); }
  };

  const handleStatusChange = async (id, status, rowType, parentId) => {
    const all = fullDataRef.current.length > 0 ? fullDataRef.current : data;
    try {
      if (rowType === 'group') {
        const childIds = all.filter(p => p.parent_id === id).map(p => p.id);
        await request.post('/products/batch', { ids: [id, ...childIds], action: 'updateStatus', params: { status } });
      } else if (rowType === 'sku' && status === 0) {
        const parent = all.find(p => p.id === parentId);
        if (parent) {
          const { id: _pid, parent_id: _ppid, variant_attrs: _va, ...copy } = parent;
          const existingOffParent = all.find(p =>
            p.parent_id === null && p.id !== parentId &&
            p.name === parent.name && p.category_id === parent.category_id && p.brand_id === parent.brand_id &&
            all.filter(c => c.parent_id === p.id).length > 0 &&
            all.filter(c => c.parent_id === p.id).every(c => c.status === 0)
          );
          const offParentId = existingOffParent?.id;
          if (offParentId) {
            await request.post('/products/batch', { ids: [id], action: 'updateStatus', params: { status: 0 } });
            await request.post('/products/batch', { ids: [id], action: 'reassignParent', params: { parent_id: offParentId } });
          } else {
            const newParentRes = await request.post('/products', { ...copy, status: 0, barcode: '' });
            const newId = newParentRes.data?.id;
            if (newId) {
              await request.post('/products/batch', { ids: [id], action: 'updateStatus', params: { status: 0 } });
              await request.post('/products/batch', { ids: [id], action: 'reassignParent', params: { parent_id: newId } });
            }
          }
        }
      } else if (rowType === 'sku' && status === 1) {
        const currentParent = all.find(p => p.id === parentId);
        const siblingParent = currentParent ? (
          all.find(p =>
            p.parent_id === null && p.id !== parentId &&
            p.name === currentParent.name &&
            p.category_id === currentParent.category_id &&
            p.brand_id === currentParent.brand_id &&
            p.status === 1 &&
            all.some(c => c.parent_id === p.id && c.status === 1)
          ) ||
          all.find(p =>
            p.parent_id === null && p.id !== parentId &&
            p.name === currentParent.name &&
            p.category_id === currentParent.category_id &&
            p.brand_id === currentParent.brand_id &&
            p.status === 1
          )
        ) : null;
        if (siblingParent) {
          await request.post('/products/batch', { ids: [id], action: 'reassignParent', params: { parent_id: siblingParent.id } });
          const remaining = all.filter(p => p.parent_id === parentId && p.id !== id);
          if (remaining.length === 0) {
            await request.post('/products/batch', { ids: [parentId], action: 'hardDelete' });
          }
          await request.post('/products/batch', { ids: [id], action: 'updateStatus', params: { status: 1 } });
        } else {
          const idsToRestore = currentParent && currentParent.status === 2 ? [id, parentId] : [id];
          await request.post('/products/batch', { ids: idsToRestore, action: 'updateStatus', params: { status: 1 } });
        }
      } else {
        await request.put(`/products/${id}`, { status });
      }
      fetchData(pagination.current);
    } catch (e) {
      message.error('变更失败');
    }
  };

  const batchCategoryModal = (
    <Modal
      title="批量分配分类"
      open={batchCatModalOpen}
      onOk={handleBatchCategory}
      onCancel={() => { setBatchCatModalOpen(false); setBatchCatId(null); }}
      confirmLoading={batchLoading}
      okText="确认"
      cancelText="取消"
      destroyOnHidden
    >
      <div style={{ margin: '16px 0' }}>
        <p style={{ marginBottom: 8, color: '#86868b' }}>已选 {selectedRowKeys.length} 个产品，分配到：</p>
        <TreeSelect
          placeholder="选择分类"
          value={batchCatId}
          onChange={setBatchCatId}
          treeDefaultExpandAll
          allowClear
          style={{ width: '100%' }}
          treeData={categoryTreeData || []}
        />
      </div>
    </Modal>
  );

  return {
    batchLoading,
    handleDelete,
    handleBatchDelete,
    handleBatchHardDelete,
    handleBatchHardDeleteByIds,
    handleBatchStatus,
    handleBatchExport,
    batchMenuItems,
    handleBatchMenu,
    handleStatusChange,
    extractIds,
    batchCategoryModal,
  };
}
