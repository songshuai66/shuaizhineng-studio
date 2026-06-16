import React from 'react';
import { Button, Space, Dropdown, Checkbox } from 'antd';
import {
  PlusOutlined, ImportOutlined, PictureOutlined,
  MoreOutlined, AppstoreOutlined, ShoppingOutlined, EyeOutlined,
} from '@ant-design/icons';

export default function ProductActionBar({
  selectedRowKeys,
  batchLoading,
  batchMenuItems, handleBatchMenu,
  columnMeta, isColumnVisible, toggleColumn,
  onAddProduct,
  onOpenImport, onOpenBatchImage,
  onScrapeImport,
  onScrapeLogin,
  onScrapeHistory,
}) {
  const ecommerceItems = [
    { key: 'import', icon: <ImportOutlined />, label: '从电商导入', onClick: onScrapeImport },
    { key: 'login', icon: <ShoppingOutlined />, label: '登录电商', onClick: onScrapeLogin },
    { key: 'history', icon: <EyeOutlined />, label: '抓取历史', onClick: onScrapeHistory },
  ];

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, alignItems: 'center' }}>
      <Space size={8}>
        <Button type="primary" icon={<PlusOutlined />} onClick={onAddProduct} style={{ borderRadius: 10 }}>新增产品</Button>
        <Dropdown menu={{ items: ecommerceItems }} trigger="click">
          <Button icon={<ShoppingOutlined />} style={{ borderRadius: 10 }}>电商导入</Button>
        </Dropdown>
        <Dropdown
          menu={{
            items: [
              { key: 'import', icon: <ImportOutlined />, label: '批量导入', onClick: onOpenImport },
              { key: 'batch_image', icon: <PictureOutlined />, label: '批量传图', onClick: onOpenBatchImage },
            ],
          }}
          trigger="click"
        >
          <Button icon={<ImportOutlined />} style={{ borderRadius: 10 }}>批量工具</Button>
        </Dropdown>
        {selectedRowKeys.length > 0 && (
          <>
            <span style={{ fontSize: 13, color: '#86868b' }}>已选 <strong style={{ color: '#007AFF' }}>{selectedRowKeys.length}</strong> 项</span>
            <Dropdown menu={{ items: batchMenuItems, onClick: handleBatchMenu }} disabled={batchLoading}>
              <Button icon={<MoreOutlined />} loading={batchLoading} style={{ borderRadius: 10 }}>批量操作</Button>
            </Dropdown>
          </>
        )}
      </Space>
      <Space size={8}>
        <Dropdown
          menu={{
            items: columnMeta.map(m => ({
              key: m.key,
              label: (
                <span onClick={e => e.stopPropagation()}>
                  <Checkbox checked={isColumnVisible(m.key)} onChange={() => toggleColumn(m.key)}>{m.label}</Checkbox>
                </span>
              ),
            })),
          }}
          trigger="click"
        >
          <Button icon={<AppstoreOutlined />} style={{ borderRadius: 10 }}>列设置</Button>
        </Dropdown>
      </Space>
    </div>
  );
}
