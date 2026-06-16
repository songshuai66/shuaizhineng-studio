const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, '..', '..', process.env.DB_PATH)
  : path.join(__dirname, '..', '..', 'data', 'smarthome.db');

/**
 * 初始化业务数据库（v2 清洁版）
 * 一次性建表，无版本号迁移，无 INSERT / 种子数据。
 * 基于 db-decisions.md 已决策结果 + 旧 init.js 最新表结构。
 *
 * @param {import('better-sqlite3').Database} [db] 可选，传入已有 db 对象；不传则自动打开 DB_PATH
 * @returns {import('better-sqlite3').Database}
 */
function initV2(db) {
  const ownDb = !db;
  if (ownDb) {
    db = new Database(DB_PATH);
  }

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 注册 bjnow() 函数（幂等）
  try {
    db.function('bjnow', () => {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    });
  } catch (_) { /* 已注册，跳过 */ }

  // ============================================================
  //  一、客户模块
  // ============================================================

  // T001 customers — 决策：删8列(source/level/referrer/channel/store/area/appointment_on/appointment_status)，
  //   改1列(business_line→business_category)，改1列(assigned_to→customer_manager_id)。
  //   最终列：17 列 + 3 FK。参考旧 init.js L113-135 + v162-v165 迁移。
  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_no TEXT UNIQUE,
      tenant_id TEXT NOT NULL DEFAULT 'default',
      name TEXT NOT NULL,
      phone TEXT,
      follow_status TEXT DEFAULT '未跟进',
      service_status TEXT,
      customer_manager_id INTEGER,
      last_manager_id INTEGER,
      ext_data TEXT DEFAULT '{}',
      created_by INTEGER,
      community TEXT,
      house_number TEXT,
      address TEXT,
      remark TEXT,
      business_category TEXT DEFAULT '智能整装',
      project_manager_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (customer_manager_id) REFERENCES users(id),
      FOREIGN KEY (project_manager_id) REFERENCES users(id)
    );
  `);

  // T002 customer_logs — 决策：保留不动。参考旧 init.js L137-148。
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      log_type TEXT DEFAULT 'status_change',
      old_status TEXT,
      new_status TEXT NOT NULL,
      remark TEXT,
      created_by INTEGER,
      manager_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // 迁移：customer_logs 新增 manager_id 列（2026-06-14）
  try {
    db.exec('ALTER TABLE customer_logs ADD COLUMN manager_id INTEGER');
  } catch (e) { /* 列已存在则忽略 */ }

  // 迁移：customers 新增 last_manager_id 列（2026-06-14）
  try {
    db.exec('ALTER TABLE customers ADD COLUMN last_manager_id INTEGER');
  } catch (e) { /* 列已存在则忽略 */ }

  // T003 customer_attachments — 决策：保留不动。参考旧 init.js L2964-2977。
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      remark TEXT,
      file_size INTEGER DEFAULT 0,
      mime_type TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
  `);

  // T004 customer_signatures — 决策：新增 contract_id → contracts.id；sign_type 扩展为 acceptance/contract。
  //   参考旧 init.js L584-595 + 决策。
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_signatures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER,
      contract_id INTEGER,
      sign_image TEXT,
      sign_type TEXT DEFAULT 'acceptance',
      status TEXT DEFAULT '待签字',
      signed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (node_id) REFERENCES project_nodes(id),
      FOREIGN KEY (contract_id) REFERENCES contracts(id)
    );
  `);

  // T005 customer_field_configs — 决策：保留不动。参考旧 init.js L86-102 + v164。
  db.exec(`
    CREATE TABLE IF NOT EXISTS customer_field_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      field_key TEXT NOT NULL,
      field_label TEXT NOT NULL,
      field_type TEXT DEFAULT 'text',
      category TEXT DEFAULT 'custom_input',
      section TEXT DEFAULT '拓展信息',
      options TEXT,
      required INTEGER DEFAULT 0,
      visible INTEGER DEFAULT 1,
      is_filterable INTEGER DEFAULT 0,
      filter_options TEXT,
      sort_order INTEGER DEFAULT 0,
      page_config TEXT DEFAULT '{}',
      user_id INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T006 search_field_configs — 决策：删除（不创建）。前端零引用，功能已被 T005 的 is_filterable 替代。

  // 常用索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON customers(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_customers_follow_status ON customers(follow_status);
    CREATE INDEX IF NOT EXISTS idx_customers_customer_manager_id ON customers(customer_manager_id);
    CREATE INDEX IF NOT EXISTS idx_customers_created_by ON customers(created_by);
    CREATE INDEX IF NOT EXISTS idx_customer_logs_customer_id ON customer_logs(customer_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_cfc_field_key_user ON customer_field_configs(field_key, user_id);
  `);

  // ============================================================
  //  二、产品模块
  // ============================================================

  // T007 products — 决策：54列→32列。删22列（barcode/icon_path/cad_icon/show_on_blueprint/device_type/
  //   base_params/blueprint_plan/wiring_plan/is_common/sn_enabled/batch_enabled/measure_unit/extra_fee_stats/
  //   rated_power/standby_power/dimensions/weight/retail_price/market_price/stock/warranty/warranty_months/
  //   warranty_category），保留 32 列。参考旧 init.js L210-263 + v74-v85-v96-v123-v138 迁移。
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      brand_id INTEGER,
      model TEXT,
      unit TEXT DEFAULT '个',
      external_code TEXT,
      cost_price REAL DEFAULT 0,
      sale_price REAL DEFAULT 0,
      description TEXT,
      image_path TEXT,
      image_source TEXT DEFAULT NULL,
      official_price REAL,
      communication_protocol TEXT,
      power_supply TEXT,
      installation_method TEXT,
      internal_barcode TEXT,
      spec_url TEXT,
      params TEXT,
      specs TEXT,
      packaging TEXT,
      source TEXT,
      install_price REAL DEFAULT 0,
      allow_discount INTEGER DEFAULT 1,
      debug_price REAL DEFAULT 0,
      parent_id INTEGER,
      variant_attrs TEXT,
      min_sale_price REAL DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES product_categories(id),
      FOREIGN KEY (brand_id) REFERENCES product_brands(id)
    );
  `);

  // T008 product_categories — 决策：保留不动。参考旧 init.js L150-158。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      icon TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T009 product_brands — 决策：删 agent_level/industry_rank。参考旧 init.js L160-171。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      logo TEXT,
      description TEXT,
      country TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T010 product_images — 决策：保留不动。参考旧 init.js L265-274。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      image_url TEXT NOT NULL,
      image_type TEXT DEFAULT 'gallery',
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );
  `);

  // T011 product_icons — 决策：转型为分类代表图标表。改 category→category_id (FK product_categories)，
  //   删 size/description。参考旧 init.js L276-286 + v125。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_icons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon_url TEXT NOT NULL,
      category_id INTEGER,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES product_categories(id)
    );
  `);

  // T012 product_spec_groups — 决策：保留不动。参考旧 init.js L288-296。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_spec_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      options TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES product_categories(id)
    );
  `);

  // T013 product_warranties — 决策：保留不动。参考旧 init.js L749-758。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_warranties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id),
      warranty_type TEXT NOT NULL,
      warranty_period_months INTEGER,
      warranty_category TEXT,
      supplier_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T014 product_category_links — 决策：删除（不创建）。

  // T015 pairing_configs — 决策：保留不动。参考旧 init.js L366-377 + v154 唯一索引。
  db.exec(`
    CREATE TABLE IF NOT EXISTS pairing_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      paired_product_id INTEGER NOT NULL,
      type TEXT DEFAULT 'replace',
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (paired_product_id) REFERENCES products(id)
    );
  `);

  // ===== 产品模块附加表（未编号） =====

  // platforms — 平台表（v86）。参考旧 init.js L1666-1675。
  db.exec(`
    CREATE TABLE IF NOT EXISTS platforms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon_url TEXT,
      status INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // product_platforms — 产品-平台关联表（v87）。参考旧 init.js L1678-1687。
  db.exec(`
    CREATE TABLE IF NOT EXISTS product_platforms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      platform_id INTEGER NOT NULL,
      UNIQUE(product_id, platform_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE CASCADE
    );
  `);

  // 产品模块索引
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_pairing_configs_name ON pairing_configs(name);
  `);

  // ============================================================
  //  三、方案/设计模块
  // ============================================================

  // T016 designs — 决策：22列→22列（删2+增7，净增5）。
  //   删 file_path/status；增 has_multi_floor；已有迁移列 design_no/design_type/hide_model/
  //   design_view_id/scale_ratio/discount_percent/discount_mode/rooms/room_sort_order。
  //   引用旧 init.js L333-351 v76 重建 + v90-v157 迁移。
  db.exec(`
    CREATE TABLE IF NOT EXISTS designs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      title TEXT NOT NULL,
      address TEXT,
      description TEXT,
      items TEXT,
      total_price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      profit_price REAL DEFAULT 0,
      rooms TEXT DEFAULT '[]',
      room_sort_order TEXT DEFAULT '[]',
      design_no TEXT DEFAULT '',
      design_type TEXT DEFAULT 'quote',
      has_multi_floor INTEGER DEFAULT 0,
      hide_model INTEGER DEFAULT 0,
      design_view_id INTEGER,
      scale_ratio REAL DEFAULT 0,
      discount_percent REAL DEFAULT 100,
      discount_mode TEXT DEFAULT 'unified',
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T017 design_drafts — 决策：6列→4列，删 page_type/design_id。
  //   引用旧 init.js L353-364 + 决策。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      draft_data TEXT NOT NULL DEFAULT '{}',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // T018 design_templates — 决策：13列→10列，删 type/business_line。
  //   引用旧 init.js L317-331 v76 重建 + v144 + 决策。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      items TEXT,
      product_count INTEGER DEFAULT 0,
      total_price REAL DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T019 design_floors — 决策：8列→5列，删 rooms/sort_order/created_at。
  //   引用旧 init.js L2262-2273 v139 + 决策。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_floors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      floor_order INTEGER DEFAULT 0,
      floor_plan_url TEXT DEFAULT '',
      FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE
    );
  `);

  // T020 design_rooms — 决策：删除（不创建）。

  // T021 design_room_zones — 决策：保留不动。参考旧 init.js L2291-2303 v140。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_room_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      floor_id INTEGER REFERENCES design_floors(id) ON DELETE SET NULL,
      room_name TEXT NOT NULL DEFAULT '',
      points TEXT NOT NULL DEFAULT '[]',
      color TEXT NOT NULL DEFAULT '#007AFF',
      opacity REAL NOT NULL DEFAULT 0.15,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T022 design_layer_elements — 决策：新增 floor_id。参考旧 init.js L2325-2335 v142 + 决策。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_layer_elements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
      floor_id INTEGER REFERENCES design_floors(id) ON DELETE SET NULL,
      layer TEXT NOT NULL DEFAULT 'device',
      element_type TEXT NOT NULL DEFAULT '',
      config TEXT NOT NULL DEFAULT '{}',
      device_id INTEGER,
      model_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T023 design_models — 决策：保留不动。参考旧 init.js L2308-2321 v141。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_models (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL DEFAULT '',
      model_type TEXT NOT NULL DEFAULT 'light',
      shape TEXT NOT NULL DEFAULT 'circle',
      params TEXT NOT NULL DEFAULT '{}',
      category_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (category_id) REFERENCES product_categories(id)
    );
  `);

  // T024 design_views — 决策：保留不动。参考旧 init.js L1691-1701 v88 + v153。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_views (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      filter_categories TEXT DEFAULT '[]',
      description TEXT DEFAULT '',
      icon TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT (bjnow())
    );
  `);

  // T025 design_operation_logs — 决策：保留不动。参考旧 init.js L2396-2406 v156。
  db.exec(`
    CREATE TABLE IF NOT EXISTS design_operation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      detail TEXT DEFAULT '',
      created_at TEXT DEFAULT (bjnow())
    );
  `);

  // T026 quotes — 待决策。智能报价表。引用旧 init.js L379-399 v77 重建 + T026。
  db.exec(`
    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      project_id INTEGER,
      design_id INTEGER,
      quote_number TEXT UNIQUE NOT NULL,
      total_price REAL DEFAULT 0,
      discount_amount REAL DEFAULT 0,
      final_amount REAL DEFAULT 0,
      status TEXT DEFAULT '待审核',
      remark TEXT,
      created_by INTEGER,
      approved_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (design_id) REFERENCES designs(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    );
  `);

  // T027 quote_items — 待决策。引用旧 init.js L401-419。
  db.exec(`
    CREATE TABLE IF NOT EXISTS quote_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL,
      product_id INTEGER,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      unit TEXT DEFAULT '个',
      quantity REAL DEFAULT 1,
      unit_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      remark TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  // quote_fees — 待决策。杂费表（运输/安装等）。引用旧 init.js L1704-1714 v89 + v152。
  db.exec(`
    CREATE TABLE IF NOT EXISTS quote_fees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      design_id INTEGER NOT NULL,
      fee_name TEXT NOT NULL,
      fee_type TEXT NOT NULL DEFAULT 'fixed',
      fee_value REAL DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (bjnow()),
      updated_at DATETIME DEFAULT (bjnow()),
      FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE
    );
  `);

  // 方案/设计模块索引
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_designs_customer_id ON designs(customer_id);
    CREATE INDEX IF NOT EXISTS idx_designs_created_by ON designs(created_by);
    CREATE INDEX IF NOT EXISTS idx_designs_design_view_id ON designs(design_view_id);
    CREATE INDEX IF NOT EXISTS idx_designs_design_no ON designs(design_no);
    CREATE INDEX IF NOT EXISTS idx_quotes_design_id ON quotes(design_id);
    CREATE INDEX IF NOT EXISTS idx_design_floors_design_id ON design_floors(design_id);
    CREATE INDEX IF NOT EXISTS idx_design_room_zones_design_id ON design_room_zones(design_id);
    CREATE INDEX IF NOT EXISTS idx_design_layer_elements_design_id ON design_layer_elements(design_id);
    CREATE INDEX IF NOT EXISTS idx_op_logs_design ON design_operation_logs(design_id);
    CREATE INDEX IF NOT EXISTS idx_op_logs_time ON design_operation_logs(created_at);
  `);

  // ============================================================
  //  四、装修报价模块（独立系统，待决策）
  // ============================================================

  // T028 renovation_packages — 待决策。引用旧 init.js L1865-1881 v102 + v121。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price_per_sqm REAL DEFAULT 0,
      min_area REAL DEFAULT 0,
      style TEXT,
      duration_days INTEGER,
      material_specs TEXT DEFAULT '[]',
      auxiliary_materials TEXT DEFAULT '[]',
      craft_description TEXT,
      excludes TEXT,
      status INTEGER DEFAULT 1,
      template_items TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T029 renovation_package_upgrades — 待决策。引用旧 init.js L1883-1894 v103。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_package_upgrades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_id INTEGER NOT NULL REFERENCES renovation_packages(id) ON DELETE CASCADE,
      item_name TEXT NOT NULL,
      target_category TEXT,
      description TEXT,
      material_surcharge REAL DEFAULT 0,
      labor_surcharge REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T030 renovation_quotes — 待决策。引用旧 init.js L1826-1841 v100。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      customer_id INTEGER,
      mode TEXT NOT NULL DEFAULT '半包',
      package_id INTEGER,
      name TEXT,
      area REAL DEFAULT 0,
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT '草稿',
      remark TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T031 renovation_quote_items — 待决策。引用旧 init.js L1843-1863 v101 + v136。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_quote_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL REFERENCES renovation_quotes(id) ON DELETE CASCADE,
      category TEXT,
      sort_order INTEGER DEFAULT 0,
      name TEXT NOT NULL,
      unit TEXT DEFAULT '项',
      quantity REAL DEFAULT 1,
      material_unit_price REAL DEFAULT 0,
      labor_unit_price REAL DEFAULT 0,
      material_brand_model TEXT,
      craft_requirement TEXT,
      is_material INTEGER DEFAULT 0,
      is_unlimited INTEGER DEFAULT 0,
      limit_quantity REAL,
      upgrade_id INTEGER,
      room_id INTEGER DEFAULT NULL,
      spec_name TEXT DEFAULT '',
      sale_unit_price REAL DEFAULT 0,
      cost_unit_price REAL DEFAULT 0,
      calc_method TEXT DEFAULT 'manual',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T032 renovation_rooms — 待决策。引用旧 init.js L2153-2165 v130。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL REFERENCES renovation_quotes(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      ground_area REAL DEFAULT 0,
      wall_area REAL DEFAULT 0,
      ceiling_area REAL DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T033 renovation_fee_items — 待决策。引用旧 init.js L1896-1906 v104。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_fee_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER NOT NULL REFERENCES renovation_quotes(id) ON DELETE CASCADE,
      fee_name TEXT NOT NULL,
      fee_type TEXT DEFAULT 'fixed',
      fee_value REAL DEFAULT 0,
      applies_to TEXT DEFAULT '总计',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T034 renovation_materials — 待决策。引用旧 init.js L1908-1923 v105。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      brand TEXT,
      model TEXT,
      spec TEXT,
      unit TEXT DEFAULT '㎡',
      unit_price REAL DEFAULT 0,
      is_main_material INTEGER DEFAULT 1,
      status INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T035 renovation_quote_templates — 待决策。引用旧 init.js L2168-2179 v131。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_quote_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT DEFAULT '',
      name TEXT NOT NULL,
      unit TEXT DEFAULT '㎡',
      calc_method TEXT DEFAULT 'manual',
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T036 renovation_template_specs — 待决策。引用旧 init.js L2182-2192 v132。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_template_specs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      template_id INTEGER NOT NULL REFERENCES renovation_quote_templates(id) ON DELETE CASCADE,
      spec_name TEXT DEFAULT '',
      sale_price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T037 renovation_plans — 待决策。引用旧 init.js L2195-2205 v133。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id),
      quote_id INTEGER REFERENCES renovation_quotes(id),
      area REAL DEFAULT 0,
      status TEXT DEFAULT '设计中',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T038 renovation_plan_drawings — 待决策。引用旧 init.js L2208-2218 v134。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_plan_drawings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER NOT NULL REFERENCES renovation_plans(id) ON DELETE CASCADE,
      drawing_type TEXT NOT NULL,
      file_name TEXT DEFAULT '',
      file_path TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T039 renovation_settings — 待决策。引用旧 init.js L2222-2233 v135。
  db.exec(`
    CREATE TABLE IF NOT EXISTS renovation_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT DEFAULT '',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ============================================================
  //  五、项目管理
  // ============================================================

  // T040 projects — 待决策。引用旧 init.js L473-502 v75 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      name TEXT NOT NULL,
      project_no TEXT UNIQUE,
      category_id INTEGER,
      category_type TEXT DEFAULT '装修项目',
      description TEXT,
      address TEXT,
      status TEXT DEFAULT '待启动',
      contract_price REAL DEFAULT 0,
      total_cost REAL DEFAULT 0,
      profit_price REAL DEFAULT 0,
      design_price REAL DEFAULT 0,
      construction_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      start_on DATE,
      expected_end_on DATE,
      end_on DATE,
      manager_id INTEGER,
      designer_id INTEGER,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (category_id) REFERENCES project_categories(id),
      FOREIGN KEY (manager_id) REFERENCES users(id),
      FOREIGN KEY (designer_id) REFERENCES users(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T041 project_nodes — 待决策。引用旧 init.js L504-527 v79 最终重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      status TEXT DEFAULT '未开始',
      estimated_days INTEGER DEFAULT 0,
      start_on DATE,
      end_on DATE,
      is_inspection_needed INTEGER DEFAULT 0,
      is_acceptance_needed INTEGER DEFAULT 0,
      is_signature_needed INTEGER DEFAULT 0,
      estimated_labor_cost REAL DEFAULT 0,
      estimated_material_cost REAL DEFAULT 0,
      actual_labor_cost REAL DEFAULT 0,
      actual_material_cost REAL DEFAULT 0,
      remark TEXT,
      triggers_project_start INTEGER DEFAULT 0,
      triggers_project_finish INTEGER DEFAULT 0,
      triggers_project_acceptance INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);

  // T042 project_categories — 决策：保留+扩展（直接挂节点，合并 T043+T044）。
  //   参考旧 init.js L421-429。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T043 construction_templates — 决策：删除（不创建）。

  // T044 category_nodes — 决策：改名（原 template_nodes），template_id → category_id，
  //   FK 指向 project_categories。参考旧 init.js L431-447 v79 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS category_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      estimated_days INTEGER DEFAULT 0,
      is_inspection_needed INTEGER DEFAULT 0,
      is_acceptance_needed INTEGER DEFAULT 0,
      is_signature_needed INTEGER DEFAULT 0,
      estimated_labor_cost REAL DEFAULT 0,
      estimated_material_cost REAL DEFAULT 0,
      triggers_project_start INTEGER DEFAULT 0,
      triggers_project_finish INTEGER DEFAULT 0,
      triggers_project_acceptance INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES project_categories(id) ON DELETE CASCADE
    );
  `);

  // T045 project_expenses — 待决策。引用旧 init.js L529-551 v78 重建 + v81。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER,
      expense_category TEXT NOT NULL,
      expense_name TEXT NOT NULL,
      unit_price REAL DEFAULT 0,
      quantity REAL DEFAULT 1,
      amount REAL DEFAULT 0,
      expense_on DATE,
      vouchers TEXT,
      remark TEXT,
      approval_status TEXT DEFAULT '待审批',
      payment_status TEXT DEFAULT '未支付',
      approved_by INTEGER,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (node_id) REFERENCES project_nodes(id),
      FOREIGN KEY (approved_by) REFERENCES users(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T046 project_inspections — 待决策。引用旧 init.js L553-566。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER,
      template_id INTEGER,
      result TEXT,
      issues TEXT,
      photos TEXT,
      inspector_id INTEGER,
      inspected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (node_id) REFERENCES project_nodes(id),
      FOREIGN KEY (inspector_id) REFERENCES users(id)
    );
  `);

  // T047 project_acceptances — 待决策。引用旧 init.js L568-582。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_acceptances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER,
      status TEXT DEFAULT '待验收',
      result TEXT,
      opinion TEXT,
      photos TEXT,
      acceptor_id INTEGER,
      accepted_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (node_id) REFERENCES project_nodes(id),
      FOREIGN KEY (acceptor_id) REFERENCES users(id)
    );
  `);

  // T048 project_todos — 待决策。引用旧 init.js L1924-1941 v106。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT '施工',
      priority TEXT NOT NULL DEFAULT 'normal',
      source TEXT NOT NULL DEFAULT 'manual',
      node_id INTEGER,
      assigned_to INTEGER,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      remark TEXT,
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T049 project_requirements — 待决策。引用旧 init.js L1942-1953 v107。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_requirements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      raised_by TEXT,
      status TEXT DEFAULT 'pending',
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T050 project_node_files — 待决策。引用旧 init.js L1954-1967 v108。
  db.exec(`
    CREATE TABLE IF NOT EXISTS project_node_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT DEFAULT 'image',
      file_size INTEGER,
      remark TEXT,
      uploaded_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T051 inspection_templates — 待决策。引用旧 init.js L449-459 + v29-v33。
  db.exec(`
    CREATE TABLE IF NOT EXISTS inspection_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      items TEXT,
      node_ids TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T052 acceptance_templates — 待决策。引用旧 init.js L461-471 + v30-v34。
  db.exec(`
    CREATE TABLE IF NOT EXISTS acceptance_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      items TEXT,
      node_ids TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T053 inspection_photos — 待决策。巡检照片表。引用旧 init.js L3004-3017。
  db.exec(`
    CREATE TABLE IF NOT EXISTS inspection_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inspection_id INTEGER NOT NULL,
      file_name TEXT,
      file_path TEXT,
      file_size INTEGER,
      mime_type TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (inspection_id) REFERENCES project_inspections(id)
    );
  `);

  // ============================================================
  //  六、合同模块
  // ============================================================

  // T054 contracts — 待决策。引用旧 init.js L793-814 + v99。
  db.exec(`
    CREATE TABLE IF NOT EXISTS contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_no TEXT UNIQUE NOT NULL,
      template_id INTEGER,
      project_id INTEGER,
      customer_id INTEGER,
      title TEXT NOT NULL,
      content TEXT,
      amount REAL DEFAULT 0,
      status TEXT DEFAULT '待签署',
      seal_id INTEGER,
      business_line TEXT DEFAULT '智能整装',
      contract_type TEXT,
      sign_date TEXT,
      expire_date TEXT,
      remark TEXT,
      signed_by_customer DATETIME,
      signed_by_company DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (template_id) REFERENCES contract_templates(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (seal_id) REFERENCES contract_seals(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );
  `);

  // T055 contract_templates — 待决策。引用旧 init.js L783-792 + v99。
  db.exec(`
    CREATE TABLE IF NOT EXISTS contract_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      content TEXT NOT NULL,
      variables TEXT,
      type TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T056 contract_seals — 待决策。引用旧 init.js L774-781。
  db.exec(`
    CREATE TABLE IF NOT EXISTS contract_seals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      image_path TEXT NOT NULL,
      authorized_users TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T057 contract_settings — 待决策。引用旧 init.js L2245-2254 v137。
  db.exec(`
    CREATE TABLE IF NOT EXISTS contract_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT DEFAULT '',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ============================================================
  //  七、服务/售后
  // ============================================================

  // T058 service_tickets — 待决策。引用旧 init.js L691-710 + v96。
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_no TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      project_id INTEGER,
      title TEXT NOT NULL,
      category TEXT,
      priority TEXT DEFAULT '普通',
      status TEXT DEFAULT '待分配',
      description TEXT,
      assigned_to INTEGER,
      creator_id INTEGER,
      business_line TEXT DEFAULT '智能整装',
      service_type TEXT DEFAULT 'debugging',
      is_under_warranty INTEGER DEFAULT 0,
      warranty_source TEXT,
      warranty_expiry TEXT,
      free_visit_used INTEGER DEFAULT 0,
      visit_fee REAL DEFAULT 0,
      service_fee REAL DEFAULT 0,
      parts_fee REAL DEFAULT 0,
      logistics_fee REAL DEFAULT 0,
      total_fee REAL DEFAULT 0,
      fee_decision TEXT,
      supplier_id INTEGER,
      replacement_product_id INTEGER,
      has_installation INTEGER DEFAULT 0,
      tracking_number TEXT,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (assigned_to) REFERENCES users(id),
      FOREIGN KEY (creator_id) REFERENCES users(id)
    );
  `);

  // T059 service_templates — 待决策。引用旧 init.js L712-723 + v66。
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT,
      description TEXT,
      items TEXT,
      estimated_hours REAL DEFAULT 0,
      business_line TEXT DEFAULT '智能整装',
      prompt_template TEXT DEFAULT '',
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T060 service_status_templates — 待决策。引用旧 init.js L725-736 + v16-v19 + v67。
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_status_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_line TEXT NOT NULL,
      parent_type TEXT DEFAULT 'business_line',
      node_name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      color TEXT DEFAULT '',
      status INTEGER DEFAULT 1,
      visible INTEGER DEFAULT 1,
      required INTEGER DEFAULT 0,
      prompt_template TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T061 service_fee_config — 待决策。引用旧 init.js L738-747。
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_fee_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id TEXT DEFAULT 'default',
      config_key TEXT NOT NULL,
      config_value TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(tenant_id, config_key)
    );
  `);

  // ============================================================
  //  八、财务模块
  // ============================================================

  // T062 finance_accounts — 待决策。引用旧 init.js L816-824。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      account_type TEXT DEFAULT 'bank',
      account_no TEXT,
      balance REAL DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T063 finance_transactions — 待决策。引用旧 init.js L826-844 v78 重建 + v109-v115。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_no TEXT UNIQUE NOT NULL,
      account_id INTEGER NOT NULL,
      project_id INTEGER,
      type TEXT NOT NULL,
      category TEXT,
      amount REAL NOT NULL,
      balance_after REAL,
      reference_type TEXT,
      reference_id INTEGER,
      reference_no TEXT,
      counterparty TEXT,
      invoice_id INTEGER,
      approval_status TEXT DEFAULT 'auto',
      vouchers TEXT,
      remark TEXT,
      operator_id INTEGER,
      transaction_on DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT,
      FOREIGN KEY (account_id) REFERENCES finance_accounts(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );
  `);

  // T064 daily_transactions — 待决策。引用旧 init.js L846-858 v78 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      category TEXT,
      amount REAL NOT NULL,
      description TEXT,
      vouchers TEXT,
      operator_id INTEGER,
      transaction_on DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );
  `);

  // T065 finance_ar_ap — 待决策。引用旧 init.js L1990-2008 v116。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_ar_ap (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      project_id INTEGER,
      customer_id INTEGER,
      supplier_id INTEGER,
      reference_type TEXT,
      reference_id INTEGER,
      reference_no TEXT,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      due_date TEXT,
      status TEXT DEFAULT 'pending',
      remark TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T066 finance_invoices — 待决策。引用旧 init.js L2009-2030 v117。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_type TEXT NOT NULL,
      invoice_no TEXT,
      invoice_category TEXT,
      customer_id INTEGER,
      supplier_id INTEGER,
      project_id INTEGER,
      amount REAL NOT NULL,
      tax_amount REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      invoice_date TEXT,
      status TEXT DEFAULT 'draft',
      ar_ap_id INTEGER,
      file_path TEXT,
      remark TEXT,
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T067 finance_budgets — 待决策。引用旧 init.js L2031-2044 v118。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER,
      department_id INTEGER,
      year INTEGER NOT NULL,
      month INTEGER,
      category TEXT,
      budget_amount REAL NOT NULL,
      actual_amount REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T068 finance_voucher_templates — 待决策。引用旧 init.js L2045-2055 v119。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_voucher_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_key TEXT UNIQUE NOT NULL,
      event_name TEXT NOT NULL,
      direction TEXT NOT NULL,
      category TEXT NOT NULL,
      summary_template TEXT,
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T069 finance_reconciliation — 待决策。引用旧 init.js L2064-2082 v120。
  db.exec(`
    CREATE TABLE IF NOT EXISTS finance_reconciliation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      supplier_id INTEGER,
      statement_balance REAL,
      system_balance REAL,
      difference REAL,
      period_start TEXT,
      period_end TEXT,
      status TEXT DEFAULT 'pending',
      matched_items TEXT,
      unmatched_items TEXT,
      remark TEXT,
      created_by INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ============================================================
  //  九、库存/采购
  // ============================================================

  // T070 warehouses — 待决策。引用旧 init.js L597-606。
  db.exec(`
    CREATE TABLE IF NOT EXISTS warehouses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      address TEXT,
      manager_id INTEGER,
      remark TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (manager_id) REFERENCES users(id)
    );
  `);

  // T071 inventory — 待决策。引用旧 init.js L608-618。
  db.exec(`
    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      warehouse_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 0,
      locked_quantity INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(product_id, warehouse_id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
    );
  `);

  // T072 stock_movements — 待决策。引用旧 init.js L620-640 v77 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      movement_no TEXT UNIQUE NOT NULL,
      movement_type TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      warehouse_id INTEGER NOT NULL,
      target_warehouse_id INTEGER,
      quantity INTEGER NOT NULL,
      unit_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      reference_type TEXT,
      reference_id INTEGER,
      project_id INTEGER,
      operator_id INTEGER,
      remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
      FOREIGN KEY (target_warehouse_id) REFERENCES warehouses(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );
  `);

  // T073 suppliers — 待决策。引用旧 init.js L642-654 + v65。
  db.exec(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT,
      phone TEXT,
      address TEXT,
      products TEXT,
      settlement_type TEXT DEFAULT '月结',
      prompt_template TEXT DEFAULT '',
      remark TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T074 purchase_orders — 待决策。引用旧 init.js L656-673 v77 重建 + v93 + v129。
  db.exec(`
    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      supplier_id INTEGER,
      project_id INTEGER,
      type TEXT DEFAULT '普通采购',
      status TEXT DEFAULT '待审批',
      total_price REAL DEFAULT 0,
      receipt_type TEXT DEFAULT 'warehouse',
      warehouse_id INTEGER REFERENCES warehouses(id),
      remark TEXT,
      created_by INTEGER,
      approved_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    );
  `);

  // T075 purchase_order_items — 待决策。引用旧 init.js L675-689 + v129。
  db.exec(`
    CREATE TABLE IF NOT EXISTS purchase_order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      name TEXT NOT NULL,
      brand TEXT,
      model TEXT,
      unit TEXT DEFAULT '个',
      quantity REAL DEFAULT 1,
      unit_price REAL DEFAULT 0,
      total_price REAL DEFAULT 0,
      received_quantity INTEGER DEFAULT 0,
      remark TEXT,
      FOREIGN KEY (order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  // ===== 库存/采购附加表（未编号） =====

  // supplier_quotations — 供应商报价表（v92/v95）。引用旧 init.js L1727-1741。
  db.exec(`
    CREATE TABLE IF NOT EXISTS supplier_quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      unit_price REAL DEFAULT 0,
      quoted_date TEXT,
      remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(supplier_id, product_id),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
  `);

  // ============================================================
  //  十、用户/权限/组织
  // ============================================================

  // T076 users — 待决策。引用旧 init.js L31-49 v80 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      display_name TEXT,
      phone TEXT,
      department TEXT DEFAULT '',
      role TEXT DEFAULT 'user',
      role_id INTEGER,
      avatar TEXT,
      wx_openid TEXT UNIQUE,
      wx_unionid TEXT UNIQUE,
      wx_nickname TEXT,
      wx_avatar TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T077 roles — 待决策。引用旧 init.js L51-65 v161 重建（UNIQUE(name, is_template)）。
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      is_template INTEGER DEFAULT 0,
      permissions TEXT DEFAULT '[]',
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      data_scope TEXT DEFAULT 'self',
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      prompt_template TEXT DEFAULT '',
      is_system INTEGER DEFAULT 0,
      UNIQUE(name, is_template)
    );
  `);

  // T078 user_roles — 待决策。引用旧 init.js L67-74。
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      role_id INTEGER NOT NULL,
      UNIQUE(user_id, role_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    );
  `);

  // T079 departments — 待决策。引用旧 init.js L861-872。
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER DEFAULT NULL REFERENCES departments(id),
      sort_order INTEGER DEFAULT 0,
      description TEXT DEFAULT '',
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_departments_name ON departments(name);
  `);

  // T080 permission_defs — 待决策。引用旧 init.js L881-892。
  db.exec(`
    CREATE TABLE IF NOT EXISTS permission_defs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      permission_code TEXT UNIQUE NOT NULL,
      page_key TEXT NOT NULL,
      button_key TEXT,
      module_key TEXT NOT NULL,
      description TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1
    );
  `);

  // T081 field_role_permissions — 待决策。引用旧 init.js L767-772 v80 重建。
  db.exec(`
    CREATE TABLE IF NOT EXISTS field_role_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      field_key TEXT NOT NULL,
      name TEXT NOT NULL,
      UNIQUE(field_key, name)
    );
  `);

  // T082 subscriptions — 待决策。引用旧 init.js L174-183 + v69-v70。
  db.exec(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id TEXT NOT NULL UNIQUE,
      tier TEXT NOT NULL DEFAULT 'personal',
      max_users INTEGER DEFAULT 1,
      status TEXT DEFAULT 'active',
      started_at TEXT,
      expires_at TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T083 license_keys — 待决策。引用旧 init.js L185-196。
  db.exec(`
    CREATE TABLE IF NOT EXISTS license_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key_hash TEXT NOT NULL UNIQUE,
      tier TEXT NOT NULL,
      max_users INTEGER DEFAULT 5,
      duration_days INTEGER DEFAULT 365,
      status TEXT DEFAULT 'unused',
      activated_by TEXT,
      activated_at TEXT,
      expires_at TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T084 feature_flags — 待决策。引用旧 init.js L198-208。
  db.exec(`
    CREATE TABLE IF NOT EXISTS feature_flags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id TEXT NOT NULL,
      module_key TEXT NOT NULL,
      enabled INTEGER DEFAULT 1,
      source TEXT DEFAULT 'tier_default',
      updated_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(tenant_id, module_key)
    );
  `);

  // ============================================================
  //  十一、字典/配置/其他
  // ============================================================

  // T085 dictionaries — 待决策。引用旧 init.js L76-84。
  db.exec(`
    CREATE TABLE IF NOT EXISTS dictionaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T086 status_category_configs — 待决策。引用旧 init.js L760-765。
  db.exec(`
    CREATE TABLE IF NOT EXISTS status_category_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_type TEXT UNIQUE NOT NULL,
      visible INTEGER DEFAULT 1,
      required INTEGER DEFAULT 0
    );
  `);

  // T087 ai_config — 待决策。引用旧 init.js L298-307。
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      api_endpoint TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
      api_key TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT 'gpt-4',
      is_active INTEGER DEFAULT 0,
      prompt_template TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T088 ai_match_samples — 待决策。引用旧 init.js L309-315。
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_match_samples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_url TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T089 export_images — 待决策。引用旧 init.js L2119-2128 v126。
  db.exec(`
    CREATE TABLE IF NOT EXISTS export_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      category TEXT DEFAULT '其他',
      width INTEGER DEFAULT 0,
      height INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      sort_order INTEGER DEFAULT 0
    );
  `);

  // T090 export_templates — 待决策。引用旧 init.js L2129-2139 v126。
  db.exec(`
    CREATE TABLE IF NOT EXISTS export_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      group_mode TEXT DEFAULT 'room',
      is_default INTEGER DEFAULT 0,
      config TEXT NOT NULL DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      sort_order INTEGER DEFAULT 0
    );
  `);

  // T091 scrape_history — 待决策。引用旧 init.js L2985-2996。
  db.exec(`
    CREATE TABLE IF NOT EXISTS scrape_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL,
      platform TEXT,
      product_name TEXT,
      status TEXT DEFAULT 'done',
      result TEXT,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // T092 schema_migrations — 待决策。保留空表，不做迁移版本记录。
  //   引用旧 init.js L875-879。
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ============================================================
  //  种子数据区
  // ============================================================

  // -- 项目类别（5 个默认类别 + 节点）--
  const OLD_CATEGORY_NAMES = ['装修项目', '全屋智能项目'];
  const oldCatExists = db.prepare(
    'SELECT COUNT(*) as cnt FROM project_categories WHERE name IN (?, ?)'
  ).get(...OLD_CATEGORY_NAMES);
  if (oldCatExists && oldCatExists.cnt > 0) {
    // 迁移：删除旧类别名称，替换为新 5 类别
    db.prepare('DELETE FROM category_nodes WHERE category_id IN (SELECT id FROM project_categories WHERE name IN (?, ?))').run(...OLD_CATEGORY_NAMES);
    db.prepare('DELETE FROM project_categories WHERE name IN (?, ?)').run(...OLD_CATEGORY_NAMES);
    console.log('[Seed v2] Migrated: removed old project categories');
  }

  const catCount = db.prepare('SELECT COUNT(*) as cnt FROM project_categories').get();
  if (catCount.cnt === 0) {
    const insertCat = db.prepare(
      'INSERT INTO project_categories (name, code, description, sort_order) VALUES (?, ?, ?, ?)'
    );
    insertCat.run('智能整装',     'full_smart',     '含装修+智能硬件全流程', 1);
    insertCat.run('标准装修',     'standard',       '标准装修15节点流程（不含智能硬件）', 2);
    insertCat.run('全屋智能',     'smart_home',     '纯智能家居集成，轻量施工+智能安装', 3);
    insertCat.run('智能方案设计', 'smart_design',   '纯设计服务，远程交付', 4);
    insertCat.run('智能硬件',     'smart_hardware', '智能硬件采购发货签收', 5);
    console.log('[Seed v2] Default project categories created (5 categories)');
  }

  const cnCount = db.prepare('SELECT COUNT(*) as cnt FROM category_nodes').get();
  if (cnCount.cnt === 0) {
    const categories = db.prepare('SELECT id, name FROM project_categories WHERE status = 1').all();
    const catMap = {};
    for (const c of categories) catMap[c.name] = c.id;

    const insertNode = db.prepare(
      `INSERT INTO category_nodes (category_id, name, sort_order, estimated_days,
        is_inspection_needed, is_acceptance_needed, is_signature_needed,
        estimated_labor_cost, estimated_material_cost,
        triggers_project_start, triggers_project_finish, triggers_project_acceptance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const SEED_NODES = {
      '智能整装': [
        ['需求对接', 1, 3, 0, 0, 1, 1500, 0, 1, 0, 0],
        ['方案设计', 2, 5, 0, 1, 1, 3000, 0, 0, 0, 0],
        ['成品保护', 3, 2, 1, 0, 0, 1000, 2000, 0, 0, 0],
        ['现场交底', 4, 2, 0, 0, 1, 1500, 0, 0, 0, 0],
        ['拆除改造', 5, 5, 1, 1, 0, 5000, 3000, 0, 0, 0],
        ['地暖施工', 6, 5, 1, 1, 0, 4000, 8000, 0, 0, 0],
        ['水电施工', 7, 10, 1, 1, 1, 8000, 15000, 0, 0, 0],
        ['防水施工', 8, 5, 1, 1, 1, 3000, 5000, 0, 0, 0],
        ['吊顶施工', 9, 7, 1, 1, 0, 5000, 8000, 0, 0, 0],
        ['瓦工施工', 10, 10, 1, 1, 0, 8000, 12000, 0, 0, 0],
        ['油工施工', 11, 7, 1, 0, 0, 6000, 8000, 0, 0, 0],
        ['定制安装', 12, 10, 1, 1, 0, 6000, 25000, 0, 0, 0],
        ['智能硬件采购', 13, 5, 0, 0, 0, 2000, 20000, 0, 0, 0],
        ['智能硬件安装', 14, 5, 1, 1, 1, 4000, 15000, 0, 0, 0],
        ['全屋保洁', 15, 2, 1, 0, 0, 2000, 500, 0, 0, 0],
        ['全屋调试', 16, 3, 1, 1, 0, 3000, 0, 0, 0, 0],
        ['交付使用', 17, 2, 0, 1, 1, 1000, 0, 0, 1, 1],
      ],
      '标准装修': [
        ['需求对接', 1, 3, 0, 0, 1, 1500, 0, 1, 0, 0],
        ['方案设计', 2, 5, 0, 1, 1, 3000, 0, 0, 0, 0],
        ['成品保护', 3, 2, 1, 0, 0, 1000, 2000, 0, 0, 0],
        ['现场交底', 4, 2, 0, 0, 1, 1500, 0, 0, 0, 0],
        ['拆除改造', 5, 5, 1, 1, 0, 5000, 3000, 0, 0, 0],
        ['地暖施工', 6, 5, 1, 1, 0, 4000, 8000, 0, 0, 0],
        ['水电施工', 7, 10, 1, 1, 1, 8000, 15000, 0, 0, 0],
        ['防水施工', 8, 5, 1, 1, 1, 3000, 5000, 0, 0, 0],
        ['吊顶施工', 9, 7, 1, 1, 0, 5000, 8000, 0, 0, 0],
        ['瓦工施工', 10, 10, 1, 1, 0, 8000, 12000, 0, 0, 0],
        ['油工施工', 11, 7, 1, 0, 0, 6000, 8000, 0, 0, 0],
        ['定制安装', 12, 10, 1, 1, 0, 6000, 25000, 0, 0, 0],
        ['五金灯具安装', 13, 5, 1, 1, 0, 3000, 5000, 0, 0, 0],
        ['全屋保洁', 14, 2, 1, 0, 0, 2000, 500, 0, 0, 0],
        ['交付使用', 15, 2, 0, 1, 1, 1000, 0, 0, 1, 1],
      ],
      '全屋智能': [
        ['需求对接', 1, 3, 0, 0, 1, 1500, 0, 1, 0, 0],
        ['方案设计', 2, 5, 0, 1, 1, 3000, 0, 0, 0, 0],
        ['现场交底', 3, 2, 0, 0, 1, 1500, 0, 0, 0, 0],
        ['水电施工', 4, 5, 1, 0, 1, 5000, 8000, 0, 0, 0],
        ['智能硬件安装全屋调试', 5, 7, 1, 1, 1, 5000, 15000, 0, 0, 0],
        ['交付使用', 6, 2, 0, 1, 1, 1000, 0, 0, 1, 1],
      ],
      '智能方案设计': [
        ['需求对接', 1, 3, 0, 0, 1, 2000, 0, 1, 0, 0],
        ['方案设计', 2, 7, 0, 1, 1, 5000, 0, 0, 0, 0],
        ['远程现场交底', 3, 2, 0, 1, 1, 1500, 0, 0, 1, 1],
      ],
      '智能硬件': [
        ['需求对接', 1, 2, 0, 0, 1, 500, 0, 1, 0, 0],
        ['智能硬件备货', 2, 5, 0, 0, 0, 2000, 10000, 0, 0, 0],
        ['智能硬件发货', 3, 3, 0, 0, 0, 500, 500, 0, 0, 0],
        ['智能硬件签收', 4, 1, 0, 1, 1, 500, 0, 0, 1, 1],
      ],
    };

    let insertedCount = 0;
    for (const [catName, nodes] of Object.entries(SEED_NODES)) {
      const catId = catMap[catName];
      if (!catId) continue;
      for (const n of nodes) insertNode.run(catId, ...n);
      insertedCount++;
    }
    console.log(`[Seed v2] Category nodes created for ${insertedCount}/${Object.keys(SEED_NODES).length} categories`);
  }

  return db;
}

module.exports = { initV2, DB_PATH };
