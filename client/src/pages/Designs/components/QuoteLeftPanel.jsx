import { Button, Typography, Empty, Segmented } from 'antd';
import { AppstoreOutlined, ShoppingOutlined, OrderedListOutlined } from '@ant-design/icons';
import ProductSelectorPanel from './ProductSelectorPanel';
import RoomOrderPanel from './RoomOrderPanel';

const { Text } = Typography;

const QuoteLeftPanel = ({
  leftMode,
  setLeftMode,
  templates,
  handleApplyTemplate,
  searchKeyword,
  setSearchKeyword,
  filterCat,
  setFilterCat,
  filterBrand,
  setFilterBrand,
  filteredProducts,
  leafCategories,
  brands,
  handleAddProduct,
  setDetailProduct,
  quoteItems,
  loading,
  roomSortOrder,
  onRoomReorder,
}) => {
  const renderTemplatePanel = () => (
    <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
      {templates.length > 0 ? templates.map(tpl => (
        <div key={tpl.id} style={{
          border: '1px solid #f0f0f0', borderRadius: 8, padding: 14, marginBottom: 10,
          cursor: 'pointer', transition: 'all 0.2s',
        }} onClick={() => handleApplyTemplate(tpl)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <Text strong>{tpl.name}</Text>
              <div><Text type="secondary" style={{ fontSize: 12 }}>
                {tpl.product_count || 0} 个产品 · ¥{Number(tpl.total_price || 0).toFixed(2)}
              </Text></div>
            </div>
            <Button size="small" style={{ borderColor: '#007AFF', color: '#007AFF' }}>应用</Button>
          </div>
        </div>
      )) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无模板，可将当前报价保存为模板" />
      )}
    </div>
  );

  const renderRoomSortPanel = () => (
    <div style={{ flex: 1, overflow: 'auto' }}>
      <RoomOrderPanel rooms={roomSortOrder} onReorder={onRoomReorder} />
    </div>
  );

  return (
    <div style={{ width: 260, borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      <div style={{ padding: '10px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'center' }} data-dev="智能报价 > 左侧面板 | left_panel">
        <Segmented value={leftMode} onChange={v => setLeftMode(v)}
          options={[
            { label: '产品', value: 'product', icon: <ShoppingOutlined /> },
            { label: '模板', value: 'template', icon: <AppstoreOutlined /> },
            { label: '排序', value: 'roomSort', icon: <OrderedListOutlined /> },
          ]} style={{ width: '100%' }} />
      </div>
      {leftMode === 'product' && (
        <ProductSelectorPanel
          searchKeyword={searchKeyword} setSearchKeyword={setSearchKeyword}
          filterCat={filterCat} setFilterCat={setFilterCat}
          filterBrand={filterBrand} setFilterBrand={setFilterBrand}
          filteredProducts={filteredProducts}
          leafCategories={leafCategories} brands={brands}
          onSelectProduct={handleAddProduct}
          onShowDetail={setDetailProduct}
          quoteItems={quoteItems}
          loading={loading}
        />
      )}
      {leftMode === 'template' && renderTemplatePanel()}
      {leftMode === 'roomSort' && renderRoomSortPanel()}
    </div>
  );
};

export default QuoteLeftPanel;
