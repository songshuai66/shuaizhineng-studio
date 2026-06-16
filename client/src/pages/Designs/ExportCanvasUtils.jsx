// client/src/pages/Designs/ExportCanvasUtils.jsx

import { jsPDF } from 'jspdf';
import { getPdfConfig } from './constants';

// 主题配色和字体配置
export const THEMES = {
  'luxury-gold': {
    name: '奢华金黑',
    label: '电子版',
    cover: { bg: [10, 22, 40], titleColor: [240, 230, 200], accentColor: [201, 168, 76], accentWidth: 100, subtitleColor: [138, 155, 181], infoColor: [100, 116, 139], companyColor: [138, 155, 181], topLine: [201, 168, 76], cornerAlpha: 0.08 },
    inner: { bg: [255,255,255], cardBg: [255,255,255], textColor: [29,29,31], mutedColor: [134,134,139], accentColor: [201,168,76], tableHeaderBg: [250,250,250], sectionBarColor: [201,168,76] },
  },
  'clean-white': {
    name: '极简白底',
    label: '打印版',
    cover: { bg: [255,255,255], titleColor: [29,29,31], accentColor: [201,168,76], accentWidth: 100, subtitleColor: [134,134,139], infoColor: [174,174,178], companyColor: [134,134,139], topLine: [201,168,76], cornerAlpha: 0.1 },
    inner: { bg: [255,255,255], cardBg: [255,255,255], textColor: [29,29,31], mutedColor: [134,134,139], accentColor: [201,168,76], tableHeaderBg: [250,250,250], sectionBarColor: [201,168,76] },
  },
  'warm-beige': {
    name: '温暖米色',
    label: '打印版',
    cover: { bg: [250,247,242], titleColor: [61,50,38], accentColor: [180,160,134], accentWidth: 100, subtitleColor: [138,122,102], infoColor: [138,122,102], companyColor: [138,122,102], topLine: [180,160,134], cornerAlpha: 0.1 },
    inner: { bg: [255,255,255], cardBg: [255,255,255], textColor: [61,50,38], mutedColor: [180,160,134], accentColor: [180,160,134], tableHeaderBg: [250,247,242], sectionBarColor: [180,160,134] },
  },
  'light-gray': {
    name: '轻奢灰调',
    label: '通用',
    cover: { bg: [245,245,247], titleColor: [29,29,31], accentColor: [0,122,255], accentWidth: 100, subtitleColor: [134,134,139], infoColor: [174,174,178], companyColor: [134,134,139], topLine: [0,122,255], cornerAlpha: 0.08 },
    inner: { bg: [255,255,255], cardBg: [255,255,255], textColor: [29,29,31], mutedColor: [134,134,139], accentColor: [0,122,255], tableHeaderBg: [245,245,247], sectionBarColor: [0,122,255] },
  },
};

// 房间场景预设
export const ROOM_SCENE_PRESETS = {
  '客厅': { emoji: '🎬', name: '家庭影院模式', desc: '一键开启：灯光渐暗 · 窗帘闭合 · 投影降下 · 音响启动' },
  '主卧': { emoji: '🌙', name: '舒睡模式', desc: '灯光缓缓熄灭 · 窗帘全关 · 空调调至26°C · 白噪音助眠' },
  '次卧': { emoji: '🌙', name: '舒睡模式', desc: '灯光缓缓熄灭 · 窗帘全关 · 舒适安睡' },
  '厨房': { emoji: '🔥', name: '安全防护', desc: '燃气泄漏自动关阀 · 烟雾报警 · 忘关火提醒 · 离家自动巡检' },
  '玄关': { emoji: '🏠', name: '回家模式', desc: '开门自动亮灯 · 窗帘打开 · 空调预热 · 背景音乐响起' },
  '卫生间': { emoji: '🛁', name: '舒适卫浴', desc: '智能防雾镜 · 自动排风 · 恒温采暖' },
  '书房': { emoji: '📚', name: '阅读模式', desc: '护眼灯光 · 安静环境 · 专注时光' },
  '阳台': { emoji: '🌿', name: '休闲模式', desc: '柔光氛围 · 自动浇灌 · 舒适休闲' },
};

