import { ROOM_ICONS, getRoomIcon, CAT_EMOJI, isFunctionalAttr, parseAttrs, groupItems } from './constants';

const THEME_CSS = {
  'luxury-gold': {
    bg: 'linear-gradient(135deg, #0a1628 0%, #162a40 100%)',
    titleColor: '#f0e6c8', accentColor: '#c9a84c',
    subtitleColor: 'rgba(240,230,200,0.4)', infoColor: 'rgba(255,255,255,0.25)',
    companyColor: 'rgba(255,255,255,0.35)', cornerAlpha: '0.08',
  },
  'clean-white': {
    bg: '#ffffff', titleColor: '#1d1d1f', accentColor: '#c9a84c',
    subtitleColor: '#aeaeb2', infoColor: '#aeaeb2', companyColor: '#86868b', cornerAlpha: '0.1',
  },
  'warm-beige': {
    bg: 'linear-gradient(135deg, #faf7f2 0%, #f5f0e8 100%)',
    titleColor: '#3d3226', accentColor: '#b4a086',
    subtitleColor: '#8a7a62', infoColor: '#8a7a62', companyColor: '#8a7a62', cornerAlpha: '0.1',
  },
  'light-gray': {
    bg: 'linear-gradient(135deg, #f5f5f7 0%, #e8e8ed 100%)',
    titleColor: '#1d1d1f', accentColor: '#007AFF',
    subtitleColor: '#aeaeb2', infoColor: '#aeaeb2', companyColor: '#86868b', cornerAlpha: '0.08',
  },
};

const esc = (s) => {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};
const getCatEmoji = (name) => CAT_EMOJI[name] || '📦';

