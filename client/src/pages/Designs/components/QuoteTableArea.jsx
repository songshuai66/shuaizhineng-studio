import { Table, Empty } from 'antd';
import QuoteSummaryBar from './QuoteSummaryBar';
import PricingConfigRow from './PricingConfigRow';

const QuoteTableArea = ({
  quoteItems,
  groupedDataSource,
  columns,
  columnControlUI,
  fees,
  discountMode,
  discountPercent,
  hardwareSubtotal,
  discountedHardware,
  installTotal,
  feeTotal,
  giftItems,
  finalTotal,
  saving,
  installFeeMode,
  setInstallFeeMode,
  setAdjustModalVisible,
  dragOverRight,
  setDragOverRight,
  handleAddProduct,
  handleSave,
  onExport,
  onAddFee,
}) => {
  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      transition: 'box-shadow 0.2s, border-color 0.2s',
    }} data-dev="智能报价 > 报价表 | quote_table"
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDragOverRight(true); }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragOverRight(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOverRight(false);
        try {
          const product = JSON.parse(e.dataTransfer.getData('application/json'));
          if (product?.id) handleAddProduct(product);
        } catch { /* ignore invalid drop */ }
      }}
    >
      {quoteItems.length > 0 && columnControlUI && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '4px 12px', background: '#fff', borderBottom: '1px solid #f0f0f0' }}>
          {columnControlUI}
        </div>
      )}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <style>{`
          .quote-table tr[data-row-type="room-header"] > td,
          .quote-table tr[data-row-type="group-header"] > td {
            border-top: 1px solid #999 !important;
          }
          .quote-table tr.room-last > td,
          .quote-table tr.group-last > td {
            border-bottom: 1px solid #999 !important;
          }
        `}</style>
        {quoteItems.length > 0 ? (
          <Table className="quote-table" columns={columns} dataSource={groupedDataSource} rowKey="key" pagination={false} size="small"
            bordered
            sticky={{ offsetHeader: 0 }}
            scroll={{ x: 1200 }}
            rowClassName={(record) => {
              if (record._isLastInRoom) return 'room-last';
              if (record._isLastInGroup) return 'group-last';
              return '';
            }}
          />
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#999' }}>
            <Empty description="请从左侧选择产品或应用模板" />
          </div>
        )}
      </div>

      {quoteItems.length > 0 && (
        <PricingConfigRow
          discountPercent={discountPercent}
          discountMode={discountMode}
          installFeeMode={installFeeMode}
          setInstallFeeMode={setInstallFeeMode}
          onAdjustDiscount={() => setAdjustModalVisible(true)}
          onAddFee={onAddFee}
        />
      )}

      <QuoteSummaryBar
        hardwareSubtotal={hardwareSubtotal}
        discountedHardware={discountedHardware}
        installTotal={installTotal}
        feeTotal={feeTotal}
        giftItems={giftItems}
        finalTotal={finalTotal}
        discountMode={discountMode}
        discountPercent={discountPercent}
        saving={saving}
        installFeeMode={installFeeMode}
        onAdjustDiscount={() => setAdjustModalVisible(true)}
        onSave={handleSave}
        onExport={onExport}
      />
    </div>
  );
};

export default QuoteTableArea;