// 分类导览预设
export const CATEGORY_HERO_PRESETS = {
  '照明': { emoji: '💡', title: '智能照明系统', desc: '人来灯亮 · 人走灯灭 · 毫秒级响应\n全屋调光调色，一键切换场景氛围' },
  '安防': { emoji: '🛡️', title: '全屋安防系统', desc: '7×24 小时守护 · AI 人脸识别\n开门即知谁回家，异常实时推送' },
  '舒适': { emoji: '☀️', title: '智能遮阳 & 环境', desc: '日出自动开帘 · 日落自动闭合\n恒温恒湿，四季如春' },
  '网络': { emoji: '🌐', title: '全屋网络覆盖', desc: 'Mesh 组网 · 全屋无缝漫游\n每个角落都有满格信号' },
};

/** 按房间分组 */
export const groupByRoom = (devices) => {
  const map = {};
  devices.forEach(d => {
    const room = d.room || '未分配';
    if (!map[room]) map[room] = [];
    map[room].push(d);
  });
  return map;
};

/** 按分类分组 */
export const groupByCategory = (devices) => {
  const map = {};
  devices.forEach(d => {
    const cat = d.category_name || '未分类';
    if (!map[cat]) map[cat] = [];
    map[cat].push(d);
  });
  return map;
};

/** 计算价格汇总 */
export const calcPricing = (devices) => {
  const hardwareSubtotal = devices.reduce((s, d) => s + (d.retail_price || 0) * (d.quantity || 0), 0);
  return { hardwareSubtotal, deviceCount: devices.length };
};

/** 绘制设备表格（自动分页） */
function drawDeviceTable(doc, items, startX, startY, tableW, maxH, theme, showModel, showRetailPrice) {
  const cols = [
    { header: '#', width: 10, render: (_, i) => String(i + 1) },
    { header: '名称', width: showModel ? 45 : 65, render: (d) => d.name || '' },
  ];
  if (showModel) cols.push({ header: '型号', width: 35, render: (d) => d.model || '-' });
  cols.push({ header: '数量', width: 12, render: (d) => String(d.quantity || 1) });
  if (showRetailPrice) cols.push({ header: '单价', width: 22, render: (d) => `¥${Number(d.retail_price || 0).toFixed(0)}` });
  cols.push({ header: '金额', width: 25, render: (d) => `¥${Number((d.retail_price || 0) * (d.quantity || 0)).toFixed(0)}` });

  const totalW = cols.reduce((s, c) => s + c.width, 0);
  const x0 = startX + (tableW - totalW) / 2;

  let y = startY;
  const rowH = 7;

  // Header
  doc.setFontSize(8);
  doc.setTextColor(...theme.inner.mutedColor);
  doc.setFillColor(...theme.inner.tableHeaderBg);
  doc.rect(x0, y - 4, totalW, rowH + 2, 'F');
  let hx = x0;
  cols.forEach(c => { doc.text(c.header, hx + 1, y); hx += c.width; });

  y += rowH + 4;
  doc.setTextColor(...theme.inner.textColor);
  doc.setFontSize(8);

  items.forEach((item, idx) => {
    if (y > startY + maxH - 20) {
      doc.addPage();
      y = 20;
      doc.setTextColor(...theme.inner.mutedColor);
      doc.setFillColor(...theme.inner.tableHeaderBg);
      doc.rect(x0, y - 4, totalW, rowH + 2, 'F');
      hx = x0;
      cols.forEach(c => { doc.text(c.header, hx + 1, y); hx += c.width; });
      y += rowH + 4;
      doc.setTextColor(...theme.inner.textColor);
    }
    hx = x0;
    cols.forEach(c => {
      doc.text(c.render(item, idx), hx + 1, y);
      hx += c.width;
    });
    y += rowH;
  });
}

/**
 * 生成 Canvas 方案书 PDF，返回 data URI
 */
