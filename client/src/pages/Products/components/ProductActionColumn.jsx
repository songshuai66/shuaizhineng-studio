import { Space, Button, Tooltip, Popconfirm } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined } from '@ant-design/icons';

export default function renderActions(r, { filterStatus, handleStatusChange, handleBatchHardDeleteByIds, handleDelete, setFormModal }) {
  if (filterStatus === 2) {
    return (
      <Space size={4}>
        <Tooltip title="详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setFormModal({ open: true, mode: 'view', productId: r.id })} data-dev={`产品列表 > 操作 > 详情 | view_${r.id}`} /></Tooltip>
        <Tooltip title="恢复"><Button type="text" size="small" icon={<CheckCircleOutlined />} style={{ color: 'green' }} onClick={() => handleStatusChange(r.id, 1, r._rowType, r.parent_id)} data-dev={`产品列表 > 操作 > 恢复 | restore_${r.id}`} /></Tooltip>
        <Popconfirm title="永久删除？无法恢复" onConfirm={() => handleBatchHardDeleteByIds([r.id])}>
          <Tooltip title="永久删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev={`产品列表 > 操作 > 永久删除 | hard_del_${r.id}`} /></Tooltip>
        </Popconfirm>
      </Space>
    );
  }

  if (r._rowType === 'group') {
    return (
      <Space size={4}>
        <Tooltip title="详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setFormModal({ open: true, mode: 'view', productId: r.id })} data-dev={`产品列表 > 操作 > 详情 | view_${r.id}`} /></Tooltip>
        <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => setFormModal({ open: true, mode: 'edit', productId: r.id })} data-dev={`产品列表 > 操作 > 编辑 | edit_${r.id}`} /></Tooltip>
        <Popconfirm title="移至已删除？将同时删除所有变体" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev={`产品列表 > 操作 > 删除 | del_${r.id}`} /></Tooltip>
        </Popconfirm>
      </Space>
    );
  }

  if (r._rowType === 'sku') {
    return (
      <Space size={4}>
        <Tooltip title="详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setFormModal({ open: true, mode: 'view', productId: r.id })} data-dev={`产品列表 > 操作 > 详情 | view_${r.id}`} /></Tooltip>
        <Tooltip title="这是规格子项，不能单独修改。请编辑上方的主产品，所有规格会同步更新。">
          <Button type="text" size="small" icon={<EditOutlined />} disabled style={{ color: '#c7c7cc' }} data-dev={`产品列表 > 操作 > 编辑禁用 | edit_disabled_${r.id}`} />
        </Tooltip>
        <Popconfirm title="移至已删除？" onConfirm={() => handleDelete(r.id)}>
          <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev={`产品列表 > 操作 > 删除 | del_${r.id}`} /></Tooltip>
        </Popconfirm>
      </Space>
    );
  }

  return (
    <Space size={4}>
      <Tooltip title="详情"><Button type="text" size="small" icon={<EyeOutlined />} onClick={() => setFormModal({ open: true, mode: 'view', productId: r.id })} data-dev={`产品列表 > 操作 > 详情 | view_${r.id}`} /></Tooltip>
      <Tooltip title="编辑"><Button type="text" size="small" icon={<EditOutlined />} onClick={() => setFormModal({ open: true, mode: 'edit', productId: r.id })} data-dev={`产品列表 > 操作 > 编辑 | edit_${r.id}`} /></Tooltip>
      <Popconfirm title="移至已删除？" onConfirm={() => handleDelete(r.id)}>
        <Tooltip title="删除"><Button type="text" size="small" danger icon={<DeleteOutlined />} data-dev={`产品列表 > 操作 > 删除 | del_${r.id}`} /></Tooltip>
      </Popconfirm>
    </Space>
  );
}
