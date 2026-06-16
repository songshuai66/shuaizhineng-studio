import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';
import { message } from 'antd';

export { generatePreviewHTML } from './ExportPreviewHTML';

// 价格计算
export const computePricing = (items, fees, discountPercent) => {
  const hardwareSubtotal = items
    .filter(i => !i.is_gift)
    .reduce((s, i) => s + (i.unit_price || 0) * (i.quantity || 0), 0);
  const giftItems = items.filter(i => i.is_gift);
  const feeTotal = fees.reduce((s, f) => {
    if (f.fee_type === 'percent') return s + hardwareSubtotal * (f.fee_value || 0) / 100;
    return s + (f.fee_value || 0);
  }, 0);
  const discountedHardware = hardwareSubtotal * discountPercent / 100;
  const finalTotal = discountedHardware + feeTotal;
  return { hardwareSubtotal, giftItems, feeTotal, discountedHardware, finalTotal, discountPercent };
};

// 导出 PDF 文件
export const exportPDFFile = async (htmlContent, paperSize = 'a3') => {
  const isA3 = paperSize === 'a3';
  const containerWidth = isA3 ? '1680px' : '1240px';
  const container = document.createElement('div');
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = containerWidth;
  container.style.background = '#fff';
  container.innerHTML = htmlContent;
  document.body.appendChild(container);

  try {
    const pages = container.querySelectorAll('.page');
    const pdf = new jsPDF({ format: paperSize, orientation: 'landscape' });
    let first = true;

    for (const pageEl of pages) {
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 16;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (!first) pdf.addPage();
      first = false;

      let remainHeight = imgHeight;
      let srcY = 0;
      while (remainHeight > 0) {
        const sliceHeight = Math.min(remainHeight, pageHeight - 16);
        pdf.addImage(imgData, 'JPEG', 8, 8, imgWidth, imgHeight, undefined, 'FAST', 0, srcY / canvas.height * canvas.height);
        remainHeight -= sliceHeight;
        srcY += sliceHeight;
        if (remainHeight > 1) pdf.addPage();
      }
    }

    pdf.save(`报价方案_${new Date().toISOString().slice(0, 10)}.pdf`);
    message.success('PDF 导出成功');
  } catch (e) {
    message.error('PDF 生成失败');
  } finally {
    document.body.removeChild(container);
  }
};

// 导出 Excel 文件
export const exportExcelFile = (productItems, fees, settings, pricing) => {

  const headers = ['序号', '房间', '类别', '产品名称', '品牌', '官方零售价', '售价', '数量', '总价', '简介', '赠送'];

  const rows = [];
  const merges = [];
  let idx = 0;

  // 按房间分组，房间内按类别排序
  const byRoom = {};
  productItems.forEach(item => {
    const room = item.room || '未分配';
    if (!byRoom[room]) byRoom[room] = [];
    byRoom[room].push(item);
  });

  let rowIdx = 1; // 从第2行开始（第1行是表头）
  Object.entries(byRoom).forEach(([room, items]) => {
    const sorted = [...items].sort((a, b) => (a.category_name || '').localeCompare(b.category_name || ''));
    const roomStartRow = rowIdx;
    let catStartRow = rowIdx;
    let lastCat = null;

    sorted.forEach((item, ri) => {
      idx++;
      const cat = item.category_name || '未分类';
      const isFirstCat = cat !== lastCat;

      if (isFirstCat && ri > 0) {
        // 上一类别的合并区域
        if (catStartRow < rowIdx - 1) {
          merges.push({ s: { r: catStartRow, c: 2 }, e: { r: rowIdx - 1, c: 2 } });
        }
        catStartRow = rowIdx;
      }
      lastCat = cat;

      const retailPrice = item.sale_price || item.retail_price || 0;
      const unitPrice = item.is_gift ? 0 : (item.unit_price || 0);
      const total = item.is_gift ? '赠送' : (unitPrice * (item.quantity || 0)).toFixed(2);

      rows.push([
        idx,
        room,
        cat,
        item.name || '',
        item.brand_name || '-',
        retailPrice || 0,
        item.is_gift ? '赠送' : unitPrice,
        item.quantity || 1,
        total,
        item.description || '-',
        item.is_gift ? '是' : '',
      ]);
      rowIdx++;
    });

    // 最后一个类别的合并
    if (catStartRow < rowIdx - 1) {
      merges.push({ s: { r: catStartRow, c: 2 }, e: { r: rowIdx - 1, c: 2 } });
    }

    // 房间列合并
    const roomEndRow = rowIdx - 1;
    if (roomStartRow < roomEndRow) {
      merges.push({ s: { r: roomStartRow, c: 1 }, e: { r: roomEndRow, c: 1 } });
    }
  });

  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);

  // 房间列(C1)和类别列(C2)居中
  for (let r = 0; r <= rows.length; r++) {
    const roomCell = ws[XLSX.utils.encode_cell({ r, c: 1 })];
    const catCell = ws[XLSX.utils.encode_cell({ r, c: 2 })];
    if (roomCell) roomCell.s = { alignment: { horizontal: 'center', vertical: 'center' } };
    if (catCell) catCell.s = { alignment: { horizontal: 'center', vertical: 'center' } };
  }

  ws['!merges'] = merges;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '报价单');
  XLSX.writeFile(wb, `报价单_${new Date().toISOString().slice(0, 10)}.xlsx`);
  message.success('Excel 导出成功');
};