export const generateCanvasPDF = (devices, settings, stageImage, designInfo) => {
  const {
    themeKey = 'luxury-gold',
    displayMode = 'room',
    includeCover = true,
    includeFloorPlan = true,
    includeFeeSummary = true,
    includeQuoteInfo = true,
    showCustomerInfo = true,
    showModel = true,
    showRetailPrice = true,
    showCompanyContact = true,
    showQRCode = true,
    showServicePromise = true,
    showThanks = true,
    hideCompanyName = false,
    sceneConfigs = {},
    heroConfigs = {},
    paperSize = 'a3-landscape',
  } = settings;
  const theme = THEMES[themeKey] || THEMES['luxury-gold'];

  const pdfConfig = getPdfConfig(paperSize);
  const doc = new jsPDF({ format: pdfConfig.format, orientation: pdfConfig.orientation });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  let isFirstPage = true;

  const addPage = () => {
    if (!isFirstPage) doc.addPage();
    isFirstPage = false;
  };

  // --- 封面（布局C）---
  if (includeCover) {
    addPage();
    const c = theme.cover;
    doc.setFillColor(...c.bg);
    doc.rect(0, 0, pageW, pageH, 'F');

    // 封面背景图（可选，覆盖在纯色背景之上）
    // 16:9 图片放到 A4 横版 (297x210mm, 7:5) 中：图片按页面宽铺满，高度 297/16*9≈167，居中
    if (designInfo.coverBgImage) {
      try {
        const imgW = 297; // 满宽
        const imgH = 167; // 16:9 高度
        const yOff = (210 - imgH) / 2; // 垂直居中（图片比页面矮）
        doc.addImage(designInfo.coverBgImage, 'JPEG', 0, yOff, imgW, imgH);
      } catch { /* 背景图加载失败，回退到纯色背景 */ }
    }

    // 顶部装饰线
    doc.setFillColor(...c.topLine);
    doc.rect(0, 0, pageW, 3, 'F');

    // 左上：Logo + 公司名
    let lx = 28, ly = 24;
    if (designInfo.coverLogo) {
      try { doc.addImage(designInfo.coverLogo, 'PNG', lx, ly, 48, 16); lx += 58; } catch {}
    }
    if (!hideCompanyName && designInfo.companyName) {
      doc.setFontSize(9);
      doc.setTextColor(...c.companyColor);
      doc.text(designInfo.companyName, lx, ly + 12);
    }

    // 居中主标题（模板级别文字）
    const mainTitle = designInfo.coverTitle || '智能家居方案';
    doc.setFontSize(34);
    doc.setTextColor(...c.titleColor);
    doc.text(mainTitle, pageW / 2, pageH / 2 - 10, { align: 'center' });

    // 分隔线
    const lineX = pageW / 2 - c.accentWidth / 2;
    doc.setDrawColor(...c.accentColor);
    doc.setLineWidth(2);
    doc.line(lineX, pageH / 2 + 6, lineX + c.accentWidth, pageH / 2 + 6);

    // 副标题（可选）
    if (designInfo.coverSubtitle) {
      doc.setFontSize(11);
      doc.setTextColor(...c.subtitleColor);
      doc.text(designInfo.coverSubtitle, pageW / 2, pageH / 2 + 22, { align: 'center' });
    }

    // 底栏：左-客户信息+方案名称 一行展示
    const bottomInfo = [];
    if (showCustomerInfo && designInfo.clientName) bottomInfo.push(designInfo.clientName);
    if (showCustomerInfo && designInfo.address) bottomInfo.push(designInfo.address);
    if (showCustomerInfo && designInfo.houseArea) bottomInfo.push(`${designInfo.houseArea}㎡`);
    if (designInfo.schemeName) bottomInfo.push(designInfo.schemeName);

    if (bottomInfo.length > 0) {
      doc.setFontSize(9);
      doc.setTextColor(...c.infoColor);
      doc.text(bottomInfo.join(' · '), 28, pageH - 24);
    }

    // 右下日期
    if (designInfo.showDate !== false) {
      doc.setFontSize(9);
      doc.setTextColor(...c.infoColor);
      doc.text(new Date().toLocaleDateString(), pageW - 28, pageH - 24, { align: 'right' });
    }

    // 右下角标
    doc.setDrawColor(...c.accentColor, c.cornerAlpha);
    doc.setLineWidth(1);
    doc.line(pageW - 60, pageH, pageW - 60, pageH - 60);
    doc.line(pageW - 60, pageH - 60, pageW, pageH - 60);
  }

  // --- 全屋效果图 ---
  if (includeFloorPlan && stageImage) {
    addPage();
    doc.setFillColor(...theme.inner.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setFontSize(16);
    doc.setTextColor(...theme.inner.textColor);
    doc.text('全屋布局', 20, 22);
    try {
      doc.addImage(stageImage, 'PNG', 20, 32, pageW - 40, pageH - 52);
    } catch { /* ignore */ }
  }

  // --- 设备展示 ---
  if (displayMode === 'room') {
    const grouped = groupByRoom(devices);
    Object.entries(grouped).forEach(([roomName, items]) => {
      addPage();
      const sc = sceneConfigs[roomName] || ROOM_SCENE_PRESETS[roomName] || { emoji: '📦', name: roomName, desc: '' };
      const heroH = pageH * 0.35;
      doc.setFillColor(...theme.inner.accentColor, 0.08);
      doc.roundedRect(15, 15, pageW - 30, heroH, 6, 6, 'F');
      // 场景图 hero 区域：16:9 图片放到 ~3.5:1 的窄条中
      // jsPDF 不支持源裁切，图片会被拉伸适配；最佳实践是预先裁切为 ~3.5:1
      if (sc.image) {
        try {
          doc.addImage(sc.image, 'JPEG', 20, 20, pageW - 40, heroH - 10);
        } catch {
          doc.setFontSize(40);
          doc.text(sc.emoji || '📦', pageW / 2, heroH / 2 + 5, { align: 'center' });
        }
      } else {
        doc.setFontSize(40);
        doc.text(sc.emoji || '📦', pageW / 2, heroH / 2 + 5, { align: 'center' });
      }
      if (sc.imageName) {
        doc.setFontSize(7);
        doc.setTextColor(...theme.inner.mutedColor);
        doc.text(sc.imageName, 15, 12);
      }
      const sectionTitleY = heroH + 12;
      doc.setFillColor(...theme.inner.sectionBarColor);
      doc.rect(20, sectionTitleY, 3, 14, 'F');
      doc.setFontSize(16);
      doc.setTextColor(...theme.inner.textColor);
      doc.text(sc.name || roomName, 28, sectionTitleY + 10);
      doc.setFontSize(10);
      doc.setTextColor(...theme.inner.mutedColor);
      doc.text(sc.desc || '', 25, heroH + 32);
      drawDeviceTable(doc, items, 25, heroH + 48, pageW - 50, pageH - heroH - 60, theme, showModel, showRetailPrice);
    });
  } else if (displayMode === 'category') {
    const grouped = groupByCategory(devices);
    Object.entries(grouped).forEach(([catName, items]) => {
      addPage();
      const hc = heroConfigs[catName] || CATEGORY_HERO_PRESETS[catName] || { emoji: '📦', title: catName, desc: '' };
      const heroH = pageH * 0.35;
      doc.setFillColor(...theme.inner.accentColor, 0.08);
      doc.roundedRect(15, 15, pageW - 30, heroH, 6, 6, 'F');
      // 导览图 hero 区域：16:9 图片放到 ~3.5:1 的窄条中
      // jsPDF 不支持源裁切，图片会被拉伸适配；最佳实践是预先裁切为 ~3.5:1
      if (hc.image) {
        try {
          doc.addImage(hc.image, 'JPEG', 20, 20, pageW - 40, heroH - 10);
        } catch {
          doc.setFontSize(40);
          doc.text(hc.emoji || '📦', pageW / 2, heroH / 2 + 5, { align: 'center' });
        }
      } else {
        doc.setFontSize(40);
        doc.text(hc.emoji || '📦', pageW / 2, heroH / 2 + 5, { align: 'center' });
      }
      if (hc.imageName) {
        doc.setFontSize(7);
        doc.setTextColor(...theme.inner.mutedColor);
        doc.text(hc.imageName, 15, 12);
      }
      const sectionTitleY = heroH + 12;
      doc.setFillColor(...theme.inner.sectionBarColor);
      doc.rect(20, sectionTitleY, 3, 14, 'F');
      doc.setFontSize(16);
      doc.setTextColor(...theme.inner.textColor);
      doc.text(hc.title || catName, 28, sectionTitleY + 10);
      doc.setFontSize(10);
      doc.setTextColor(...theme.inner.mutedColor);
      const descLines = (hc.desc || '').split('\n');
      descLines.forEach((line, i) => {
        doc.text(line, 25, heroH + 32 + i * 10);
      });
      drawDeviceTable(doc, items, 25, heroH + 48, pageW - 50, pageH - heroH - 60, theme, showModel, showRetailPrice);
    });
  } else {
    addPage();
    doc.setFillColor(...theme.inner.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
    const sectionTitleY = 18;
    doc.setFillColor(...theme.inner.sectionBarColor);
    doc.rect(20, sectionTitleY, 3, 14, 'F');
    doc.setFontSize(16);
    doc.setTextColor(...theme.inner.textColor);
    doc.text('设备明细清单', 28, sectionTitleY + 10);
    drawDeviceTable(doc, devices, 20, 34, pageW - 40, pageH - 50, theme, showModel, showRetailPrice);
  }

  // --- 费用汇总 ---
  if (includeFeeSummary) {
    addPage();
    doc.setFillColor(...theme.inner.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setFontSize(18);
    doc.setTextColor(...theme.inner.textColor);
    doc.text('费用汇总', 20, 25);
    const { hardwareSubtotal } = calcPricing(devices);
    doc.setFontSize(12);
    doc.text(`硬件小计：¥${hardwareSubtotal.toFixed(2)}`, 20, 48);
    doc.text(`设备总数：${devices.length} 件`, 20, 62);
    doc.setFontSize(16);
    doc.setTextColor(255, 77, 79);
    doc.text(`总计：¥${hardwareSubtotal.toFixed(2)}`, 20, 85);
  }

  // --- 报价信息 ---
  if (includeQuoteInfo) {
    addPage();
    doc.setFillColor(...theme.inner.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setFontSize(16);
    doc.setTextColor(...theme.inner.textColor);
    doc.text('报价信息', 20, 25);
    doc.setFontSize(11);
    doc.text(`报价单号：Q-${Date.now().toString(36).toUpperCase()}`, 20, 44);
    doc.text(`日期：${new Date().toLocaleDateString()}`, 20, 58);
    if (showCustomerInfo) {
      if (designInfo.clientName) doc.text(`客户：${designInfo.clientName}`, 20, 72);
      if (designInfo.address) doc.text(`地址：${designInfo.address}`, 20, 86);
      if (designInfo.companyName) doc.text(`公司：${designInfo.companyName}`, 20, 100);
    }
  }

  // --- 封底 ---
  if (settings.showThanks || settings.showCompanyContact || settings.showServicePromise) {
    addPage();
    const c = theme.cover;
    doc.setFillColor(...c.bg);
    doc.rect(0, 0, pageW, pageH, 'F');

    let y = pageH / 2 - 40;
    doc.setFontSize(18);
    doc.setTextColor(...c.titleColor);
    doc.text('感谢选择', pageW / 2, y, { align: 'center' });
    y += 30;

    if (settings.showCompanyContact && designInfo.companyName) {
      doc.setFontSize(10);
      doc.setTextColor(...c.subtitleColor);
      doc.text(designInfo.companyName, pageW / 2, y, { align: 'center' });
      y += 16;
    }
    if (settings.showQRCode && designInfo.qrCodeUrl) {
      try { doc.addImage(designInfo.qrCodeUrl, 'PNG', pageW / 2 - 30, y, 60, 60); y += 66; } catch {}
    }
    if (settings.showServicePromise) {
      doc.setFontSize(9);
      doc.setTextColor(...c.subtitleColor);
      doc.text(designInfo.servicePromise || '质保期限：2年 · 售后热线：400-xxx-xxxx · 24小时响应', pageW / 2, y, { align: 'center' });
      y += 14;
    }
    if (settings.showThanks) {
      doc.setFontSize(10);
      doc.setTextColor(...c.subtitleColor);
      doc.text(designInfo.thanksText || '感谢您选择我们的智能家居解决方案', pageW / 2, y + 4, { align: 'center' });
    }
  }

  return doc.output('datauristring');
};
