import React, { useState } from 'react';
import { Modal, Select, Checkbox, Radio, message, Space, Typography } from 'antd';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

const { Text } = Typography;

const groupItems = (items, type) => {
  const grouped = {};
  items.forEach(item => {
    const key = type === 'room' ? (item.room || '未分配') :
                type === 'category' ? (item.category_name || '未分类') : '全部';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(item);
  });
  return grouped;
};

export default function AiQuoteExportModal({
  visible, onCancel,
  quoteItems, fees, discountPercent,
  hardwareSubtotal, discountedHardware, feeTotal, finalTotal,
  customerInfo = {}, giftItems = [],
}) {
  const [format, setFormat] = useState('pdf');
  const [groupBy, setGroupBy] = useState('room');
  const [pageMode, setPageMode] = useState('perGroup');
  const [includeIntroPages, setIncludeIntroPages] = useState(true);
  const [includeCover, setIncludeCover] = useState(true);
  const [hideCustomerInfo, setHideCustomerInfo] = useState(false);
  const [hideModel, setHideModel] = useState(false);
  const [showRetailPrice, setShowRetailPrice] = useState(true);
  const [showSellingPrice, setShowSellingPrice] = useState(true);
  const [showDiscountedPrice, setShowDiscountedPrice] = useState(true);
  const [exporting, setExporting] = useState(false);

  const productItems = quoteItems.filter(i => i._rowType === 'product');

  const handleExport = () => {
    if (productItems.length === 0) { message.warning('请先添加产品'); return; }
    setExporting(true);
    setTimeout(() => {
      if (format === 'excel') {
        exportExcel();
      } else {
        exportPDF();
      }
      setExporting(false);
      onCancel();
    }, 100);
  };

  // Build price column definitions (shared between Excel and PDF)
  const getPriceColumns = () => {
    const cols = [];
    if (showRetailPrice) cols.push({ header: '官方零售价', value: (item) => item.retail_price || 0 });
    if (showSellingPrice) cols.push({ header: '售价', value: (item) => item.is_gift ? '赠送' : (item.unit_price || 0) });
    if (showDiscountedPrice) cols.push({ header: '优惠价', value: (item) => item.is_gift ? '赠送' : Number(((item.unit_price || 0) * (1 - discountPercent / 100)).toFixed(2)) });
    return cols;
  };

  const exportExcel = () => {
    const priceCols = getPriceColumns();
    const headers = ['序号', '房间', '产品名称', '规格', '分类', '品牌',
      ...priceCols.map(c => c.header),
      '数量', '总价', '赠送', '简介'];
    const rows = [];
    const grouped = groupItems(productItems, groupBy);
    let idx = 0;
    Object.entries(grouped).forEach(([groupName, items]) => {
      items.forEach((item) => {
        idx++;
        let attrsStr = '';
        try { const a = typeof item.variant_attrs === 'string' ? JSON.parse(item.variant_attrs) : (item.variant_attrs || {}); attrsStr = Object.values(a).join('/'); } catch {}
        rows.push([
          idx, groupName, item.name, attrsStr || '-', item.category_name || '-', item.brand_name || '-',
          ...priceCols.map(c => c.value(item)),
          item.quantity || 1,
          item.is_gift ? '赠送' : ((item.unit_price || 0) * (item.quantity || 0)).toFixed(2),
          item.is_gift ? '是' : '', item.description || ''
        ]);
      });
    });
    const priceGaps = priceCols.map(() => '');
    fees.forEach(f => {
      rows.push(['', '', f.fee_name, '', '', '', ...priceGaps, '', f.fee_type === 'fixed' ? `¥${f.fee_value}` : `${f.fee_value}%`, '', '']);
    });
    rows.push(['', '', '硬件小计', '', '', '', ...priceGaps, '', hardwareSubtotal.toFixed(2), '', '']);
    if (discountPercent !== 100) rows.push(['', '', `折扣 ${discountPercent}%`, '', '', '', ...priceGaps, '', `-¥${(hardwareSubtotal - discountedHardware).toFixed(2)}`, '', '']);
    rows.push(['', '', '总计', '', '', '', ...priceGaps, '', finalTotal.toFixed(2), '', '']);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '报价单');
    XLSX.writeFile(wb, `报价单_${new Date().toISOString().slice(0, 10)}.xlsx`);
    message.success('Excel 导出成功');
  };

  const exportPDF = () => {
    const doc = new jsPDF({ format: 'a4', orientation: 'landscape' });
    let isFirstPage = true;

    // Cover
    if (includeCover) {
      doc.setFillColor(28, 28, 30);
      doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.text('智能家居方案', 20, 60);
      doc.setFontSize(13);
      if (!hideCustomerInfo) {
        const c = customerInfo || {};
        if (c.name) doc.text(`客户：${c.name}`, 20, 90);
        if (c.community) doc.text(`地址：${c.community}  ${c.house_area || ''}㎡`, 20, 105);
      }
      doc.text(`日期：${new Date().toLocaleDateString()}`, 20, 120);
      isFirstPage = false;
    }

    // Intro pages (product image gallery)
    if (includeIntroPages) {
      const grouped = groupItems(productItems.filter(i => !i.is_gift), groupBy);
      Object.entries(grouped).forEach(([groupName, items]) => {
        if (!isFirstPage) doc.addPage();
        isFirstPage = false;
        doc.setFontSize(14);
        doc.setTextColor(28, 28, 30);
        doc.text(`${groupName || '未分组'} — 共 ${items.length} 件`, 20, 25);
        let x = 20, y = 40;
        items.forEach((item) => {
          if (x > doc.internal.pageSize.getWidth() - 60) { x = 20; y += 55; }
          if (y > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); y = 30; x = 20; }
          doc.setDrawColor(200);
          doc.setFillColor(245, 245, 250);
          doc.roundedRect(x, y, 45, 38, 4, 4, 'FD');
          doc.setFontSize(7);
          doc.setTextColor(80, 80, 80);
          const lines = doc.splitTextToSize(item.name || '', 40);
          lines.slice(0, 3).forEach((line, li) => {
            doc.text(line, x + 2, y + 48 + li * 4);
          });
          x += 55;
        });
      });
    }

    // Device list — build dynamic columns
    const buildDeviceCols = () => {
      const cols = [
        { header: '#', width: 10, value: (item, idx) => String(idx + 1) },
        { header: '名称', width: hideModel ? 75 : 42, value: (item) => item.name || '' },
      ];
      if (!hideModel) cols.push({ header: '分类', width: 25, value: (item) => item.category_name || '-' });
      cols.push({ header: '品牌', width: 20, value: (item) => item.brand_name || '-' });
      if (showRetailPrice) cols.push({ header: '零售价', width: 18, value: (item) => `¥${Number(item.retail_price || 0).toFixed(0)}` });
      if (showSellingPrice) cols.push({ header: '售价', width: 18, value: (item) => item.is_gift ? '赠送' : `¥${Number(item.unit_price || 0).toFixed(0)}` });
      if (showDiscountedPrice) cols.push({ header: '优惠价', width: 18, value: (item) => item.is_gift ? '赠送' : `¥${Number(((item.unit_price || 0) * (1 - discountPercent / 100)).toFixed(0))}` });
      cols.push({ header: '数量', width: 12, value: (item) => String(item.quantity || 1) });
      cols.push({ header: '总价', width: 20, value: (item) => item.is_gift ? '赠送' : `¥${Number((item.unit_price || 0) * (item.quantity || 0)).toFixed(0)}` });
      cols.push({ header: '赠送', width: 12, value: (item) => item.is_gift ? '是' : '' });
      return cols;
    };
    const deviceCols = buildDeviceCols();

    const grouped = groupItems(productItems, groupBy);
    Object.entries(grouped).forEach(([groupName, items]) => {
      if (pageMode === 'perGroup' && !isFirstPage) doc.addPage();
      isFirstPage = false;

      const groupTotal = items.filter(i => !i.is_gift).reduce((s, i) => s + (i.unit_price || 0) * (i.quantity || 0), 0);
      doc.setFontSize(12);
      doc.setTextColor(28, 28, 30);
      doc.text(`${groupName || '未分组'} (${items.length}件) — ¥${groupTotal.toFixed(2)}`, 20, 25);

      let y = 36;
      doc.setFontSize(8);
      doc.setTextColor(100);
      let hx = 20;
      deviceCols.forEach(c => { doc.text(c.header, hx, y); hx += c.width; });

      y += 7;
      doc.setTextColor(28, 28, 30);
      items.forEach((item, idx) => {
        if (y > doc.internal.pageSize.getHeight() - 20) { doc.addPage(); y = 25; }
        let rx = 20;
        deviceCols.forEach(c => { doc.text(String(c.value(item, idx)), rx, y); rx += c.width; });
        y += 5;
      });
    });

    // Fee summary
    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(28, 28, 30);
    doc.text('费用汇总', 20, 25);
    doc.setFontSize(11);
    let fy = 42;
    doc.text(`硬件小计：¥${hardwareSubtotal.toFixed(2)}`, 20, fy); fy += 14;
    fees.forEach((f) => {
      const amt = f.fee_type === 'percent' ? hardwareSubtotal * (f.fee_value || 0) / 100 : (f.fee_value || 0);
      doc.text(`${f.fee_name}：¥${amt.toFixed(2)} (${f.fee_type === 'percent' ? f.fee_value + '%' : '固定'})`, 20, fy); fy += 14;
    });
    if (discountPercent !== 100) { doc.text(`折扣：${discountPercent}%  -¥${(hardwareSubtotal - discountedHardware).toFixed(2)}`, 20, fy); fy += 14; }
    if (giftItems.length > 0) { doc.text(`赠送产品：${giftItems.length} 件（不计入总价）`, 20, fy); fy += 14; }
    fy += 4;
    doc.setFontSize(14);
    doc.setTextColor(255, 77, 79);
    doc.text(`总计：¥${finalTotal.toFixed(2)}`, 20, fy);

    // Quote info
    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(28, 28, 30);
    doc.text('报价信息', 20, 25);
    doc.setFontSize(11);
    doc.text(`报价单号：Q-${Date.now().toString(36).toUpperCase()}`, 20, 42);
    doc.text(`日期：${new Date().toLocaleDateString()}`, 20, 56);
    if (!hideCustomerInfo) {
      const c = customerInfo || {};
      if (c.name) doc.text(`客户：${c.name}`, 20, 70);
      if (c.phone) doc.text(`电话：${c.phone}`, 20, 84);
      if (c.community) doc.text(`地址：${c.community}`, 20, 98);
    }

    doc.save(`报价方案_${new Date().toISOString().slice(0, 10)}.pdf`);
    message.success('PDF 导出成功');
  };

  return (
    <Modal title="导出方案" open={visible} onCancel={onCancel} onOk={handleExport} confirmLoading={exporting} width={520} okText="导出"
      data-dev="智能报价 > 导出方案弹窗 | ai_quote_export_modal">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <Text strong style={{ fontSize: 13 }}>导出格式</Text>
          <Radio.Group value={format} onChange={e => setFormat(e.target.value)} style={{ marginLeft: 12 }}>
            <Radio.Button value="pdf">PDF</Radio.Button>
            <Radio.Button value="excel">Excel</Radio.Button>
          </Radio.Group>
        </div>

        <div style={{ display: 'flex', gap: 24 }}>
          <div>
            <Text strong style={{ fontSize: 13 }}>分组方式</Text>
            <Select value={groupBy} onChange={setGroupBy} style={{ width: 100, marginLeft: 8 }}
              options={[{ label: '按房间', value: 'room' }, { label: '按分类', value: 'category' }, { label: '不分组', value: 'none' }]} />
          </div>
          <div>
            <Text strong style={{ fontSize: 13 }}>分页方式</Text>
            <Select value={pageMode} onChange={setPageMode} style={{ width: 110, marginLeft: 8 }}
              options={[{ label: '每组一页', value: 'perGroup' }, { label: '连续列表', value: 'continuous' }]} />
          </div>
        </div>

        {format === 'pdf' && (
          <div>
            <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>包含内容</Text>
            <Space wrap>
              <Checkbox checked={includeCover} onChange={e => setIncludeCover(e.target.checked)}>封面</Checkbox>
              <Checkbox checked={includeIntroPages} onChange={e => setIncludeIntroPages(e.target.checked)}>产品导览页</Checkbox>
              <Checkbox checked={hideCustomerInfo} onChange={e => setHideCustomerInfo(e.target.checked)}>隐藏客户信息</Checkbox>
              <Checkbox checked={hideModel} onChange={e => setHideModel(e.target.checked)}>隐藏型号</Checkbox>
            </Space>
          </div>
        )}

        <div>
          <Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>列显示</Text>
          <Space wrap>
            <Checkbox checked={showRetailPrice} onChange={e => setShowRetailPrice(e.target.checked)}>官方零售价</Checkbox>
            <Checkbox checked={showSellingPrice} onChange={e => setShowSellingPrice(e.target.checked)}>售价</Checkbox>
            <Checkbox checked={showDiscountedPrice} onChange={e => setShowDiscountedPrice(e.target.checked)}>优惠价</Checkbox>
          </Space>
        </div>
      </div>
    </Modal>
  );
}
