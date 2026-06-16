/**
 * 产品种子数据脚本
 * 生成 56 件真实智能家居产品，覆盖米家生态（小米/领普/平头熊）
 * 包含父体+规格变体结构、平台关联、SVG占位图
 *
 * 运行: node server/src/db/seed-products.js
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, '..', '..', process.env.DB_PATH)
  : path.join(__dirname, '..', '..', 'data', 'smarthome.db');
const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads', 'products');

// ─── SVG 生成工具 ────────────────────────────────────────────
function svgSwitch(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="10" y="10" width="180" height="180" rx="16" fill="${color}" stroke="#ccc" stroke-width="2"/>
  <circle cx="100" cy="75" r="22" fill="#fff" stroke="#ddd" stroke-width="1.5"/>
  <circle cx="55" cy="130" r="14" fill="#fff" stroke="#ddd" stroke-width="1.5"/>
  <circle cx="100" cy="130" r="14" fill="#fff" stroke="#ddd" stroke-width="1.5"/>
  <circle cx="145" cy="130" r="14" fill="#fff" stroke="#ddd" stroke-width="1.5"/>
  <rect x="90" y="40" width="20" height="4" rx="2" fill="#e0e0e0"/>
</svg>`;
}

function svgSensor(type) {
  const colors = { pir: '#f5f5f5', door: '#f0f4ff', temp: '#fff', smoke: '#fff', water: '#e8f4fd', gas: '#fff8f0' };
  const icons = {
    pir: '<circle cx="100" cy="85" r="30" fill="none" stroke="#1677ff" stroke-width="3"/><circle cx="100" cy="85" r="12" fill="#1677ff"/><path d="M40 140 Q100 30 160 140" fill="none" stroke="#1677ff" stroke-width="3"/>',
    door: '<rect x="55" y="40" width="90" height="120" rx="4" fill="#fff" stroke="#999" stroke-width="2"/><rect x="65" y="50" width="30" height="30" rx="4" fill="#1677ff" opacity="0.3"/><line x1="80" y1="160" x2="80" y2="190" stroke="#999" stroke-width="2"/>',
    temp: '<rect x="70" y="30" width="60" height="100" rx="8" fill="#fff" stroke="#ccc" stroke-width="2"/><text x="100" y="95" text-anchor="middle" font-size="36" fill="#fa8c16">23°</text>',
    smoke: '<circle cx="100" cy="70" r="45" fill="#fff" stroke="#ff4d4f" stroke-width="2.5"/><path d="M70 120 Q100 60 130 120" fill="none" stroke="#ff4d4f" stroke-width="3"/><line x1="100" y1="120" x2="100" y2="140" stroke="#ff4d4f" stroke-width="2"/>',
    water: '<circle cx="100" cy="80" r="40" fill="#e8f4fd" stroke="#1890ff" stroke-width="2"/><path d="M70 85 Q85 55 100 55 Q115 55 130 85" fill="none" stroke="#1890ff" stroke-width="3"/>',
    gas: '<circle cx="100" cy="70" r="45" fill="#fff8f0" stroke="#fa8c16" stroke-width="2.5"/><text x="100" y="80" text-anchor="middle" font-size="28" fill="#fa8c16">CH₄</text>',
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="30" y="15" width="140" height="170" rx="70" fill="${colors[type] || '#fafafa'}" stroke="#ddd" stroke-width="1.5"/>
  ${icons[type] || '<circle cx="100" cy="90" r="30" fill="#999"/>'}
  <rect x="70" y="160" width="60" height="8" rx="4" fill="#e8e8e8"/>
</svg>`;
}

function svgGateway() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="20" y="50" width="160" height="100" rx="12" fill="#1a1a2e" stroke="#333" stroke-width="2"/>
  <rect x="35" y="62" width="130" height="8" rx="2" fill="#1677ff" opacity="0.6"/>
  <circle cx="65" cy="95" r="6" fill="#52c41a"/>
  <circle cx="100" cy="95" r="6" fill="#1677ff"/>
  <circle cx="135" cy="95" r="6" fill="#52c41a"/>
  <line x1="100" y1="50" x2="100" y2="25" stroke="#555" stroke-width="3" stroke-linecap="round"/>
  <circle cx="100" cy="22" r="5" fill="#1677ff"/>
</svg>`;
}

function svgSpeaker() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="40" y="20" width="120" height="160" rx="20" fill="#333" stroke="#555" stroke-width="2"/>
  <circle cx="100" cy="75" r="35" fill="#444" stroke="#666" stroke-width="1.5"/>
  <circle cx="100" cy="75" r="15" fill="#666"/>
  <circle cx="100" cy="75" r="5" fill="#333"/>
  <rect x="85" y="120" width="30" height="4" rx="2" fill="#555"/>
  <rect x="80" y="132" width="40" height="4" rx="2" fill="#555"/>
  <rect x="90" y="144" width="20" height="4" rx="2" fill="#555"/>
</svg>`;
}

function svgCurtain() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="40" y="30" width="120" height="50" rx="8" fill="#e8e8e8" stroke="#bbb" stroke-width="2"/>
  <rect x="55" y="40" width="90" height="30" rx="4" fill="#1677ff" opacity="0.15"/>
  <circle cx="100" cy="55" r="10" fill="#1677ff"/>
  <rect x="60" y="80" width="80" height="90" rx="2" fill="#f5f5f5" stroke="#ddd" stroke-width="1"/>
  <line x1="70" y1="85" x2="70" y2="165" stroke="#eee" stroke-width="1"/>
  <line x1="90" y1="85" x2="90" y2="165" stroke="#eee" stroke-width="1"/>
  <line x1="110" y1="85" x2="110" y2="165" stroke="#eee" stroke-width="1"/>
  <line x1="130" y1="85" x2="130" y2="165" stroke="#eee" stroke-width="1"/>
</svg>`;
}

function svgSocket(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="10" y="10" width="180" height="180" rx="16" fill="${color}" stroke="#ccc" stroke-width="2"/>
  <rect x="55" y="40" width="40" height="50" rx="4" fill="#fff" stroke="#ddd" stroke-width="1"/>
  <rect x="105" y="40" width="40" height="50" rx="4" fill="#fff" stroke="#ddd" stroke-width="1"/>
  <rect x="80" y="110" width="40" height="50" rx="4" fill="#fff" stroke="#ddd" stroke-width="1"/>
</svg>`;
}

function svgPanel() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="10" y="10" width="180" height="180" rx="16" fill="#1a1a2e" stroke="#333" stroke-width="2"/>
  <rect x="25" y="25" width="150" height="100" rx="8" fill="#0d0d1a" stroke="#444" stroke-width="1"/>
  <rect x="40" y="40" width="50" height="30" rx="4" fill="#1677ff" opacity="0.3"/>
  <rect x="110" y="40" width="50" height="30" rx="4" fill="#1677ff" opacity="0.2"/>
  <rect x="40" y="80" width="50" height="30" rx="4" fill="#1677ff" opacity="0.15"/>
  <rect x="110" y="80" width="50" height="30" rx="4" fill="#1677ff" opacity="0.15"/>
  <circle cx="100" cy="160" r="10" fill="#555"/>
</svg>`;
}

function svgLight(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="80" y="10" width="40" height="30" rx="4" fill="#ddd"/>
  <circle cx="100" cy="90" r="60" fill="${color}" opacity="0.3"/>
  <circle cx="100" cy="90" r="40" fill="${color}" opacity="0.5"/>
  <circle cx="100" cy="90" r="20" fill="${color}" opacity="0.8"/>
</svg>`;
}

function svgRouter() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="30" y="60" width="140" height="80" rx="12" fill="#fff" stroke="#ccc" stroke-width="2"/>
  <rect x="45" y="75" width="50" height="8" rx="2" fill="#1677ff" opacity="0.3"/>
  <rect x="105" y="75" width="50" height="8" rx="2" fill="#1677ff" opacity="0.3"/>
  <line x1="100" y1="60" x2="100" y2="25" stroke="#999" stroke-width="2"/>
  <line x1="70" y1="60" x2="60" y2="35" stroke="#999" stroke-width="2"/>
  <line x1="130" y1="60" x2="140" y2="35" stroke="#999" stroke-width="2"/>
  <circle cx="100" cy="22" r="4" fill="#1677ff"/>
  <circle cx="60" cy="33" r="3" fill="#1677ff"/>
  <circle cx="140" cy="33" r="3" fill="#1677ff"/>
</svg>`;
}

function svgLock() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="30" y="50" width="140" height="130" rx="12" fill="#2c2c2c" stroke="#444" stroke-width="2"/>
  <rect x="55" y="80" width="90" height="80" rx="6" fill="#3a3a3a" stroke="#555" stroke-width="1"/>
  <circle cx="100" cy="110" r="15" fill="#1677ff"/>
  <path d="M50 75 Q50 10 100 10 Q150 10 150 75" fill="none" stroke="#444" stroke-width="6"/>
</svg>`;
}

function svgCamera() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="35" y="55" width="130" height="85" rx="10" fill="#fff" stroke="#ccc" stroke-width="2"/>
  <circle cx="100" cy="95" r="25" fill="#1a1a2e" stroke="#333" stroke-width="2"/>
  <circle cx="100" cy="95" r="10" fill="#1677ff" opacity="0.5"/>
  <rect x="75" y="45" width="50" height="12" rx="4" fill="#ddd"/>
  <circle cx="60" cy="60" r="3" fill="#52c41a"/>
</svg>`;
}

function svgPurifier() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="30" y="30" width="140" height="150" rx="20" fill="#fff" stroke="#e0e0e0" stroke-width="2"/>
  <circle cx="100" cy="80" r="40" fill="#f0f9ff" stroke="#1677ff" stroke-width="1.5"/>
  <circle cx="100" cy="80" r="15" fill="#1677ff" opacity="0.3"/>
  <rect x="80" y="140" width="40" height="4" rx="2" fill="#e0e0e0"/>
  <circle cx="100" cy="160" r="8" fill="#52c41a"/>
</svg>`;
}

function svgScene() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <rect x="10" y="10" width="180" height="180" rx="16" fill="#f8f4ff" stroke="#d9c8ff" stroke-width="2"/>
  <rect x="35" y="35" width="55" height="40" rx="6" fill="#722ed1" opacity="0.15"/>
  <rect x="110" y="35" width="55" height="40" rx="6" fill="#722ed1" opacity="0.1"/>
  <rect x="35" y="90" width="55" height="40" rx="6" fill="#722ed1" opacity="0.1"/>
  <rect x="110" y="90" width="55" height="40" rx="6" fill="#722ed1" opacity="0.15"/>
  <rect x="35" y="145" width="130" height="25" rx="6" fill="#722ed1" opacity="0.08"/>
</svg>`;
}

const SVG_GENERATORS = {
  switch: svgSwitch,
  sensor: svgSensor,
  gateway: svgGateway,
  speaker: svgSpeaker,
  curtain: svgCurtain,
  socket: svgSocket,
  panel: svgPanel,
  light: svgLight,
  router: svgRouter,
  lock: svgLock,
  camera: svgCamera,
  purifier: svgPurifier,
  scene: svgScene,
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function generateImage(productName, svgType, colorOrSub) {
  const ext = svgType === 'sensor' ? (colorOrSub || 'pir') : (colorOrSub || '#f5f5f5');
  let svg;
  if (svgType === 'switch') svg = svgSwitch(colorOrSub || '#f0f0f0');
  else if (svgType === 'sensor') svg = svgSensor(colorOrSub || 'pir');
  else if (svgType === 'gateway') svg = svgGateway();
  else if (svgType === 'speaker') svg = svgSpeaker();
  else if (svgType === 'curtain') svg = svgCurtain();
  else if (svgType === 'socket') svg = svgSocket(colorOrSub || '#f0f0f0');
  else if (svgType === 'panel') svg = svgPanel();
  else if (svgType === 'light') svg = svgLight(colorOrSub || '#ffebb5');
  else if (svgType === 'router') svg = svgRouter();
  else if (svgType === 'lock') svg = svgLock();
  else if (svgType === 'camera') svg = svgCamera();
  else if (svgType === 'purifier') svg = svgPurifier();
  else if (svgType === 'scene') svg = svgScene();
  else svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#f5f5f5"/><text x="100" y="110" text-anchor="middle" fill="#999" font-size="20">${productName.slice(0,4)}</text></svg>`;

  const safeName = productName.replace(/[\/\\:*?"<>|]/g, '-').replace(/\s+/g, '_');
  const filename = `seed_${safeName.slice(0, 30)}_${Date.now().toString(36)}.svg`;
  const filepath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filepath, svg, 'utf-8');
  return `/uploads/products/${filename}`;
}

// ─── 主逻辑 ──────────────────────────────────────────────────
function seed() {
  console.log('🔌 连接shujuku...');
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const existingCount = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE image_path LIKE ?').get('%seed_%');
  if (existingCount.cnt > 0) {
    console.log(`⚠️  已存在 ${existingCount.cnt} 件种子产品，跳过（幂等保护）`);
    db.close();
    return;
  }

  ensureDir(UPLOADS_DIR);

  // ── 1. 迁移分类：删除旧分类，插入新层级 ──
  console.log('📂 重建产品分类层级...');
  db.prepare('DELETE FROM product_spec_groups').run();
  db.prepare('DELETE FROM product_categories').run();

  const insertPC = db.prepare('INSERT INTO product_categories (name, parent_id, sort_order) VALUES (?, ?, ?)');
  const roots = [
    ['智能照明',   0, 1],
    ['智能安防',   0, 2],
    ['智能遮阳',   0, 3],
    ['智能环境',   0, 4],
    ['智能影音',   0, 5],
    ['网络与中枢', 0, 6],
    ['智能控制',   0, 7],
    ['电工基础',   0, 8],
  ];
  for (const r of roots) insertPC.run(...r);

  const getPid = (name) => { const r = db.prepare('SELECT id FROM product_categories WHERE name = ?').get(name); return r ? r.id : 0; };
  const children = [
    ['智能开关',     getPid('智能照明'),   1],
    ['智能灯泡',     getPid('智能照明'),   2],
    ['智能灯带',       getPid('智能照明'),   3],
    ['筒灯',           getPid('智能照明'),   4],
    ['射灯',           getPid('智能照明'),   5],
    ['磁吸轨道灯',     getPid('智能照明'),   6],
    ['传感器',         getPid('智能安防'),   1],
    ['智能门锁',     getPid('智能安防'),   2],
    ['智能摄像头',   getPid('智能安防'),   3],
    ['窗帘电机',     getPid('智能遮阳'),   1],
    ['窗帘轨道',     getPid('智能遮阳'),   2],
    ['温湿度监测',   getPid('智能环境'),   1],
    ['空气质量管理', getPid('智能环境'),   2],
    ['智能音箱',     getPid('智能影音'),   1],
    ['网关',         getPid('网络与中枢'), 1],
    ['路由器',       getPid('网络与中枢'), 2],
    ['中控屏',       getPid('智能控制'),   1],
    ['无线开关',     getPid('智能控制'),   2],
    ['场景面板',     getPid('智能控制'),   3],
    ['墙壁插座',     getPid('电工基础'),   1],
    ['智能插座',     getPid('电工基础'),   2],
  ];
  for (const c of children) insertPC.run(...c);
  console.log(`  ✓ ${roots.length} 一级 + ${children.length} 二级分类`);

  // ── 2. 重建品牌 ──
  console.log('🏷️  重建品牌...');
  db.prepare('DELETE FROM product_brands').run();
  const insertPB = db.prepare(
    "INSERT INTO product_brands (name, description, country, agent_level, industry_rank, sort_order) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const brands = [
    ['小米',       '全球领先消费级IoT平台，小米澎湃智联生态核心品牌', '中国', '原厂',   1, 1],
    ['Aqara',      '全屋智能品牌，Zigbee/Thread/Matter多协议支持',  '中国', '一级代理', 2, 2],
    ['Yeelight',   '智能照明专业品牌，米家生态链企业',               '中国', '一级代理', 3, 3],
    ['领普',       'LINPTECH，专注智能墙壁开关与传感器，深度接入米家', '中国', '原厂', 4, 4],
    ['平头熊',     'PTX，高性价比智能开关/中控屏，蓝牙Mesh接入米家',   '中国', '原厂', 5, 5],
    ['涂鸦智能',   '全球化IoT开发平台，支持WiFi/Zigbee/蓝牙多协议',  '中国', '二级代理', 6, 6],
  ];
  for (const b of brands) insertPB.run(...b);
  console.log(`  ✓ ${brands.length} 个品牌`);

  // ── 3. 平台 ──
  console.log('🌐 初始化平台...');
  const plCount = db.prepare('SELECT COUNT(*) as cnt FROM platforms').get();
  if (plCount.cnt === 0) {
    const insertPL = db.prepare('INSERT INTO platforms (name, sort_order) VALUES (?, ?)');
    insertPL.run('米家', 1);
    insertPL.run('Apple HomeKit', 2);
    insertPL.run('天猫精灵', 3);
    insertPL.run('Google Home', 4);
    insertPL.run('Amazon Alexa', 5);
    console.log('  ✓ 5 个平台');
  }

  // ── 4. 规格组 ──
  const switchCatId = getPid('智能开关');
  if (switchCatId) {
    db.prepare("INSERT INTO product_spec_groups (category_id, name, options, sort_order) VALUES (?, ?, ?, ?)")
      .run(switchCatId, '颜色', JSON.stringify(['珠光白', '深空灰', '典雅白', '星空灰', '香槟金']), 1);
    db.prepare("INSERT INTO product_spec_groups (category_id, name, options, sort_order) VALUES (?, ?, ?, ?)")
      .run(switchCatId, '按键数量', JSON.stringify(['一开', '二开', '三开', '四开']), 2);
    db.prepare("INSERT INTO product_spec_groups (category_id, name, options, sort_order) VALUES (?, ?, ?, ?)")
      .run(switchCatId, '接线方式', JSON.stringify(['零火版', '单火版', '单零火兼容']), 3);
  }

  // ── 5. 辅助查询 ──
  const catId = (name) => { const r = db.prepare('SELECT id FROM product_categories WHERE name = ?').get(name); return r ? r.id : undefined; };
  const brandId = (name) => { const r = db.prepare('SELECT id FROM product_brands WHERE name = ?').get(name); return r ? r.id : undefined; };
  const platId = (name) => { const r = db.prepare('SELECT id FROM platforms WHERE name = ?').get(name); return r ? r.id : undefined; };

  const insertProduct = db.prepare(`
    INSERT INTO products (
      name, category_id, brand_id, model, unit,
      retail_price, cost_price, sale_price, market_price, stock,
      description, image_path,
      communication_protocol, power_supply, installation_method,
      rated_power, standby_power, dimensions, weight,
      params, specs, packaging, warranty, source,
      install_price, is_common, sn_enabled, batch_enabled,
      parent_id, variant_attrs, status,
      blueprint_plan, wiring_plan, internal_barcode, spec_url
    ) VALUES (
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?
    )
  `);

  const linkPlatform = db.prepare('INSERT OR IGNORE INTO product_platforms (product_id, platform_id) VALUES (?, ?)');

  let productId = 0; // shared counter for image naming

  function addProduct(p) {
    const now = new Date().toISOString();
    const info = insertProduct.run(
      p.name, p.category_id, p.brand_id, p.model || null, p.unit || '个',
      p.retail_price || 0, p.cost_price || 0, p.sale_price || 0, p.market_price || 0, p.stock || 999,
      p.description || null, p.image_path || null,
      p.communication_protocol || null, p.power_supply || null, p.installation_method || null,
      p.rated_power || null, p.standby_power || null, p.dimensions || null, p.weight || null,
      p.params || null, p.specs || null, p.packaging || null, p.warranty || null, p.source || null,
      p.install_price || 0, p.is_common || 0, p.sn_enabled || 0, p.batch_enabled || 0,
      p.parent_id || null, p.variant_attrs || null, p.status || 1,
      p.blueprint_plan || null, p.wiring_plan || null, p.internal_barcode || null, p.spec_url || null
    );
    const pid = info.lastInsertRowid;
    // platform associations
    if (p.platforms) {
      for (const pname of p.platforms) {
        const plid = platId(pname);
        if (plid) linkPlatform.run(pid, plid);
      }
    }
    return pid;
  }

  function addVariants(parentId, parentName, combinations, category_id, brand_id, commonFields) {
    for (const combo of combinations) {
      const name = parentName;
      const imagePath = generateImage(parentName + ' ' + combo.label, combo.svgType || 'switch', combo.svgColor || '#f0f0f0');
      const pid = addProduct({
        name,
        category_id,
        brand_id,
        model: combo.model || null,
        unit: '个',
        retail_price: combo.retail_price,
        cost_price: Math.round(combo.retail_price * 0.55),
        sale_price: combo.retail_price,
        market_price: Math.round(combo.retail_price * 1.15),
        stock: combo.stock || 500,
        description: commonFields?.description || null,
        image_path: imagePath,
        communication_protocol: commonFields?.communication_protocol || '蓝牙Mesh',
        power_supply: commonFields?.power_supply || '220V~/50Hz',
        installation_method: commonFields?.installation_method || '86型底盒安装',
        rated_power: commonFields?.rated_power || null,
        standby_power: commonFields?.standby_power || null,
        dimensions: commonFields?.dimensions || '86x86x32mm',
        weight: combo.weight || '0.15kg',
        params: commonFields?.params || null,
        specs: commonFields?.specs || null,
        packaging: commonFields?.packaging || null,
        warranty: commonFields?.warranty || '3年质保',
        source: commonFields?.source || null,
        parent_id: parentId,
        variant_attrs: JSON.stringify(combo.variant_attrs),
        platforms: commonFields?.platforms || ['米家'],
        is_common: 1,
        sn_enabled: combo.sn_enabled || 0,
        batch_enabled: combo.batch_enabled || 0,
      });
    }
  }

  console.log('🚀 开始插入产品数据...');

  // ══════════════════════════════════════════════════════════════
  // 一、智能开关 - 小米智能开关Pro Mesh2.0
  // ══════════════════════════════════════════════════════════════
  const catSwitch = catId('智能开关');
  const bXiaomi = brandId('小米');
  const bLinptech = brandId('领普');
  const bPTX = brandId('平头熊');

  // 父体：小米智能开关Pro Mesh2.0
  const parentXmPro = addProduct({
    name: '小米智能开关Pro Mesh2.0',
    category_id: catSwitch, brand_id: bXiaomi, model: 'XMSW-Pro-Mesh2',
    unit: '个', retail_price: 0, stock: 0,
    description: '小米2025旗舰智能开关，AG玻璃面板+AF涂层，Mesh 2.0响应提速50%，单零火AI自检自适应，过载过热自动断电',
    image_path: generateImage('小米智能开关Pro', 'switch', '#e8e8e8'),
    communication_protocol: '蓝牙Mesh 2.0', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200, standby_power: 0.5,
    dimensions: '86x86x32mm', weight: '0.18kg',
    params: JSON.stringify({ 面板材质: 'AG玻璃', 涂层: 'AF抗指纹', 继电器寿命: '>80万次', 工作温度: '-10℃~40℃' }),
    specs: 'AG玻璃面板+AF涂层\nMesh 2.0模组，组网快80%\n过载过热自动断电\n支持小米澎湃智联',
    packaging: '开关x1、螺丝x2、说明书x1', warranty: '3年质保', source: '小米',
    install_price: 30, is_common: 1, batch_enabled: 1,
    platforms: ['米家', 'Apple HomeKit'],
  });

  addVariants(parentXmPro, '小米智能开关Pro', [
    { label: '单开 珠光白', model: 'XMSW-Pro-M2-1K-W', retail_price: 129, svgColor: '#f8f8f4', variant_attrs: { 按键数量: '一开', 颜色: '珠光白', 接线方式: '单零火兼容' } },
    { label: '双开 珠光白', model: 'XMSW-Pro-M2-2K-W', retail_price: 139, svgColor: '#f8f8f4', variant_attrs: { 按键数量: '二开', 颜色: '珠光白', 接线方式: '单零火兼容' } },
    { label: '三开 珠光白', model: 'XMSW-Pro-M2-3K-W', retail_price: 149, svgColor: '#f8f8f4', variant_attrs: { 按键数量: '三开', 颜色: '珠光白', 接线方式: '单零火兼容' } },
    { label: '单开 深空灰', model: 'XMSW-Pro-M2-1K-G', retail_price: 129, svgColor: '#4a4a4e', variant_attrs: { 按键数量: '一开', 颜色: '深空灰', 接线方式: '单零火兼容' } },
    { label: '双开 深空灰', model: 'XMSW-Pro-M2-2K-G', retail_price: 139, svgColor: '#4a4a4e', variant_attrs: { 按键数量: '二开', 颜色: '深空灰', 接线方式: '单零火兼容' } },
    { label: '三开 深空灰', model: 'XMSW-Pro-M2-3K-G', retail_price: 149, svgColor: '#4a4a4e', variant_attrs: { 按键数量: '三开', 颜色: '深空灰', 接线方式: '单零火兼容' } },
  ], catSwitch, bXiaomi, {
    description: '小米2025旗舰智能开关，AG玻璃面板+AF涂层',
    communication_protocol: '蓝牙Mesh 2.0', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200,
    dimensions: '86x86x32mm', warranty: '3年质保', source: '小米',
    platforms: ['米家', 'Apple HomeKit'],
  });

  // ══════════════════════════════════════════════════════════════
  // 二、智能开关 - 小米智能开关 基础款
  // ══════════════════════════════════════════════════════════════
  const parentXmBasic = addProduct({
    name: '小米智能开关 基础款',
    category_id: catSwitch, brand_id: bXiaomi, model: 'XMSW-Basic-M2',
    unit: '个', retail_price: 0, stock: 0,
    description: '小米2025性价比智能开关，磨砂PC材质，蓝牙Mesh 2.0，单零火兼容，防闪烁模式，支持米家澎湃智联',
    image_path: generateImage('小米基础开关', 'switch', '#f5f5f0'),
    communication_protocol: '蓝牙Mesh 2.0', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 1500, standby_power: 0.3,
    dimensions: '86x86x32.1mm', weight: '0.14kg',
    params: JSON.stringify({ 材质: '磨砂PC', 继电器寿命: '>80万次', 最小负载: '3W(单火)', 工作温度: '-10℃~40℃' }),
    specs: '磨砂PC材质\n蓝牙Mesh 2.0\n防闪烁模式\n指示灯可关闭\n勿扰时间段设定',
    packaging: '开关x1、螺丝x2、说明书x1', warranty: '1年质保', source: '小米',
    install_price: 20, is_common: 1, batch_enabled: 1,
    platforms: ['米家'],
  });

  addVariants(parentXmBasic, '小米智能开关', [
    { label: '单开 白色', model: 'XMSW-Basic-M2-1K', retail_price: 69, svgColor: '#fafaf8', variant_attrs: { 按键数量: '一开', 颜色: '白色', 接线方式: '单零火兼容' } },
    { label: '双开 白色', model: 'XMSW-Basic-M2-2K', retail_price: 79, svgColor: '#fafaf8', variant_attrs: { 按键数量: '二开', 颜色: '白色', 接线方式: '单零火兼容' } },
    { label: '三开 白色', model: 'XMSW-Basic-M2-3K', retail_price: 99, svgColor: '#fafaf8', variant_attrs: { 按键数量: '三开', 颜色: '白色', 接线方式: '单零火兼容' } },
  ], catSwitch, bXiaomi, {
    description: '小米基础款智能开关，磨砂PC材质，蓝牙Mesh 2.0', communication_protocol: '蓝牙Mesh 2.0',
    power_supply: '220V~/50Hz', installation_method: '86型底盒安装', rated_power: 1500,
    dimensions: '86x86x32.1mm', warranty: '1年质保', source: '小米', platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 三、领普Q4蓝牙Mesh开关
  // ══════════════════════════════════════════════════════════════
  const parentLpQ4 = addProduct({
    name: '领普Q4蓝牙Mesh智能开关',
    category_id: catSwitch, brand_id: bLinptech, model: 'Q4-MI',
    unit: '个', retail_price: 0, stock: 0,
    description: '领普Q系列蓝牙Mesh开关，接入米家APP，小爱语音控制，支持随意贴无线双控，86型PC材质',
    image_path: generateImage('领普Q4开关', 'switch', '#f8f8f0'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200, standby_power: 0.5,
    dimensions: '86x86x30mm', weight: '0.13kg',
    params: JSON.stringify({ 材质: 'PC', 颜色: '典雅白/星空灰/香槟金', 额定电流: '10A' }),
    specs: '蓝牙Mesh接入米家\n小爱语音控制\n随意贴无线双控\n远程定时开关', packaging: '开关x1、螺丝x2、说明书x1',
    warranty: '2年质保', source: '领普', install_price: 25, is_common: 1, batch_enabled: 1,
    platforms: ['米家', '天猫精灵'],
  });

  addVariants(parentLpQ4, '领普Q4', [
    { label: '单开 典雅白', model: 'Q4-MI-1K-W', retail_price: 59, svgColor: '#fafaf5', variant_attrs: { 按键数量: '一开', 颜色: '典雅白' } },
    { label: '双开 典雅白', model: 'Q4-MI-2K-W', retail_price: 69, svgColor: '#fafaf5', variant_attrs: { 按键数量: '二开', 颜色: '典雅白' } },
    { label: '三开 典雅白', model: 'Q4-MI-3K-W', retail_price: 79, svgColor: '#fafaf5', variant_attrs: { 按键数量: '三开', 颜色: '典雅白' } },
  ], catSwitch, bLinptech, {
    description: '领普蓝牙Mesh开关，接入米家APP，小爱语音控制', communication_protocol: '蓝牙Mesh',
    power_supply: '220V~/50Hz', installation_method: '86型底盒安装', rated_power: 2200,
    dimensions: '86x86x30mm', warranty: '2年质保', source: '领普', platforms: ['米家', '天猫精灵'],
  });

  // ══════════════════════════════════════════════════════════════
  // 四、领普E3Pro超薄开关
  // ══════════════════════════════════════════════════════════════
  const parentLpE3 = addProduct({
    name: '领普E3Pro超薄智能开关',
    category_id: catSwitch, brand_id: bLinptech, model: 'E3Pro',
    unit: '个', retail_price: 0, stock: 0,
    description: '领普2025超薄AG玻璃面板开关，蓝牙Mesh 2.0，支持单火/零火接线，接入米家APP',
    image_path: generateImage('领普E3Pro', 'switch', '#f0f0ee'),
    communication_protocol: '蓝牙Mesh 2.0', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200, standby_power: 0.4,
    dimensions: '86x86x26mm', weight: '0.12kg',
    params: JSON.stringify({ 面板: 'AG玻璃', 厚度: '超薄26mm', 版本: '单火版/零火版' }),
    specs: 'AG玻璃面板，超薄26mm\n蓝牙Mesh 2.0\n单火/零火可选\n接入米家APP', packaging: '开关x1、螺丝x2、说明书x1',
    warranty: '2年质保', source: '领普', install_price: 25, is_common: 0, batch_enabled: 1,
    platforms: ['米家'],
  });

  addVariants(parentLpE3, '领普E3Pro', [
    { label: '单开 白色', model: 'E3Pro-1K-W', retail_price: 79, svgColor: '#f8f8f3', variant_attrs: { 按键数量: '一开', 颜色: '白色', 接线方式: '单火版' } },
    { label: '双开 白色', model: 'E3Pro-2K-W', retail_price: 89, svgColor: '#f8f8f3', variant_attrs: { 按键数量: '二开', 颜色: '白色', 接线方式: '单火版' } },
    { label: '三开 白色', model: 'E3Pro-3K-W', retail_price: 99, svgColor: '#f8f8f3', variant_attrs: { 按键数量: '三开', 颜色: '白色', 接线方式: '单火版' } },
  ], catSwitch, bLinptech, {
    description: '领普超薄AG玻璃面板，蓝牙Mesh 2.0', communication_protocol: '蓝牙Mesh 2.0',
    power_supply: '220V~/50Hz', installation_method: '86型底盒安装', rated_power: 2200,
    dimensions: '86x86x26mm', warranty: '2年质保', source: '领普', platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 五、领普T1零火开关
  // ══════════════════════════════════════════════════════════════
  const parentLpT1 = addProduct({
    name: '领普T1零火智能开关',
    category_id: catSwitch, brand_id: bLinptech, model: 'T1',
    unit: '个', retail_price: 0, stock: 0,
    description: '领普入门级零火智能开关，性价比之选，蓝牙Mesh接入米家，支持OTA升级',
    image_path: generateImage('领普T1开关', 'switch', '#fafaf6'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 1500, standby_power: 0.3,
    dimensions: '86x86x30mm', weight: '0.11kg',
    params: JSON.stringify({ 材质: 'PC', 版本: '零火版', 众筹价: '29元起' }),
    specs: '性价比之选\n蓝牙Mesh接入米家\nOTA远程升级\n零火接线',
    packaging: '开关x1、螺丝x2、说明书x1', warranty: '1年质保', source: '领普', install_price: 20, is_common: 0, batch_enabled: 1,
    platforms: ['米家'],
  });

  addVariants(parentLpT1, '领普T1', [
    { label: '单开 白色', model: 'T1-1K-W', retail_price: 39, svgColor: '#fcfcf8', variant_attrs: { 按键数量: '一开', 颜色: '白色', 接线方式: '零火版' } },
    { label: '双开 白色', model: 'T1-2K-W', retail_price: 49, svgColor: '#fcfcf8', variant_attrs: { 按键数量: '二开', 颜色: '白色', 接线方式: '零火版' } },
  ], catSwitch, bLinptech, {
    description: '领普入门零火开关，蓝牙Mesh，OTA升级', communication_protocol: '蓝牙Mesh',
    power_supply: '220V~/50Hz', installation_method: '86型底盒安装', rated_power: 1500,
    dimensions: '86x86x30mm', warranty: '1年质保', source: '领普', platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 六、平头熊AK Pro Mesh2.0
  // ══════════════════════════════════════════════════════════════
  const parentPtxAk = addProduct({
    name: '平头熊AK Pro Mesh2.0智能开关',
    category_id: catSwitch, brand_id: bPTX, model: 'PTX-AKPRO',
    unit: '个', retail_price: 0, stock: 0,
    description: '平头熊2025升级款Mesh 2.0智能开关，微动开关技术，PC磨砂面板，接入米家APP，性价比出色',
    image_path: generateImage('平头熊AKPro', 'switch', '#f0f0f0'),
    communication_protocol: '蓝牙Mesh 2.0', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200, standby_power: 0.5,
    dimensions: '85.3x85.8x38.2mm', weight: '0.14kg',
    params: JSON.stringify({ 材质: 'PC磨砂', 技术: '微动开关', 尺寸: '85.3x85.8x38.2mm' }),
    specs: 'Mesh 2.0响应提速50%\n微动开关手感清脆\nPC磨砂面板耐刮擦\n接入米家APP\n小爱语音控制',
    packaging: '开关x1、螺丝x2、说明书x1', warranty: '3年质保', source: '平头熊',
    install_price: 20, is_common: 1, batch_enabled: 1,
    platforms: ['米家'],
  });

  addVariants(parentPtxAk, '平头熊AK Pro', [
    { label: '单开 白色', model: 'PTX-AKPRO-1K', retail_price: 59, weight: '0.14kg', svgColor: '#fafaf8', variant_attrs: { 按键数量: '一开', 颜色: '白色', 接线方式: '零火版' } },
    { label: '双开 白色', model: 'PTX-AKPRO-2K', retail_price: 75, weight: '0.14kg', svgColor: '#fafaf8', variant_attrs: { 按键数量: '二开', 颜色: '白色', 接线方式: '零火版' } },
    { label: '三开 白色', model: 'PTX-AKPRO-3K', retail_price: 89, weight: '0.14kg', svgColor: '#fafaf8', variant_attrs: { 按键数量: '三开', 颜色: '白色', 接线方式: '零火版' } },
  ], catSwitch, bPTX, {
    description: '平头熊Mesh 2.0智能开关，微动开关，接入米家', communication_protocol: '蓝牙Mesh 2.0',
    power_supply: '220V~/50Hz', installation_method: '86型底盒安装', rated_power: 2200,
    dimensions: '85.3x85.8x38.2mm', warranty: '3年质保', source: '平头熊', platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 七、传感器（8件）
  // ══════════════════════════════════════════════════════════════
  const catSensor = catId('传感器');
  const catEnvTemp = catId('温湿度监测');
  const catEnvAir = catId('空气质量管理');

  const sensors = [
    {
      name: '小米人体传感器2S', category_id: catSensor, brand_id: bXiaomi, model: 'RTCGQ02LM',
      retail_price: 59, description: '高精度红外人体检测，130°广角，7米探测距离，低功耗续航2年，Zigbee接入米家',
      image_path: generateImage('人体传感器2S', 'sensor', 'pir'),
      communication_protocol: 'Zigbee 3.0', power_supply: 'CR2450纽扣电池', installation_method: '粘贴/磁吸安装',
      rated_power: null, standby_power: 0.001,
      dimensions: 'Φ33x30mm', weight: '18g',
      params: JSON.stringify({ 探测角度: '130°', 探测距离: '7米', 电池寿命: '2年', 工作温度: '-10℃~45℃' }),
      specs: '130°广角探测\n7米人体感应\n低功耗续航2年\n磁吸底座免布线\nZigbee 3.0协议',
      packaging: '传感器x1、磁吸底座x1、说明书x1', warranty: '1年质保', source: '小米',
      is_common: 1, platforms: ['米家', 'Apple HomeKit'],
    },
    {
      name: '小米门窗传感器2', category_id: catSensor, brand_id: bXiaomi, model: 'MCCGQ02HL',
      retail_price: 49, description: '门窗开关状态监测+光照传感器，蓝牙Mesh，低功耗长续航，小巧隐形安装',
      image_path: generateImage('门窗传感器2', 'sensor', 'door'),
      communication_protocol: '蓝牙Mesh', power_supply: 'CR1632纽扣电池', installation_method: '粘贴安装',
      standby_power: 0.001, dimensions: '34x34x8mm(主体) 26x15x9mm(磁铁)', weight: '12g',
      params: JSON.stringify({ 感应距离: '≤18mm', 光照检测: '支持', 电池: 'CR1632' }),
      specs: '门窗开关状态监测\n光照传感器辅助判断\n蓝牙Mesh稳定连接\n小巧隐形设计', packaging: '主体x1、磁铁x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
    },
    {
      name: '小米智能温湿度计3', category_id: catEnvTemp, brand_id: bXiaomi, model: 'LYWSD03MMC',
      retail_price: 49, description: '高精度温湿度监测，蓝牙连接，电子墨水屏舒适显示，联动智能家居设备',
      image_path: generateImage('温湿度计3', 'sensor', 'temp'),
      communication_protocol: '蓝牙 5.0', power_supply: 'CR2032纽扣电池', installation_method: '桌面/壁挂',
      standby_power: 0.001, dimensions: '64x64x11mm', weight: '38g',
      params: JSON.stringify({ 温度精度: '±0.2℃', 湿度精度: '±3%RH', 屏幕: '电子墨水屏', 电池寿命: '1年' }),
      specs: '瑞士Sensirion传感器\n±0.2℃高精度\n电子墨水屏舒适显示\n联动空调/加湿器', packaging: '温湿度计x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
    },
    {
      name: '小米智能温湿度计3 mini', category_id: catEnvTemp, brand_id: bXiaomi, model: 'QBH4312GL',
      retail_price: 35, description: '超迷你温湿度计，蓝牙连接，续航2-3年，小巧便携，多场景适用',
      image_path: generateImage('温湿度计3mini', 'sensor', 'temp'),
      communication_protocol: '蓝牙 5.0', power_supply: 'CR2032纽扣电池', installation_method: '桌面/粘贴/挂绳',
      standby_power: 0.001, dimensions: 'Φ38x11mm', weight: '15g',
      params: JSON.stringify({ 温度精度: '±0.3℃', 湿度精度: '±3%RH', 电池寿命: '2-3年' }),
      specs: '超迷你圆形设计\n续航2-3年\n蓝牙连接米家\n多场景适用', packaging: '温湿度计x1、说明书x1', warranty: '1年质保',
      source: '小米', is_common: 1, platforms: ['米家'],
    },
    {
      name: '小米烟雾报警器', category_id: catSensor, brand_id: bXiaomi, model: 'JTYJ-GD-01LM/BW',
      retail_price: 169, description: '光电式烟雾探测，高分贝蜂鸣报警，Zigbee连接，联动推送手机提醒',
      image_path: generateImage('烟雾报警器', 'sensor', 'smoke'),
      communication_protocol: 'Zigbee 3.0', power_supply: 'CR123A电池', installation_method: '天花板螺丝安装',
      rated_power: null, standby_power: 0.005, dimensions: 'Φ80x34mm', weight: '105g',
      params: JSON.stringify({ 报警声压: '≥85dB(3m)', 探测类型: '光电式', 电池寿命: '5年', 工作温度: '-10℃~55℃' }),
      specs: '光电式烟雾探测\n85dB高分贝报警\nZigbee连接米家\n远程手机提醒\n5年超长续航', packaging: '报警器x1、螺丝x2、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
    {
      name: '小米水浸传感器', category_id: catSensor, brand_id: bXiaomi, model: 'SJCGQ11LM',
      retail_price: 59, description: '水浸检测+IP67防水，Zigbee连接，浸水即时报警推送，适用于厨房/卫生间/地下室',
      image_path: generateImage('水浸传感器', 'sensor', 'water'),
      communication_protocol: 'Zigbee 3.0', power_supply: 'CR2032纽扣电池', installation_method: '放置/粘贴',
      standby_power: 0.001, dimensions: 'Φ50x14mm(主机) 30x20x5mm(探头)', weight: '22g',
      params: JSON.stringify({ 防水等级: 'IP67', 报警方式: 'App推送+网关声光', 电池寿命: '2年' }),
      specs: '浸水即时报警\nIP67防水\n远程推送提醒\nZigbee稳定连接', packaging: '主机x1、水浸探头x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
    {
      name: '小米天然气报警器', category_id: catSensor, brand_id: bXiaomi, model: 'JT-BF-01LM/BW',
      retail_price: 199, description: '天然气泄漏检测，催化燃烧式传感器，高分贝报警+联动电磁阀关气，Zigbee连接',
      image_path: generateImage('天然气报警器', 'sensor', 'gas'),
      communication_protocol: 'Zigbee 3.0', power_supply: '220V~/50Hz', installation_method: '墙壁螺丝安装(距天花板30cm)',
      rated_power: 2, standby_power: 1, dimensions: 'Φ85x33mm', weight: '150g',
      params: JSON.stringify({ 传感器类型: '催化燃烧式', 报警声压: '≥85dB(3m)', 工作温度: '-10℃~55℃', 联动: '电磁阀关气' }),
      specs: '催化燃烧式高灵敏检测\n85dB声光报警\n联动电磁阀自动关气\nZigbee远程提醒\n消防认证', packaging: '报警器x1、电源适配器x1、螺丝x2、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
    {
      name: '领普人体存在传感器ES5', category_id: catSensor, brand_id: bLinptech, model: 'ES5',
      retail_price: 79, description: '毫米波人体存在检测，即使静止也能感知，检测距离8米，支持光能板供电，蓝牙Mesh接入米家',
      image_path: generateImage('人体存在传感器ES5', 'sensor', 'pir'),
      communication_protocol: '蓝牙Mesh', power_supply: 'Type-C 5V或光能板', installation_method: '侧装/粘贴/磁吸',
      standby_power: 0.2, dimensions: '55x55x28mm', weight: '35g',
      params: JSON.stringify({ 检测技术: '毫米波雷达', 检测距离: '8米', 检测角度: '120°', 供电: 'Type-C/光能板' }),
      specs: '毫米波存在检测\n静止也能感知\n8米探测距离\n可选光能板免布线\n蓝牙Mesh接入米家', packaging: '传感器x1、磁吸底座x1、Type-C线x1、说明书x1',
      warranty: '1年质保', source: '领普', is_common: 1, platforms: ['米家'],
    },
  ];
  for (const s of sensors) addProduct(s);

  // ══════════════════════════════════════════════════════════════
  // 八、网关（3件）
  // ══════════════════════════════════════════════════════════════
  const catGateway = catId('网关');
  const catRouter = catId('路由器');

  const gateways = [
    {
      name: '小米中枢网关 ZSWG01CM', category_id: catGateway, brand_id: bXiaomi, model: 'ZSWG01CM',
      retail_price: 314, description: '小米独立中枢网关，四核处理芯片+4GB存储，Zigbee/蓝牙/蓝牙Mesh三协议，RJ45+双频WiFi，本地化执行断网也智能',
      image_path: generateImage('中枢网关', 'gateway'),
      communication_protocol: 'Zigbee/蓝牙/蓝牙Mesh/WiFi 2.4G+5G', power_supply: '12V/1A电源适配器',
      installation_method: '桌面放置', rated_power: 12, standby_power: 3,
      dimensions: 'Φ108x36mm', weight: '0.22kg',
      params: JSON.stringify({ 芯片: '四核处理器', 存储: '4GB', 协议: 'Zigbee+蓝牙+蓝牙Mesh', RJ45: '1个', 电源: '12V/1A' }),
      specs: '四核处理芯片+4GB存储\nZigbee/蓝牙/蓝牙Mesh三协议\nRJ45+双频WiFi\n本地化智能联动\n断网也能控制',
      packaging: '网关x1、电源适配器x1、网线x1、说明书x1', warranty: '1年质保', source: '小米',
      is_common: 1, platforms: ['米家'],
    },
    {
      name: '小米多模网关2', category_id: catGateway, brand_id: bXiaomi, model: 'DMWG03LM',
      retail_price: 249, description: '小米多模网关第二代，Zigbee 3.0+蓝牙Mesh+WiFi三模，RJ45有线，支持Apple HomeKit',
      image_path: generateImage('多模网关2', 'gateway'),
      communication_protocol: 'Zigbee 3.0/蓝牙Mesh/WiFi 2.4G', power_supply: '5V/1A Micro-USB',
      installation_method: '桌面放置', rated_power: 5, standby_power: 1.5,
      dimensions: 'Φ90x25mm', weight: '0.12kg',
      params: JSON.stringify({ 协议: 'Zigbee 3.0+蓝牙Mesh+WiFi', 接入设备: '128+', HomeKit: '支持' }),
      specs: 'Zigbee 3.0+蓝牙Mesh双模\nWiFi联动\nApple HomeKit支持\n128+子设备接入', packaging: '网关x1、Micro-USB线x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家', 'Apple HomeKit'],
    },
    {
      name: '小米全屋路由 BE3600 Pro 1+3套装', category_id: catRouter, brand_id: bXiaomi, model: 'BE3600-Pro-1+3',
      retail_price: 1599, description: '2025最新款，WiFi 7路由器集成中枢网关+蓝牙Mesh双网关，2.5GbE全口，PoE供电，本地化智能联动',
      image_path: generateImage('BE3600Pro', 'router'),
      communication_protocol: 'WiFi 7/蓝牙Mesh 2.0/Zigbee(桥接)', power_supply: 'PoE供电/220V~',
      installation_method: '机架/弱电箱安装', rated_power: 30, standby_power: 8,
      dimensions: '200x130x35mm(主) 85x85x35mm(子)', weight: '0.8kg(套装)',
      params: JSON.stringify({ "芯片": "高通跃龙N7四核A53", "WiFi": "WiFi 7", "5G速率": "2882Mbps", "网口": "全2.5G网口", "蓝牙": "300+设备" }),
      specs: 'WiFi 7全屋覆盖\n集成中枢网关+蓝牙Mesh\n全2.5G网口\nPoE供电免插电\n300+蓝牙设备接入',
      packaging: '主路由x1、子路由x3、电源适配器x1、网线x4、说明书x1', warranty: '1年质保', source: '小米',
      is_common: 0, platforms: ['米家'],
    },
  ];
  for (const g of gateways) addProduct(g);

  // ══════════════════════════════════════════════════════════════
  // 九、智能音箱（5件：1父体+4变体+3独立单品）
  // ══════════════════════════════════════════════════════════════
  const catSpeaker = catId('智能音箱');

  // 父体：小米智能音箱2025款（多彩版）
  const parentSpeaker = addProduct({
    name: '小米智能音箱 2025款',
    category_id: catSpeaker, brand_id: bXiaomi, model: 'XMYX-2025',
    unit: '个', retail_price: 0, stock: 0,
    description: '2025年多彩版，2英寸全频扬声器+低频增强风管，蓝牙5.4，超级小爱AI大模型，Mesh网关',
    image_path: generateImage('智能音箱2025', 'speaker'),
    communication_protocol: '蓝牙5.4/蓝牙Mesh/WiFi 2.4G+5G', power_supply: '12V/2A电源适配器',
    installation_method: '桌面放置', rated_power: 12, standby_power: 2,
    dimensions: 'Φ110x150mm', weight: '0.5kg',
    params: JSON.stringify({ 扬声器: '2英寸全频+低频风管', 蓝牙: '5.4', AI: '超级小爱大模型', 配色: '6色可选' }),
    specs: '2英寸全频扬声器\n低频增强风管\n蓝牙5.4+WiFi双频\n超级小爱AI大模型\n蓝牙Mesh网关', packaging: '音箱x1、电源适配器x1、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  addVariants(parentSpeaker, '小米智能音箱2025', [
    { label: '霜白', model: 'XMYX-2025-WH', retail_price: 199, svgType: 'speaker', svgColor: '#f8f8f5', variant_attrs: { 颜色: '霜白' } },
    { label: '沧蓝', model: 'XMYX-2025-BL', retail_price: 199, svgType: 'speaker', svgColor: '#4a6fa5', variant_attrs: { 颜色: '沧蓝' } },
    { label: '麦黄', model: 'XMYX-2025-YW', retail_price: 199, svgType: 'speaker', svgColor: '#e8d48b', variant_attrs: { 颜色: '麦黄' } },
    { label: '醇红', model: 'XMYX-2025-RD', retail_price: 199, svgType: 'speaker', svgColor: '#c44a4a', variant_attrs: { 颜色: '醇红' } },
  ], catSpeaker, bXiaomi, {
    description: '2025多彩版，超级小爱AI大模型，蓝牙Mesh网关', communication_protocol: '蓝牙5.4/蓝牙Mesh/WiFi',
    power_supply: '12V/2A', installation_method: '桌面放置', rated_power: 12,
    dimensions: 'Φ110x150mm', warranty: '1年质保', source: '小米', platforms: ['米家'],
  });

  const speakers = [
    {
      name: 'Xiaomi Sound 2 Max', category_id: catSpeaker, brand_id: bXiaomi, model: 'Sound2Max',
      retail_price: 1999, description: '小米旗舰音箱，三分频MTM架构，100W总功率，47Hz-21kHz频响，一体铝合金机身，超级小爱AI大模型',
      image_path: generateImage('Sound2Max', 'speaker'),
      communication_protocol: '蓝牙/WiFi双芯片/Mesh 2.0', power_supply: '220V~/50Hz',
      installation_method: '桌面/落地支架放置', rated_power: 100, standby_power: 3,
      dimensions: '300x200x200mm', weight: '8.1kg',
      params: JSON.stringify({ 架构: '三分频MTM', 低音: '双4寸30W', 中音: '4寸30W', 高音: '1.5寸10W', 频响: '47Hz-21kHz', 材质: '铝合金一体压铸' }),
      specs: '三分频MTM对称架构\n100W总功率\n47Hz超低下潜\n一体铝合金机身\n超级小爱AI大模型\nMesh 2.0网关\n空间音频校准', packaging: '音箱x1、电源线x1、说明书x1、清洁布x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
    {
      name: '小米小爱音箱Pro', category_id: catSpeaker, brand_id: bXiaomi, model: 'XMYX-Pro',
      retail_price: 265, description: '专业级智能音箱，2.25英寸全频+低频被动辐射器，DTS专业调音，红外遥控，Mesh网关',
      image_path: generateImage('小爱音箱Pro', 'speaker'),
      communication_protocol: '蓝牙5.0/蓝牙Mesh/WiFi 2.4G+5G/红外', power_supply: '12V/2A电源适配器',
      installation_method: '桌面放置', rated_power: 12, standby_power: 2,
      dimensions: 'Φ120x160mm', weight: '0.85kg',
      params: JSON.stringify({ 扬声器: '2.25寸全频+被动辐射器', 调音: 'DTS专业调音', 红外: '万能遥控' }),
      specs: 'DTS专业调音\n低频被动辐射器\n红外万能遥控\n蓝牙Mesh网关\nAUX音频输入', packaging: '音箱x1、电源适配器x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
    {
      name: '小米小爱音箱Play增强版', category_id: catSpeaker, brand_id: bXiaomi, model: 'XMYX-Play+',
      retail_price: 149, description: '入门增强版，LED时钟显示，蓝牙Mesh网关，红外遥控，小爱语音控制',
      image_path: generateImage('小爱Play增强版', 'speaker'),
      communication_protocol: '蓝牙5.0/蓝牙Mesh/WiFi 2.4G/红外', power_supply: '12V/1A电源适配器',
      installation_method: '桌面放置', rated_power: 5, standby_power: 1,
      dimensions: 'Φ100x120mm', weight: '0.45kg',
      params: JSON.stringify({ 特色: 'LED时钟显示', 红外: '万能遥控', 网关: '蓝牙Mesh' }),
      specs: 'LED时钟显示\n蓝牙Mesh网关\n红外万能遥控\n小爱语音控制', packaging: '音箱x1、电源适配器x1、说明书x1',
      warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
    },
  ];
  for (const sp of speakers) addProduct(sp);

  // ══════════════════════════════════════════════════════════════
  // 十、窗帘电机（2件：1父体+2变体+1独立）
  // ══════════════════════════════════════════════════════════════
  const catCurtain = catId('窗帘电机');

  const parentCurtain = addProduct({
    name: '小米米家隐藏式智能窗帘',
    category_id: catCurtain, brand_id: bXiaomi, model: 'XMCUR-Hidden',
    unit: '套', retail_price: 0, stock: 0,
    description: '2025年3月新款，仅半掌大小(10.3cm)，≤30dB超静音，50kg最大驱动力，1.5N·m扭矩，模块化拼接轨道免测量',
    image_path: generateImage('隐藏式窗帘', 'curtain'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '顶装/侧装(窗帘盒内隐藏)', rated_power: 24, standby_power: 1,
    dimensions: '103x54x55mm(电机)', weight: '0.6kg(电机)',
    params: JSON.stringify({ 噪音: '≤30dB', 扭矩: '1.5N·m', 最大承重: '50kg', 电机寿命: '13年', 控制: '5种方式' }),
    specs: '半掌大小仅10.3cm\n≤30dB超静音\n50kg大扭矩\n模块化轨道免测量\n5种控制方式\n手拉启动断电可用', packaging: '电机x1、轨道组件xN、遥控器x1、说明书x1',
    warranty: '3年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  addVariants(parentCurtain, '小米隐藏式智能窗帘', [
    { label: '3米直轨', model: 'XMCUR-Hidden-3M', retail_price: 599, variant_attrs: { 轨道长度: '3米', 类型: '直轨' } },
    { label: '5米直轨', model: 'XMCUR-Hidden-5M', retail_price: 799, variant_attrs: { 轨道长度: '5米', 类型: '直轨' } },
  ], catCurtain, bXiaomi, {
    description: '隐藏式智能窗帘，半掌大小，超静音', communication_protocol: '蓝牙Mesh',
    power_supply: '220V~/50Hz', installation_method: '顶装/侧装', rated_power: 24,
    dimensions: '103x54x55mm', warranty: '3年质保', source: '小米', platforms: ['米家'],
  });

  addProduct({
    name: '小米米家智能窗帘2', category_id: catCurtain, brand_id: bXiaomi, model: 'XMCUR-2',
    retail_price: 399, description: '米家智能窗帘第二代，直流静音电机，最大50kg帘布，定时开关，手拉启动，米家APP/小爱/遥控器控制',
    image_path: generateImage('智能窗帘2', 'curtain'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '顶装/侧装', rated_power: 20, standby_power: 1,
    dimensions: '180x70x60mm(电机)', weight: '0.8kg',
    params: JSON.stringify({ 最大承重: '50kg', 噪音: '≤35dB', 控制: 'App/小爱/遥控/定时/手拉' }),
    specs: '直流静音电机\n50kg大承重\n5种控制方式\n手拉启动\n定时开关', packaging: '电机x1、轨道x1、遥控器x1、说明书x1',
    warranty: '3年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 十一、插座（2件）
  // ══════════════════════════════════════════════════════════════
  const catWallSocket = catId('墙壁插座');
  const catSmartSocket = catId('智能插座');

  addProduct({
    name: '小米智能墙壁插座 深空灰', category_id: catWallSocket, brand_id: bXiaomi, model: 'XMSocket-Wall',
    retail_price: 69, description: '2025款智能墙壁插座，深空灰配色，支持远程通断/定时，过载保护，蓝牙Mesh接入米家',
    image_path: generateImage('墙壁插座', 'socket', '#4a4a4e'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '86型底盒安装', rated_power: 2200, standby_power: 0.3,
    dimensions: '86x86x32mm', weight: '0.12kg',
    params: JSON.stringify({ 最大电流: '10A', 最大功率: '2200W', 过载保护: '支持', 配色: '深空灰' }),
    specs: '远程通断+定时\n过载自动断电\n蓝牙Mesh接入米家\n86型标准安装\n深空灰金属漆', packaging: '插座x1、螺丝x2、说明书x1',
    warranty: '3年质保', source: '小米', is_common: 0, platforms: ['米家'],
  });

  addProduct({
    name: '小米智能插座3', category_id: catSmartSocket, brand_id: bXiaomi, model: 'XMSocket-3',
    retail_price: 59, description: '智能插座第三代，即插即用，支持电量统计，远程通断，定时开关，过载保护，蓝牙Mesh',
    image_path: generateImage('智能插座3', 'socket', '#fafafa'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '即插即用(10A三孔)', rated_power: 2200, standby_power: 0.3,
    dimensions: '60x55x61mm(含插脚)', weight: '0.1kg',
    params: JSON.stringify({ 最大电流: '10A', 最大功率: '2200W', 电量统计: '支持', 插孔: '5孔(三孔+两孔)' }),
    specs: '即插即用免安装\n电量统计\n远程通断+定时\n过载保护\n蓝牙Mesh接入米家', packaging: '插座x1、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 十二、中控屏（3件）
  // ══════════════════════════════════════════════════════════════
  const catPanel = catId('中控屏');

  const panels = [
    {
      name: '平头熊X1智能中控屏开关', category_id: catPanel, brand_id: bPTX, model: 'PTX-X1',
      retail_price: 369, description: '4英寸480x480触控屏，人体传感器靠近唤醒，2.4G WiFi，4路灯控+3路窗帘+8路场景，接入米家',
      image_path: generateImage('平头熊X1中控屏', 'panel'),
      communication_protocol: 'WiFi 2.4G/蓝牙Mesh', power_supply: '220V~/50Hz(零火)',
      installation_method: '86型底盒安装', rated_power: 3, standby_power: 1,
      dimensions: '86x86x35mm', weight: '0.3kg',
      params: JSON.stringify({ 屏幕: '4寸 480x480', 传感器: '人体靠近唤醒', WiFi: '2.4G', 灯控: '4路', 窗帘: '3路' }),
      specs: '4寸高清触控屏\n人体靠近唤醒\n4路灯控+3路窗帘\n8路智能场景\n接入米家APP\n小爱语音控制', packaging: '中控屏x1、螺丝x2、说明书x1',
      warranty: '3年质保', source: '平头熊', is_common: 0, platforms: ['米家'],
    },
    {
      name: '平头熊K1 Pro超薄中控屏', category_id: catPanel, brand_id: bPTX, model: 'PTX-K1Pro',
      retail_price: 199, description: '4寸触控屏超薄设计，场景联动+灯控+窗帘控制，蓝牙Mesh，高性价比智能中控',
      image_path: generateImage('平头熊K1Pro', 'panel'),
      communication_protocol: '蓝牙Mesh/WiFi 2.4G', power_supply: '220V~/50Hz(零火)',
      installation_method: '86型底盒安装', rated_power: 2, standby_power: 0.8,
      dimensions: '86x86x28mm', weight: '0.22kg',
      params: JSON.stringify({ 屏幕: '4寸触控屏', 灯控: '2路', 场景: '6路', 特色: '超薄28mm' }),
      specs: '4寸触控屏\n超薄28mm设计\n2路灯控+6路场景\n蓝牙Mesh接入米家\n高性价比', packaging: '中控屏x1、螺丝x2、说明书x1',
      warranty: '2年质保', source: '平头熊', is_common: 0, platforms: ['米家'],
    },
    {
      name: '领普E2Pro带屏智能开关', category_id: catPanel, brand_id: bLinptech, model: 'E2Pro',
      retail_price: 169, description: '带显示屏的智能开关，无极调节感应距离，蓝牙Mesh，2路灯控，接入米家',
      image_path: generateImage('领普E2Pro', 'panel'),
      communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz(单零火兼容)',
      installation_method: '86型底盒安装', rated_power: 2, standby_power: 0.5,
      dimensions: '86x86x30mm', weight: '0.18kg',
      params: JSON.stringify({ 屏幕: 'LED段码屏', 感应: '无极调节距离', 灯控: '2路' }),
      specs: 'LED屏幕显示\n无极调节感应距离\n2路灯控\n单零火兼容\n蓝牙Mesh接入米家', packaging: '开关x1、螺丝x2、说明书x1',
      warranty: '2年质保', source: '领普', is_common: 0, platforms: ['米家'],
    },
  ];
  for (const p of panels) addProduct(p);

  // ══════════════════════════════════════════════════════════════
  // 十三、无线开关（3件）
  // ══════════════════════════════════════════════════════════════
  const catWireless = catId('无线开关');

  addProduct({
    name: '小米智能无线开关(双开)', category_id: catWireless, brand_id: bXiaomi, model: 'XMSW-Wireless-2K',
    retail_price: 59, description: '2025款智能无线开关双开版，续航10年，免接线随意放置，蓝牙Mesh 2.0，单击/双击/长按三种触发',
    image_path: generateImage('无线开关', 'switch', '#f5f5f0'),
    communication_protocol: '蓝牙Mesh 2.0', power_supply: 'CR2032纽扣电池',
    installation_method: '粘贴/放置/磁吸', standby_power: 0.0005,
    dimensions: '86x86x12mm', weight: '0.06kg',
    params: JSON.stringify({ 电池: 'CR2032', 续航: '10年', 触发: '单击/双击/长按', 按键数量: '双开' }),
    specs: '续航10年免换电池\n免接线随意放置\n单击/双击/长按\n蓝牙Mesh 2.0\n支持澎湃智联', packaging: '无线开关x1、3M背胶x1、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  addProduct({
    name: '平头熊随意贴无线开关(单开)', category_id: catWireless, brand_id: bPTX, model: 'PTX-AK1-WL',
    retail_price: 58, description: '平头熊单开随意贴，免布线双控，蓝牙Mesh连接，86型超薄设计',
    image_path: generateImage('平头熊随意贴', 'switch', '#fcfcf8'),
    communication_protocol: '蓝牙Mesh', power_supply: 'CR2032纽扣电池',
    installation_method: '粘贴/放置', standby_power: 0.0005,
    dimensions: '86x86x12mm', weight: '0.07kg',
    params: JSON.stringify({ 按键: '单键', 配对: '随意贴/双控' }),
    specs: '免布线随意贴\n蓝牙Mesh连接\n单击/双击触发\n86型超薄', packaging: '随意贴x1、3M背胶x1、说明书x1',
    warranty: '1年质保', source: '平头熊', is_common: 0, platforms: ['米家'],
  });

  addProduct({
    name: '领普随意贴无线开关', category_id: catWireless, brand_id: bLinptech, model: 'LP-WL-1K',
    retail_price: 49, description: '领普无线随意贴，蓝牙Mesh连接，免布线双控，搭配领普开关使用',
    image_path: generateImage('领普随意贴', 'switch', '#fafaf6'),
    communication_protocol: '蓝牙Mesh', power_supply: 'CR2032纽扣电池',
    installation_method: '粘贴/放置', standby_power: 0.0005,
    dimensions: '86x86x11mm', weight: '0.06kg',
    params: JSON.stringify({ 按键: '单键', 配对: '领普开关/双控' }),
    specs: '免布线随意贴\n蓝牙Mesh连接\n搭配领普开关双控\n超薄11mm', packaging: '随意贴x1、3M背胶x1、说明书x1',
    warranty: '1年质保', source: '领普', is_common: 0, platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 十四、其他产品（4件）
  // ══════════════════════════════════════════════════════════════
  const catBulb = catId('智能灯泡');
  const catStrip = catId('智能灯带');
  const catLock = catId('智能门锁');
  const catCamera = catId('智能摄像头');

  addProduct({
    name: '小米智能灯泡 Mesh蓝牙版', category_id: catBulb, brand_id: bXiaomi, model: 'XMBulb-Mesh-E27',
    retail_price: 29, description: 'E27标准螺口，8.5W/800lm，2700K-6500K色温无极调节，蓝牙Mesh接入米家，即拧即用',
    image_path: generateImage('智能灯泡', 'light', '#ffebb5'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz E27螺口',
    installation_method: 'E27螺口即拧即用', rated_power: 8.5, standby_power: 0.3,
    dimensions: 'Φ60x120mm', weight: '0.08kg',
    params: JSON.stringify({ 螺口: 'E27', 功率: '8.5W', 亮度: '800lm', 色温: '2700K-6500K', 显指: 'Ra>90' }),
    specs: 'E27标准螺口\n2700K-6500K无极色温\n800lm亮度\nRa>90高显指\n蓝牙Mesh接入米家', packaging: '灯泡x1、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 1, platforms: ['米家'],
  });

  addProduct({
    name: 'Yeelight智能灯泡 Color E27', category_id: catBulb, brand_id: brandId('Yeelight'), model: 'YLDP13YL',
    retail_price: 79, description: '1600万色全彩智能灯泡，E27螺口，9W/850lm，WiFi直连，支持Apple HomeKit和米家',
    image_path: generateImage('Yeelight彩光灯泡', 'light', '#e8f4ff'),
    communication_protocol: 'WiFi 2.4G', power_supply: '220V~/50Hz E27螺口',
    installation_method: 'E27螺口即拧即用', rated_power: 9, standby_power: 0.5,
    dimensions: 'Φ60x118mm', weight: '0.1kg',
    params: JSON.stringify({ 色彩: '1600万色RGB', 亮度: '850lm', 色温: '1700K-6500K', 显指: 'Ra>80', 协议: 'WiFi直连' }),
    specs: '1600万全彩RGB\n1700K-6500K色温\n850lm亮度\nWiFi直连免网关\nApple HomeKit+米家', packaging: '灯泡x1、说明书x1',
    warranty: '2年质保', source: 'Yeelight', is_common: 0, platforms: ['米家', 'Apple HomeKit', 'Google Home', 'Amazon Alexa'],
  });

  addProduct({
    name: '小米米家智能灯带 2m基础包', category_id: catStrip, brand_id: bXiaomi, model: 'XMLightStrip-2M',
    retail_price: 99, description: 'RGB彩光灯带，2米基础包最长可延5米，1600万色，音乐律动，支持小米澎湃智联',
    image_path: generateImage('智能灯带', 'light', '#ffe8f0'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz(控制器)',
    installation_method: '粘贴安装', rated_power: 10, standby_power: 0.5,
    dimensions: '2000x10x2.5mm(灯带) + 80x30x20mm(控制器)', weight: '0.2kg',
    params: JSON.stringify({ 长度: '2米(最长5米)', 色彩: '1600万色', 特色: '音乐律动', 防水: 'IP44' }),
    specs: '1600万色RGB\n音乐律动效果\n2米基础包可延长\n3M背胶粘贴安装\n蓝牙Mesh接入米家', packaging: '灯带2米x1、控制器x1、电源适配器x1、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家'],
  });

  addProduct({
    name: '小米智能摄像头 C500双摄版', category_id: catCamera, brand_id: bXiaomi, model: 'C500',
    retail_price: 299, description: '500万像素双摄(广角+长焦)，3K画质，AI人形/宠物/车辆检测，全彩夜视，双向语音，MicroSD+云端存储',
    image_path: generateImage('摄像头C500', 'camera'),
    communication_protocol: 'WiFi 2.4G+5G', power_supply: '5V/2A Micro-USB',
    installation_method: '桌面/壁挂/吊装', rated_power: 5, standby_power: 2,
    dimensions: '80x80x110mm', weight: '0.25kg',
    params: JSON.stringify({ 像素: '500万(3K)', 镜头: '双摄广角+长焦', 夜视: '全彩红外', AI: '人形/宠物/车辆检测', 存储: 'MicroSD+云端' }),
    specs: '500万3K双摄\n广角+长焦双镜头\nAI人形/宠物/车辆检测\n全彩夜视\n双向语音通话\nMicroSD+云端双存储', packaging: '摄像头x1、电源适配器x1、Micro-USB线x1、安装支架x1、螺丝x3、说明书x1',
    warranty: '1年质保', source: '小米', is_common: 0, platforms: ['米家', 'Google Home', 'Amazon Alexa'],
  });

  // ══════════════════════════════════════════════════════════════
  // 十五、照明灯具（筒灯/射灯/磁吸轨道灯）
  // ══════════════════════════════════════════════════════════════
  const catDownlight = catId('筒灯');
  const catSpotlight = catId('射灯');
  const catTrackLight = catId('磁吸轨道灯');
  const bYeelight = brandId('Yeelight');

  addProduct({
    name: '小米筒灯 蓝牙Mesh版', category_id: catDownlight, brand_id: bXiaomi, model: 'XMDL-Mesh-7W',
    retail_price: 59, description: '7W/450lm，4000K暖白自然光，Ra>90高显指，蓝牙Mesh接入米家，75mm开孔，适合吊顶嵌入式安装',
    image_path: generateImage('小米筒灯', 'light', '#fff8e8'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '嵌入式安装(吊顶开孔)', rated_power: 7, standby_power: 0.3,
    dimensions: 'Φ90x55mm(灯体) 开孔75mm', weight: '0.12kg',
    blueprint_plan: '预留直径75mm开孔，深度≥60mm，吊顶内预留220V电源线',
    wiring_plan: '预留三芯护套线(RVV 3x0.75mm²)，火线/零线/地线各一',
    params: JSON.stringify({ 功率: '7W', 亮度: '450lm', 色温: '4000K', 显指: 'Ra>90', 开孔: '75mm', 光束角: '90°' }),
    specs: '7W/450lm暖白自然光\nRa>90高显指\n4000K舒适色温\n蓝牙Mesh接入米家\n75mm标准开孔\nIP44防潮', packaging: '筒灯x1、说明书x1',
    warranty: '2年质保', source: '小米', is_common: 0, platforms: ['米家'],
  });

  addProduct({
    name: 'Yeelight智能筒灯 C1', category_id: catDownlight, brand_id: bYeelight, model: 'YLDL-C1',
    retail_price: 89, description: '9W/600lm，1600万色RGB+色温无极调节，Ra>90，蓝牙Mesh，75mm开孔，支持Apple HomeKit',
    image_path: generateImage('Yeelight筒灯C1', 'light', '#e8f0ff'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '嵌入式安装(吊顶开孔)', rated_power: 9, standby_power: 0.3,
    dimensions: 'Φ90x55mm(灯体) 开孔75mm', weight: '0.13kg',
    blueprint_plan: '预留直径75mm开孔，深度≥60mm，吊顶内预留220V电源线，多灯并联建议每路不超过8盏',
    wiring_plan: '预留三芯护套线(RVV 3x0.75mm²)，多灯并联时主线选用2.5mm²',
    params: JSON.stringify({ 功率: '9W', 亮度: '600lm', 色温: '2700K-6500K', 色彩: '1600万色RGB', 显指: 'Ra>90', 开孔: '75mm' }),
    specs: '9W/600lm高亮度\n1600万色RGB全彩\n2700K-6500K无极色温\nRa>90高显指\nApple HomeKit+米家双平台\n75mm标准开孔', packaging: '筒灯x1、说明书x1',
    warranty: '2年质保', source: 'Yeelight', is_common: 0, platforms: ['米家', 'Apple HomeKit'],
  });

  addProduct({
    name: '小米射灯 蓝牙Mesh版', category_id: catSpotlight, brand_id: bXiaomi, model: 'XMSL-Mesh-5W',
    retail_price: 49, description: '5W/350lm，4000K，Ra>92高显指，24°小光束角聚光，蓝牙Mesh，75mm开孔，适合洗墙/照画/重点照明',
    image_path: generateImage('小米射灯', 'light', '#fffbe6'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz',
    installation_method: '嵌入式安装(吊顶开孔)', rated_power: 5, standby_power: 0.3,
    dimensions: 'Φ90x55mm(灯体) 开孔75mm', weight: '0.11kg',
    blueprint_plan: '预留直径75mm开孔，深度≥55mm，照射面距灯≥30cm，洗墙距离墙面15-30cm',
    wiring_plan: '预留三芯护套线(RVV 3x0.75mm²)',
    params: JSON.stringify({ 功率: '5W', 亮度: '350lm', 色温: '4000K', 显指: 'Ra>92', 光束角: '24°', 开孔: '75mm' }),
    specs: '5W/350lm聚光\n24°小光束角\nRa>92高显指\n4000K中性光\n蓝牙Mesh接入米家\n适合洗墙/照画', packaging: '射灯x1、说明书x1',
    warranty: '2年质保', source: '小米', is_common: 0, platforms: ['米家'],
  });

  addProduct({
    name: '小米磁吸轨道灯 3头套装', category_id: catTrackLight, brand_id: bXiaomi, model: 'XMTL-3Head',
    retail_price: 399, description: '48V低压磁吸轨道系统，3头(泛光灯+格栅灯+射灯各一)，2米轨道，免工具磁吸插拔，蓝牙Mesh接入米家',
    image_path: generateImage('磁吸轨道灯', 'light', '#f0f0f0'),
    communication_protocol: '蓝牙Mesh', power_supply: '220V~/50Hz转48V DC',
    installation_method: '轨道安装(明装/嵌入式)', rated_power: 45, standby_power: 1,
    dimensions: '2000x35x20mm(轨道) 灯具可移动', weight: '2.5kg(套装)',
    blueprint_plan: '预留220V电源出线，轨道长度方向预留≥2100mm空间，明装或嵌入式根据吊顶确定，变压器位置预留检修口',
    wiring_plan: '预留三芯护套线(RVV 3x1.5mm²)从配电箱至变压器位，变压器至轨道用48V专用连接线',
    params: JSON.stringify({ 系统: '48V磁吸低压轨道', 灯头: '泛光灯+格栅灯+射灯', 轨道: '2米', 灯具功率: '15Wx3', 色温: '2700K-6500K' }),
    specs: '48V低压安全磁吸系统\n3灯头组合(泛光+格栅+射灯)\n2米轨道\n免工具磁吸插拔\n2700K-6500K无极色温\n蓝牙Mesh接入米家\n灯具自由移动/增减', packaging: '轨道x2(1mx2)、泛光灯x1、格栅灯x1、射灯x1、变压器x1、说明书x1',
    warranty: '3年质保', source: '小米', is_common: 0, platforms: ['米家'],
  });

  // ══════════════════════════════════════════════════════════════
  // 统计 & 输出
  // ══════════════════════════════════════════════════════════════
  const totalCount = db.prepare('SELECT COUNT(*) as cnt FROM products').get();
  const parentCount = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE parent_id IS NULL').get();
  const variantCount = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE parent_id IS NOT NULL').get();
  const imgCount = db.prepare("SELECT COUNT(*) as cnt FROM products WHERE image_path LIKE '%seed_%'").get();

  console.log('\n✅ 种子数据生成完成！');
  console.log(`  产品总数: ${totalCount.cnt}`);
  console.log(`  父体/独立产品: ${parentCount.cnt}`);
  console.log(`  规格变体(SKU): ${variantCount.cnt}`);
  console.log(`  SVG图片: ${imgCount.cnt}`);
  console.log(`  图片目录: ${UPLOADS_DIR}`);

  db.close();
}

// 运行
try {
  seed();
} catch (e) {
  console.error('❌ 种子脚本执行失败:', e.message);
  console.error(e.stack);
  process.exit(1);
}