export const generatePreviewHTML = (productItems, fees, settings, pricing, customerInfo, introImages = {}) => {
  const {
    groupBy, includeCover, includeIntroPages,
    themeKey = 'luxury-gold', paperSize = 'a3',
    coverTitle, coverSubtitle, coverLogo, companyName, hideCompanyName,
    showThanks, showCompanyContact, showQRCode, showServicePromise,
    thanksText, servicePromise, qrCodeUrl,
    coverBgImage, schemeName, hideCustomerInfo, hideModel, installFeeMode,
  } = settings;
  const isA3 = paperSize === 'a3';
  const { hardwareSubtotal, discountedHardware, giftItems, feeTotal, finalTotal } = pricing;

  const groupKey = groupBy === 'category' ? 'category_name' : 'room';
  const grouped = groupItems(productItems, groupKey);
  const groupEntries = Object.entries(grouped);

  // ---- Cover ----
  const renderCover = () => {
    if (!includeCover) return '';
    const t = THEME_CSS[themeKey] || THEME_CSS['luxury-gold'];
    const c = customerInfo || {};
    const bottomInfo = [];
    if (!hideCustomerInfo) {
      if (c.name) bottomInfo.push(esc(c.name));
      if (c.community) bottomInfo.push(esc(c.community));
      if (c.house_area) bottomInfo.push(`${esc(String(c.house_area))}㎡`);
    }
    if (schemeName) bottomInfo.push(esc(schemeName));
    return `
  <div class="page cover-page" style="background:${t.bg};position:relative">
    ${coverBgImage ? `<div class="cover-bg-image"><img src="${esc(coverBgImage)}" alt="" /></div>` : ''}
    <div class="cover-top-line" style="background:${t.accentColor}"></div>
    <div class="cover-header">
      ${coverLogo ? `<img class="cover-logo" src="${esc(coverLogo)}" alt="Logo" />` : ''}
      ${!hideCompanyName && companyName ? `<span class="cover-company" style="color:${t.companyColor}">${esc(companyName)}</span>` : ''}
    </div>
    <div class="cover-center">
      <h1 class="cover-title" style="color:${t.titleColor}">${esc(coverTitle || '智能家居方案')}</h1>
      <div class="cover-divider" style="background:${t.accentColor}"></div>
      ${coverSubtitle ? `<p class="cover-subtitle" style="color:${t.subtitleColor}">${esc(coverSubtitle)}</p>` : ''}
    </div>
    <div class="cover-footer" style="color:${t.infoColor}">
      <span>${bottomInfo.join(' · ')}</span>
      <span>${new Date().toLocaleDateString()}</span>
    </div>
    <div class="cover-corner" style="border-color:${t.accentColor};opacity:${t.cornerAlpha}"></div>
  </div>`;
  };

  // ---- Intro ----
  const renderIntro = () => {
    if (!includeIntroPages) return '';
    return groupEntries.map(([groupName, items]) => {
      const productList = items.filter(i => !i.is_gift);
      if (productList.length === 0) return '';
      const cards = productList.map((item) => `
        <div class="intro-card">
          <div class="intro-card-img">${esc(item.name || '').slice(0, 4)}</div>
          <div class="intro-card-name">${esc(item.name || '')}</div>
          <div class="intro-card-info">${esc(item.brand_name || '')} · ${esc(item.model || '')}</div>
        </div>
      `).join('');
      const assignedImg = Array.isArray(introImages) ? introImages.find(img => img.assignedTo === groupName) : null;
      const heroImg = assignedImg ? assignedImg.url : (introImages[groupName] || '');
      const heroSection = heroImg
        ? `<div class="intro-hero"><img src="${esc(heroImg)}" alt="${esc(groupName)}" />${assignedImg?.name ? `<div class="intro-hero-caption">${esc(assignedImg.name)}</div>` : ''}</div>`
        : '';
      return `
      <div class="page intro-page">
        ${heroSection}
        <h2 class="section-title">${esc(groupName)} — 共 ${productList.length} 件</h2>
        <div class="intro-grid">${cards}</div>
      </div>`;
    }).join('');
  };

  // ---- Footer ----
  const renderFooter = () => {
    if (!showThanks && !showCompanyContact && !showServicePromise) return '';
    const t = THEME_CSS[themeKey] || THEME_CSS['luxury-gold'];
    return `
  <div class="page footer-page" style="background:${t.bg};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
    <h2 style="color:${t.titleColor};font-size:${isA3 ? '22px' : '18px'};margin-bottom:${isA3 ? '32px' : '24px'}">感谢选择</h2>
    ${showCompanyContact && companyName ? `<p style="color:${t.subtitleColor};font-size:${isA3 ? '13px' : '11px'}">${esc(companyName)}</p>` : ''}
    ${showQRCode && qrCodeUrl ? `<img src="${esc(qrCodeUrl)}" style="width:${isA3 ? '100px' : '80px'};height:${isA3 ? '100px' : '80px'};margin:${isA3 ? '20px' : '16px'} 0" alt="QR" />` : ''}
    ${showServicePromise ? `<p style="color:${t.subtitleColor};font-size:${isA3 ? '11px' : '9px'};max-width:${isA3 ? '500px' : '400px'}">${esc(servicePromise || '质保期限：2年 · 售后热线：400-xxx-xxxx · 24小时响应')}</p>` : ''}
    ${showThanks ? `<p style="color:${t.subtitleColor};font-size:${isA3 ? '12px' : '10px'};margin-top:${isA3 ? '16px' : '12px'}">${esc(thanksText || '感谢您选择我们的智能家居解决方案')}</p>` : ''}
  </div>`;
  };

  // ---- Product row cell helper ----
  const renderProductName = (item) => {
    const img = item.image_path ? `<img src="${esc(item.image_path)}" class="prod-thumb" alt="" />` : '';
    const attrs = parseAttrs(item);

    if (hideModel) {
      const catName = item.category_name || '';
      const functionalAttrs = Object.entries(attrs).filter(([k]) => isFunctionalAttr(k));
      const tags = functionalAttrs.map(([k, val]) => `<span class="variant-tag">${esc(val)}</span>`).join('');
      return `
        <div class="name-cell">
          ${img}
          <div class="name-text">
            <span class="prod-name">${esc(catName)}</span>
            ${tags ? `<div class="variant-tags">${tags}</div>` : ''}
            ${item.is_gift ? '<span class="gift-tag">赠送</span>' : ''}
          </div>
        </div>`;
    }

    const tags = Object.entries(attrs).map(([k, val]) => `<span class="variant-tag">${esc(val)}</span>`).join('');
    return `
      <div class="name-cell">
        ${img}
        <div class="name-text">
          <span class="prod-name">${esc(item.name || '')}</span>
          ${tags ? `<div class="variant-tags">${tags}</div>` : ''}
          ${item.is_gift ? '<span class="gift-tag">赠送</span>' : ''}
        </div>
      </div>`;
  };

  // ---- Table for one room ----
  const renderRoomTable = (items, roomName) => {
    // Sort by category
    const sorted = [...items].sort((a, b) => (a.category_name || '').localeCompare(b.category_name || ''));
    const roomTotal = sorted.filter(i => !i.is_gift)
      .reduce((s, i) => s + ((i.unit_price || 0) + (installFeeMode === 'embedded' ? (i.install_price || 0) : 0)) * (i.quantity || 0), 0);
    const roomQty = sorted.reduce((s, i) => s + (i.quantity || 0), 0);

    // Compute category rowSpans
    const catCounts = {};
    sorted.forEach(item => {
      const cat = item.category_name || '未分类';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
    });
    const catFirst = {};
    const catRowSpans = {};
    sorted.forEach(item => {
      const cat = item.category_name || '未分类';
      if (!catFirst[cat]) {
        catFirst[cat] = true;
        catRowSpans[item.key || item.id] = catCounts[cat];
      }
    });

    const rows = sorted.map((item, idx) => {
      const isFirstInCat = catRowSpans[item.key || item.id] != null;
      const catRowSpan = catRowSpans[item.key || item.id] || 0;
      const catEmoji = getCatEmoji(item.category_name);

      // Price & total
      const embedded = installFeeMode === 'embedded' ? (item.install_price || 0) : 0;
      const unitPrice = (item.unit_price || 0) + embedded;
      const salePrice = (item.sale_price || 0) + embedded;
      const isDiscounted = unitPrice < salePrice && salePrice > 0;
      const total = unitPrice * (item.quantity || 0);

      if (item.is_gift) {
        // Gift row — simplified
        return `<tr>
          ${isFirstInCat ? `<td class="col-cat cat-cell" rowspan="${catRowSpan}"><span class="cat-emoji">${catEmoji}</span><span class="cat-name">${esc(item.category_name || '未分类')}</span></td>` : ''}
          <td class="col-name">${renderProductName(item)}</td>
          <td class="col-brand">${esc(item.brand_name || '-')}</td>
          <td class="col-retail">-</td>
          <td class="col-price">赠送</td>
          <td class="col-qty">${item.quantity || 1}</td>
          <td class="col-total gift-total">赠送</td>
          <td class="col-desc">${esc(item.description || '-')}</td>
        </tr>`;
      }

      return `<tr>
        ${isFirstInCat ? `<td class="col-cat cat-cell" rowspan="${catRowSpan}"><span class="cat-emoji">${catEmoji}</span><span class="cat-name">${esc(item.category_name || '未分类')}</span></td>` : ''}
        <td class="col-name">${renderProductName(item)}</td>
        <td class="col-brand">${esc(item.brand_name || '-')}</td>
        <td class="col-retail"><span class="line-through">¥${salePrice.toFixed(2)}</span></td>
        <td class="col-price">¥${unitPrice.toFixed(2)}</td>
        <td class="col-qty">${item.quantity || 1}</td>
        <td class="col-total">¥${total.toFixed(2)}</td>
        <td class="col-desc">${esc(item.description || '-')}</td>
      </tr>`;
    }).join('');

    return `
    <div class="room-group">
      <div class="room-header-row">
        <span class="room-icon">${getRoomIcon(roomName)}</span>
        <span class="room-name">${esc(roomName)}</span>
        <span class="room-meta">共 ${roomQty} 件</span>
        <span class="room-meta">合计：</span>
        <span class="room-total">¥${roomTotal.toFixed(2)}</span>
      </div>
      <table class="quote-table">
        <thead><tr>
          <th class="col-cat">类别</th>
          <th class="col-name">产品名称</th>
          <th class="col-brand">品牌</th>
          <th class="col-retail">官方零售价</th>
          <th class="col-price">售价</th>
          <th class="col-qty">数量</th>
          <th class="col-total">总价</th>
          <th class="col-desc">简介</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
  };

  // ---- All room tables ----
  const renderEquipmentList = () =>
    groupEntries.map(([groupName, items]) => renderRoomTable(items, groupName)).join('');

  // ---- Fee rows (embedded after products) ----
  const renderFeeRows = () => {
    if (fees.length === 0) return '';
    let rows = `<tr class="fee-label-row"><td colspan="8" class="fee-label-cell">其他费用</td></tr>`;
    fees.forEach(f => {
      const amt = f.fee_type === 'percent'
        ? (hardwareSubtotal * (f.fee_value || 0) / 100).toFixed(2)
        : (f.fee_value || 0).toFixed(2);
      const label = f.fee_type === 'percent' ? `${f.fee_value}%` : '固定';
      rows += `<tr class="fee-row">
        <td class="col-cat"></td>
        <td class="col-name fee-name">${esc(f.fee_name)} <span class="fee-type-label">(${label})</span></td>
        <td class="col-brand"></td>
        <td class="col-retail"></td>
        <td class="col-price fee-amount">¥${amt}</td>
        <td class="col-qty"></td>
        <td class="col-total"></td>
        <td class="col-desc"></td>
      </tr>`;
    });
    return rows;
  };

  // ---- Fee summary ----
  const renderFeeSummary = () => {
    let rows = '';
    rows += `<tr><td>硬件小计</td><td>¥${hardwareSubtotal.toFixed(2)}</td></tr>`;
    fees.forEach(f => {
      const amt = f.fee_type === 'percent'
        ? (hardwareSubtotal * (f.fee_value || 0) / 100).toFixed(2)
        : (f.fee_value || 0).toFixed(2);
      const label = f.fee_type === 'percent' ? `${f.fee_value}%` : '固定';
      rows += `<tr><td>${esc(f.fee_name)} (${label})</td><td>¥${amt}</td></tr>`;
    });
    if (pricing.discountPercent !== 100) {
      rows += `<tr><td>折扣 ${pricing.discountPercent}%</td><td>-¥${(hardwareSubtotal - discountedHardware).toFixed(2)}</td></tr>`;
    }
    if (giftItems.length > 0) {
      rows += `<tr><td>赠送产品</td><td>${giftItems.length} 件（不计入总价）</td></tr>`;
    }
    return `
    <div class="fee-summary">
      <h2 class="section-title">费用汇总</h2>
      <table class="fee-table">
        <tbody>${rows}</tbody>
        <tfoot>
          <tr><td>总计</td><td class="total-price">¥${finalTotal.toFixed(2)}</td></tr>
        </tfoot>
      </table>
    </div>`;
  };

  const renderQuoteInfo = () => {
    const c = customerInfo || {};
    return `
    <div class="quote-info">
      <h2 class="section-title">报价信息</h2>
      <p>报价单号：Q-${Date.now().toString(36).toUpperCase()}</p>
      <p>日期：${new Date().toLocaleDateString()}</p>
      ${!hideCustomerInfo ? `
        ${c.name ? `<p>客户：${esc(c.name)}</p>` : ''}
        ${c.phone ? `<p>电话：${esc(c.phone)}</p>` : ''}
        ${c.community ? `<p>地址：${esc(c.community)}</p>` : ''}
      ` : ''}
    </div>`;
  };

  const feeSection = fees.length > 0 ? `<div class="fee-section">${renderFeeRows()}</div>` : '';

  const S = isA3 ? {
    pagePad: '52px 48px',
    covLineH: '4px', covHeadPad: '32px 36px 0', covHeadGap: '14px',
    covLogoH: '40px', covLogoMaxW: '160px', covCompSz: '12px', covCompSp: '2px',
    covCtrPad: '0 60px', covTtlSz: '44px', covTtlSp: '8px',
    covDivW: '140px', covDivM: '18px auto',
    covSubSz: '14px', covSubSp: '4px',
    covFootPad: '0 36px 28px', covFootSz: '11px', covCorner: '80px',
    introGap: '16px', introPad: '16px', introCardW: 'calc(25% - 12px)',
    introImgH: '64px', introImgSz: '16px', introNameSz: '14px', introInfoSz: '12px',
    secTtlSz: '22px', secTtlMb: '24px', secTtlPb: '10px',
    roomGap: '24px', roomPad: '8px 14px', roomSz: '14px', roomIconSz: '16px',
    roomMetaMl: '12px', roomTotalSz: '15px',
    tblSz: '13px', thPad: '9px 8px', thSz: '13px', tdPad: '7px 8px',
    catW: '100px', nameW: '260px', brandW: '100px', retailW: '110px',
    priceW: '110px', qtyW: '60px', totalW: '110px',
    catEmojiSz: '20px', catNameSz: '12px', catNameMt: '3px',
    thumbSz: '34px', thumbR: '4px', nameGap: '8px', prodNameSz: '13px',
    tagSz: '10px', tagPad: '0 6px', tagR: '3px', tagLh: '18px', tagMt: '2px', tagGap: '3px',
    feeSecMt: '6px', feeLabSz: '14px', feeLabPad: '9px 14px !important',
    feeNameSz: '13px', feeTypeSz: '11px',
    footPad: '80px 60px',
    feeSumMt: '40px', feeTblSz: '15px', feeTdPad: '10px 16px',
    feeTfootSz: '18px', quoteInfoMt: '40px', quoteInfoPSz: '15px', quoteInfoPM: '6px 0',
    pageShadow: '0 2px 12px rgba(0,0,0,0.12)', pageMb: '24px',
  } : {
    pagePad: '32px 24px',
    covLineH: '3px', covHeadPad: '24px 28px 0', covHeadGap: '12px',
    covLogoH: '32px', covLogoMaxW: '120px', covCompSz: '10px', covCompSp: '1px',
    covCtrPad: '0 40px', covTtlSz: '34px', covTtlSp: '6px',
    covDivW: '100px', covDivM: '14px auto',
    covSubSz: '11px', covSubSp: '3px',
    covFootPad: '0 28px 20px', covFootSz: '9px', covCorner: '60px',
    introGap: '12px', introPad: '12px', introCardW: 'calc(25% - 9px)',
    introImgH: '48px', introImgSz: '13px', introNameSz: '12px', introInfoSz: '11px',
    secTtlSz: '18px', secTtlMb: '20px', secTtlPb: '8px',
    roomGap: '20px', roomPad: '6px 10px', roomSz: '12px', roomIconSz: '14px',
    roomMetaMl: '10px', roomTotalSz: '13px',
    tblSz: '12px', thPad: '7px 6px', thSz: '12px', tdPad: '5px 6px',
    catW: '80px', nameW: '200px', brandW: '70px', retailW: '85px',
    priceW: '85px', qtyW: '50px', totalW: '85px',
    catEmojiSz: '16px', catNameSz: '11px', catNameMt: '2px',
    thumbSz: '28px', thumbR: '3px', nameGap: '6px', prodNameSz: '12px',
    tagSz: '9px', tagPad: '0 4px', tagR: '2px', tagLh: '16px', tagMt: '1px', tagGap: '2px',
    feeSecMt: '4px', feeLabSz: '13px', feeLabPad: '7px 10px !important',
    feeNameSz: '12px', feeTypeSz: '10px',
    footPad: '60px 40px',
    feeSumMt: '32px', feeTblSz: '14px', feeTdPad: '8px 12px',
    feeTfootSz: '16px', quoteInfoMt: '32px', quoteInfoPSz: '14px', quoteInfoPM: '4px 0',
    pageShadow: '0 1px 8px rgba(0,0,0,0.1)', pageMb: '20px',
  };

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", "STHeiti", sans-serif; color: #1c1c1e; font-size: 14px; line-height: 1.6; }
    .page { padding: ${S.pagePad}; page-break-after: always; background: #fff; }
    .page:last-child { page-break-after: auto; }
    h1, h2, h3 { color: #1c1c1e; }

    /* ---- Cover ---- */
    .cover-page { position: relative; display: flex; flex-direction: column; height: 100vh; }
    .cover-bg-image { position: absolute; inset: 0; overflow: hidden; }
    .cover-bg-image img { width: 100%; height: 100%; object-fit: cover; object-position: center; }
    .cover-top-line { position: relative; z-index: 1; top: 0; left: 0; width: 100%; height: ${S.covLineH}; }
    .cover-header { position: relative; z-index: 1; display: flex; align-items: center; gap: ${S.covHeadGap}; padding: ${S.covHeadPad}; }
    .cover-logo { height: ${S.covLogoH}; max-width: ${S.covLogoMaxW}; object-fit: contain; }
    .cover-company { font-size: ${S.covCompSz}; letter-spacing: ${S.covCompSp}; }
    .cover-center { position: relative; z-index: 1; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: ${S.covCtrPad}; }
    .cover-title { font-size: ${S.covTtlSz}; font-weight: 700; letter-spacing: ${S.covTtlSp}; margin: 0; }
    .cover-divider { width: ${S.covDivW}; height: 2px; margin: ${S.covDivM}; border-radius: 1px; }
    .cover-subtitle { font-size: ${S.covSubSz}; letter-spacing: ${S.covSubSp}; margin: 0; }
    .cover-footer { position: relative; z-index: 1; display: flex; justify-content: space-between; padding: ${S.covFootPad}; font-size: ${S.covFootSz}; }
    .cover-corner { position: absolute; z-index: 1; bottom: 0; right: 0; width: ${S.covCorner}; height: ${S.covCorner}; border-left: 1px solid; border-top: 1px solid; }

    /* ---- Intro ---- */
    .intro-page { background: #fafafa; }
    .intro-hero { position: relative; width: 100%; height: 35vh; overflow: hidden; margin-bottom: ${S.introGap}; }
    .intro-hero img { width: 100%; height: 100%; object-fit: cover; object-position: center; }
    .intro-hero-caption { position: absolute; bottom: 0; left: 0; right: 0; padding: 6px 16px; background: rgba(0,0,0,0.5); color: #fff; font-size: ${S.introInfoSz}; }
    .section-title { font-size: ${S.secTtlSz}; font-weight: 600; margin-bottom: ${S.secTtlMb}; padding-bottom: ${S.secTtlPb}; border-bottom: 2px solid #e8e8e8; }
    .intro-grid { display: flex; flex-wrap: wrap; gap: ${S.introGap}; }
    .intro-card { background: #fff; border: 1px solid #e8e8e8; border-radius: 8px; padding: ${S.introPad}; width: ${S.introCardW}; text-align: center; }
    .intro-card-img { background: #f0f0f5; border-radius: 6px; height: ${S.introImgH}; display: flex; align-items: center; justify-content: center; font-size: ${S.introImgSz}; color: #666; margin-bottom: ${S.introGap}; }
    .intro-card-name { font-size: ${S.introNameSz}; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .intro-card-info { font-size: ${S.introInfoSz}; color: #999; margin-top: 4px; }

    /* ---- Quote Table ---- */
    .room-group { margin-bottom: ${S.roomGap}; }
    .room-header-row {
      display: flex; align-items: center; gap: ${S.nameGap};
      padding: ${S.roomPad}; background: #f5f5f7; color: #333; font-size: ${S.roomSz};
      border-radius: 4px 4px 0 0; border-bottom: 2px solid #d9d9d9;
    }
    .room-header-row .room-icon { font-size: ${S.roomIconSz}; }
    .room-header-row .room-name { font-weight: 600; }
    .room-header-row .room-meta { color: #999; margin-left: ${S.roomMetaMl}; }
    .room-header-row .room-total { color: #ff4d4f; font-weight: 600; margin-left: auto; font-size: ${S.roomTotalSz}; }

    .quote-table { width: 100%; border-collapse: collapse; font-size: ${S.tblSz}; table-layout: fixed; }
    .quote-table th {
      background: #f5f5f7; color: #333; font-weight: 600;
      padding: ${S.thPad}; text-align: center; font-size: ${S.thSz};
      border-bottom: 2px solid #d9d9d9;
    }
    .quote-table td { border: 1px solid #e8e8e8; padding: ${S.tdPad}; vertical-align: middle; word-break: break-all; }

    .col-cat { width: ${S.catW}; text-align: center; }
    .col-name { width: ${S.nameW}; text-align: left; }
    .col-brand { width: ${S.brandW}; text-align: center; font-size: ${S.catNameSz}; }
    .col-retail { width: ${S.retailW}; text-align: center; font-size: ${S.catNameSz}; }
    .col-price { width: ${S.priceW}; text-align: center; font-size: ${S.prodNameSz}; font-weight: 500; }
    .col-qty { width: ${S.qtyW}; text-align: center; }
    .col-total { width: ${S.totalW}; text-align: center; font-weight: 600; color: #ff4d4f; font-size: ${S.prodNameSz}; }
    .col-desc { width: auto; font-size: ${S.catNameSz}; color: #666; text-align: left; }

    .cat-cell { background: #fafafa; }
    .cat-emoji { font-size: ${S.catEmojiSz}; display: block; }
    .cat-name { font-size: ${S.catNameSz}; color: #666; display: block; margin-top: ${S.catNameMt}; }

    .name-cell { display: flex; align-items: center; gap: ${S.nameGap}; }
    .prod-thumb { width: ${S.thumbSz}; height: ${S.thumbSz}; border-radius: ${S.thumbR}; object-fit: cover; flex-shrink: 0; background: #f0f0f5; }
    .name-text { min-width: 0; }
    .prod-name { font-size: ${S.prodNameSz}; font-weight: 500; }
    .variant-tags { display: flex; gap: ${S.tagGap}; flex-wrap: wrap; margin-top: ${S.tagMt}; }
    .variant-tag { background: #f0f5ff; color: #2f54eb; font-size: ${S.tagSz}; padding: ${S.tagPad}; border-radius: ${S.tagR}; line-height: ${S.tagLh}; display: inline-block; }
    .gift-tag { background: #fff1f0; color: #ff4d4f; font-size: ${S.tagSz}; padding: ${S.tagPad}; border-radius: ${S.tagR}; line-height: ${S.tagLh}; display: inline-block; margin-left: 6px; }
    .line-through { text-decoration: line-through; color: #bfbfbf; font-weight: 400; }
    .gift-total { color: #ff4d4f; }

    /* Fee rows in table */
    .fee-section { margin-top: ${S.feeSecMt}; }
    .fee-label-row td { background: #fff7e6; }
    .fee-label-cell { font-weight: 600; color: #d48806; font-size: ${S.feeLabSz}; text-align: left; padding: ${S.feeLabPad}; }
    .fee-row td { background: #fffbe6; }
    .fee-name { color: #fa8c16; font-weight: 500; font-size: ${S.feeNameSz}; }
    .fee-type-label { font-size: ${S.feeTypeSz}; color: #999; }
    .fee-amount { color: #fa8c16; font-weight: 600; }

    /* ---- Footer ---- */
    .footer-page { padding: ${S.footPad}; }

    /* ---- Fee summary ---- */
    .fee-summary { margin-top: ${S.feeSumMt}; }
    .fee-table { width: 100%; border-collapse: collapse; font-size: ${S.feeTblSz}; }
    .fee-table td { padding: ${S.feeTdPad}; border-bottom: 1px solid #e8e8e8; }
    .fee-table td:last-child { text-align: right; }
    .fee-table tfoot td { font-weight: 700; font-size: ${S.feeTfootSz}; border-bottom: none; border-top: 2px solid #333; color: #ff4d4f; }
    .total-price { color: #ff4d4f; }
    .quote-info { margin-top: ${S.quoteInfoMt}; }
    .quote-info p { margin: ${S.quoteInfoPM}; font-size: ${S.quoteInfoPSz}; }

    @media screen {
      .page {
        box-shadow: ${S.pageShadow};
        margin-bottom: ${S.pageMb};
        border-radius: 2px;
      }
      .page:last-child { margin-bottom: 0; }
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .page { box-shadow: none; margin-bottom: 0; border-radius: 0; }
    }
  </style></head><body>
    ${renderCover()}
    ${renderIntro()}
    <div class="page">${renderEquipmentList()}${feeSection}</div>
    <div class="page">${renderFeeSummary()}${renderQuoteInfo()}</div>
    ${renderFooter()}
  </body></html>`;
};
