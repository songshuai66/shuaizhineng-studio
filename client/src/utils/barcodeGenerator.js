/**
 * 内部条码自动生成器
 * 格式: 品牌缩写(4位)-平台编码(4位)-序号(4位)
 * 例: XM00-MIJA-0001
 */

// 品牌名 → 拼音首字母缩写（不足4位0填充，超出截断）
const BRAND_INITIALS = {
  '小米': 'XM',
  'Aqara': 'AQAR',
  'Yeelight': 'YEEL',
  '领普': 'LP',
  '平头熊': 'PTX',
  '涂鸦智能': 'TYZN',
};

// 平台名 → 4位编码
const PLATFORM_CODES = {
  '米家': 'MIJA',
  'Apple HomeKit': 'HOME',
  '天猫精灵': 'TMJL',
  'Google Home': 'GHOM',
  'Amazon Alexa': 'ALEX',
};

/**
 * @param {string} brandName 品牌名
 * @returns {string} 4位品牌编码
 */
export function encodeBrand(brandName) {
  if (BRAND_INITIALS[brandName]) return BRAND_INITIALS[brandName];
  // 自动提取拼音首字母
  let initials = '';
  for (const char of brandName) {
    if (/[a-zA-Z]/.test(char)) {
      initials += char.toUpperCase();
    }
  }
  if (!initials) {
    // 纯中文且没有预设映射，取前4字符的拼音（简化：取ASCII码）
    initials = brandName.slice(0, 4).split('').map(c => {
      const code = c.charCodeAt(0);
      return String.fromCharCode(65 + (code % 26));
    }).join('');
  }
  if (initials.length > 4) initials = initials.slice(0, 4);
  else if (initials.length < 4) initials = initials.padEnd(4, '0');
  return initials;
}

/**
 * @param {string} platformName 平台名
 * @returns {string} 4位平台编码
 */
export function encodePlatform(platformName) {
  if (PLATFORM_CODES[platformName]) return PLATFORM_CODES[platformName];
  // 自动编码
  let code = '';
  for (const char of platformName) {
    if (/[a-zA-Z]/.test(char)) code += char.toUpperCase();
  }
  if (!code && platformName) {
    code = platformName.slice(0, 4).split('').map(c => {
      const n = c.charCodeAt(0);
      return String.fromCharCode(65 + (n % 26));
    }).join('');
  }
  if (code.length > 4) code = code.slice(0, 4);
  else if (code.length < 4) code = code.padEnd(4, '0');
  return code;
}

/**
 * 生成内部条码
 * @param {{ brandName: string, platformNames: string[], seq: number }} params
 * @returns {string} 例: 'XM00-MIJA-0001'
 */
export function generateInternalBarcode({ brandName, platformNames, seq }) {
  const brandCode = encodeBrand(brandName || '');
  const platName = Array.isArray(platformNames) && platformNames.length > 0
    ? platformNames[0]
    : '';
  const platCode = encodePlatform(platName);
  const seqStr = String(seq).padStart(4, '0');
  return `${brandCode}-${platCode}-${seqStr}`;
}

/**
 * 从条码中提取序号
 */
export function parseSeqFromBarcode(barcode) {
  const match = String(barcode).match(/(\d{4})$/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * 获取当前最大序号 + 1
 * 用于qianduan根据已有产品列表推算下一个序号
 * @param {Array} products 已有产品列表
 * @param {string} brandName 当前品牌
 * @param {string} platformName 当前平台
 * @returns {number}
 */
export function getNextSeq(products, brandName, platformName) {
  const brandCode = encodeBrand(brandName);
  const platCode = encodePlatform(platformName);
  const prefix = `${brandCode}-${platCode}-`;
  let maxSeq = 0;
  for (const p of products || []) {
    const bc = p.internal_barcode || '';
    if (bc.startsWith(prefix)) {
      const seq = parseSeqFromBarcode(bc);
      if (seq && seq > maxSeq) maxSeq = seq;
    }
  }
  return maxSeq + 1;
}
