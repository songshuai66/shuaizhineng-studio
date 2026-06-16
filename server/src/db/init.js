const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, '..', '..', process.env.DB_PATH)
  : path.join(__dirname, '..', '..', 'data', 'smarthome.db');

/**
 * 初始化业务数据库：创建表结构、执行迁移、种子数据
 * @param {import('better-sqlite3').Database} [db] 可选，传入已有 db 对象；不传则自动打开 DB_PATH
 * @returns {import('better-sqlite3').Database}
 */
function initDatabase(db) {
  const ownDb = !db;
  if (ownDb) {
    db = new Database(DB_PATH);
  }

  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 注册 bjnow() 函数（幂等：已注册则跳过，避免 dbRouter 传入的 db 重复注册报错）
  try {
    db.function('bjnow', () => {
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    });
  } catch (_) { /* 已注册，跳过 */ }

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

    CREATE TABLE IF NOT EXISTS user_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      role_id INTEGER NOT NULL,
      UNIQUE(user_id, role_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS dictionaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS search_field_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      field_key TEXT NOT NULL,
      field_label TEXT NOT NULL,
      platform TEXT DEFAULT 'pc',
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_no TEXT UNIQUE,
      tenant_id TEXT NOT NULL DEFAULT 'default',
      name TEXT NOT NULL,
      phone TEXT,
      follow_status TEXT DEFAULT '未跟进',
      service_status TEXT,
      customer_manager_id INTEGER,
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

    CREATE TABLE IF NOT EXISTS customer_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      log_type TEXT DEFAULT 'status_change',
      old_status TEXT,
      new_status TEXT NOT NULL,
      remark TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS product_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      icon TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS product_brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      logo TEXT,
      description TEXT,
      country TEXT,
      agent_level TEXT,
      industry_rank INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      brand_id INTEGER,
      model TEXT,
      unit TEXT DEFAULT '个',
      barcode TEXT,
      external_code TEXT,
      cad_icon TEXT,
      show_on_blueprint INTEGER DEFAULT 1,
      retail_price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      sale_price REAL DEFAULT 0,
      market_price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      description TEXT,
      image_path TEXT,
      icon_path TEXT,
      image_source TEXT DEFAULT NULL,
      official_price REAL,
      communication_protocol TEXT,
      power_supply TEXT,
      installation_method TEXT,
      rated_power REAL,
      standby_power REAL,
      dimensions TEXT,
      weight TEXT,
      internal_barcode TEXT,
      spec_url TEXT,
      params TEXT,
      base_params TEXT,
      blueprint_plan TEXT,
      wiring_plan TEXT,
      specs TEXT,
      packaging TEXT,
      warranty TEXT,
      source TEXT,
      install_price REAL DEFAULT 0,
      extra_fee_stats INTEGER DEFAULT 1,
      allow_discount INTEGER DEFAULT 1,
      debug_price REAL DEFAULT 0,
      is_common INTEGER DEFAULT 0,
      sn_enabled INTEGER DEFAULT 0,
      batch_enabled INTEGER DEFAULT 0,
      measure_unit TEXT,
      parent_id INTEGER,
      variant_attrs TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES product_categories(id),
      FOREIGN KEY (brand_id) REFERENCES product_brands(id)
    );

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

    CREATE TABLE IF NOT EXISTS product_icons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon_url TEXT NOT NULL,
      category TEXT,
      size TEXT DEFAULT '56x56',
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS product_spec_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      options TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES product_categories(id)
    );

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

    CREATE TABLE IF NOT EXISTS ai_match_samples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      image_url TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS design_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT DEFAULT 'design',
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

    CREATE TABLE IF NOT EXISTS designs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      title TEXT NOT NULL,
      address TEXT,
      description TEXT,
      file_path TEXT,
      items TEXT,
      total_price REAL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      profit_price REAL DEFAULT 0,
      schedule_data TEXT DEFAULT '{}',
      status TEXT DEFAULT '初稿',
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS design_drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      page_type TEXT NOT NULL,
      design_id INTEGER,
      draft_data TEXT NOT NULL DEFAULT '{}',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_design_drafts_user_page_design
      ON design_drafts(user_id, page_type, COALESCE(design_id, -1));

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

    CREATE TABLE IF NOT EXISTS project_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS inspection_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      items TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS acceptance_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      items TEXT,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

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

    CREATE TABLE IF NOT EXISTS customer_signatures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      node_id INTEGER,
      sign_image TEXT,
      sign_type TEXT DEFAULT 'acceptance',
      status TEXT DEFAULT '待签字',
      signed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (node_id) REFERENCES project_nodes(id)
    );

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

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact TEXT,
      phone TEXT,
      address TEXT,
      products TEXT,
      settlement_type TEXT DEFAULT '月结',
      remark TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      supplier_id INTEGER,
      project_id INTEGER,
      type TEXT DEFAULT '普通采购',
      status TEXT DEFAULT '待审批',
      total_price REAL DEFAULT 0,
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
      remark TEXT,
      FOREIGN KEY (order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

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
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (assigned_to) REFERENCES users(id),
      FOREIGN KEY (creator_id) REFERENCES users(id)
    );

 CREATE TABLE IF NOT EXISTS service_templates (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 category TEXT,
 description TEXT,
 items TEXT,
 estimated_hours REAL DEFAULT 0,
 business_line TEXT DEFAULT '智能整装',
 status INTEGER DEFAULT 1,
 created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
 );

    CREATE TABLE IF NOT EXISTS service_status_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_line TEXT NOT NULL,
      parent_type TEXT DEFAULT 'business_line',
      node_name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      status INTEGER DEFAULT 1,
      visible INTEGER DEFAULT 1,
      required INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS status_category_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_type TEXT UNIQUE NOT NULL,
      visible INTEGER DEFAULT 1,
      required INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS field_role_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      field_key TEXT NOT NULL,
      name TEXT NOT NULL,
      UNIQUE(field_key, name)
    );

    CREATE TABLE IF NOT EXISTS contract_seals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      image_path TEXT NOT NULL,
      authorized_users TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contract_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      content TEXT NOT NULL,
      variables TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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

    CREATE TABLE IF NOT EXISTS finance_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      account_type TEXT DEFAULT 'bank',
      account_no TEXT,
      balance REAL DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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
      remark TEXT,
      operator_id INTEGER,
      transaction_on DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (account_id) REFERENCES finance_accounts(id),
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );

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
  `);

  /* --- Migration: add columns that may be missing in existing databases --- */
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // ----- permission_defs: 权限码定义表（P2 权限配置化）-----
  db.exec(`
    CREATE TABLE IF NOT EXISTS permission_defs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      permission_code TEXT UNIQUE NOT NULL,
      page_key TEXT NOT NULL,
      button_key TEXT,
      module_key TEXT NOT NULL,
      description TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1
    )
  `);

  // v122 种子数据：墅爱智能788环保套餐 32项模板明细
  const seed788TemplateItems = [
    // ===== 基础装修（14项）=====
    {
      name: "水电路改造", category: "水电改造", unit: "项",
      brand: "水管：保利/伟星 PPR抗菌管\n电线：郑州三厂 BV铜芯线\n线管：保利 阻燃PVC\n排水管：联塑\n网线：伟星 超六类",
      craft: "厨卫水电路全改，阳台一路水管，其他位置局部改。强弱电分管分色（红强蓝弱），间距≥30cm，交叉处包锡纸。水管走顶，左热右冷间隔15cm。打压0.8MPa/30min不掉压。水路质保50年、电路质保终身。水电改造无增项。（全屋智能另计，优惠50元/㎡）",
      is_material: false, sort_order: 1, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "墙地面防水处理", category: "泥瓦工程", unit: "项",
      brand: "防水涂料：瑞士西卡/东方雨虹 K11柔性",
      craft: "基层清理干净，墙刚地柔分两遍十字交叉涂刷。湿区墙面上返1.8m，干区1.2m，厨房水池处0.6m，洗衣机处1.0m。管根/阴阳角做R角+防水附加层。48h闭水试验无渗漏。厂家质保30年。",
      is_material: false, sort_order: 2, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "精品贴地砖(800×800)", category: "泥瓦工程", unit: "项",
      brand: "水泥：天瑞/瑞丰 32.5#",
      craft: "预铺排版确认后施工。墙压地工艺：先贴墙砖留最下一排→铺地砖→补贴墙砖末排。水平仪找平≤2mm，留缝2-3mm十字卡控制。全屋通铺无过门石。卫生间泛水坡度≥1%做回字形地漏。砂浆1:2.5体积比（手握成团落地开花），粘结层≥12mm灰浆饱满。空鼓率≤5%。",
      is_material: false, sort_order: 3, has_upgrade: true,
      upgrade_name: "地砖规格升级",
      upgrade_desc: "800×800升级为750×1500，品牌升级为诺贝尔/蒙娜丽莎",
      upgrade_quantity: 1, upgrade_price_type: "per_unit", upgrade_price: 30
    },
    {
      name: "精品贴墙砖(400×800)", category: "泥瓦工程", unit: "项",
      brand: "瓷砖胶：唐姆 C1级",
      craft: "专用瓷砖胶齿刮薄贴法，粘结层3-5mm。墙地通缝。水平仪找平。阳角45°倒角拼缝。留缝1.5-2mm。",
      is_material: false, sort_order: 4, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "包立管（隔音处理）", category: "泥瓦工程", unit: "项",
      brand: "砌筑：轻体砖/红机砖\n隔音：2cm隔音棉+阻尼片",
      craft: "轻体砖/红机砖+32.5#水泥砂浆砌筑抹平。阻尼片+隔音棉双层隔音处理。预留检修口。",
      is_material: false, sort_order: 5, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "石膏线安装", category: "木工工程", unit: "项",
      brand: "",
      craft: "10mm素石膏线，快粘粉粘贴。覆盖客餐厅+主卧+次卧。接缝处打磨无缝处理。",
      is_material: false, sort_order: 6, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "全屋墙固（界面剂）", category: "油漆工程", unit: "项",
      brand: "界面剂：东方雨虹",
      craft: "全屋墙面辊涂界面剂，封闭基层浮灰、提高腻子附着力。800×800以上规格瓷砖上墙区域需做拉毛处理。",
      is_material: false, sort_order: 7, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "墙面基层批刮腻子", category: "油漆工程", unit: "项",
      brand: "腻子：美巢 环保腻子",
      craft: "开槽处/吊顶衔接处/新旧墙体连接处局部挂玻纤网。阴阳角安装成品PVC护角条水平仪找正，方正度偏差≤3°。满批腻子2-3遍，每遍≤1mm，方向垂直。每遍干透后方可下一遍。200目砂纸配合灯光侧照打磨至平整光滑。2m靠尺偏差≤2mm。",
      is_material: false, sort_order: 8, has_upgrade: true,
      upgrade_name: "腻子品牌升级",
      upgrade_desc: "美巢环保腻子升级为姚氏991k耐水腻子",
      upgrade_quantity: 1, upgrade_price_type: "per_unit", upgrade_price: 3
    },
    {
      name: "墙面乳胶漆", category: "油漆工程", unit: "项",
      brand: "面漆：多乐士五合一",
      craft: "辊涂抗碱封闭底漆一遍均匀覆盖。面漆两遍，间隔≥4h（温度≥5℃、湿度≤85%）。限三色(含白色)均为浅色漆，同种漆每增一色+150元，重色系另+30元/㎡。1.5m目测无流坠、起皮、透底、色差。",
      is_material: false, sort_order: 9, has_upgrade: true,
      upgrade_name: "乳胶漆品牌升级",
      upgrade_desc: "多乐士五合一升级为立邦竹炭净味五合一",
      upgrade_quantity: 1, upgrade_price_type: "per_unit", upgrade_price: 5
    },
    {
      name: "顶面基层批刮腻子", category: "油漆工程", unit: "项",
      brand: "腻子：美巢 环保腻子",
      craft: "同墙面腻子标准：局部挂网、阴阳角条找正、满批2-3遍、灯光打磨。2m靠尺偏差≤2mm。",
      is_material: false, sort_order: 10, has_upgrade: true,
      upgrade_name: "腻子品牌升级",
      upgrade_desc: "美巢环保腻子升级为姚氏991k耐水腻子",
      upgrade_quantity: 1, upgrade_price_type: "per_unit", upgrade_price: 3
    },
    {
      name: "顶面乳胶漆", category: "油漆工程", unit: "项",
      brand: "面漆：多乐士瓷洁",
      craft: "底漆一遍+面漆两遍。白色。施工环境同墙面漆标准。",
      is_material: false, sort_order: 11, has_upgrade: true,
      upgrade_name: "乳胶漆品牌升级",
      upgrade_desc: "多乐士瓷洁升级为立邦竹炭净味五合一",
      upgrade_quantity: 1, upgrade_price_type: "per_unit", upgrade_price: 5
    },
    {
      name: "垃圾清运", category: "其他", unit: "项",
      brand: "",
      craft: "施工垃圾装编织袋，从现场运至物业指定堆放处。不含物业收取的垃圾费及外运费。",
      is_material: false, sort_order: 12, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "成品保护", category: "其他", unit: "项",
      brand: "",
      craft: "入户门保护、地砖地膜覆盖保护、临时马桶。施工期间公共区域保护。",
      is_material: false, sort_order: 13, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "材料搬运费(有电梯)", category: "其他", unit: "项",
      brand: "",
      craft: "施工材料从库房运至工地现场运费及搬运人工。按套内面积计，不足100㎡按100㎡计算。",
      is_material: false, sort_order: 14, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    // ===== 主材项目（18项）=====
    {
      name: "飘窗回填与加固", category: "", unit: "项",
      brand: "轻体砖/陶粒回填+水泥砂浆找平",
      craft: "", is_material: true, sort_order: 15, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "浴室柜+马桶+花洒", category: "", unit: "套",
      brand: "柜体橡木+陶瓷一体盆；马桶虹吸式防臭静音；花洒纯铜钢琴键\n品牌：九牧/恒洁",
      craft: "", is_material: true, sort_order: 16, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "定制钛镁合金门", category: "", unit: "樘",
      brand: "欧派/美心门业",
      craft: "厨房/卫生间平开门，含五金，不限门高。",
      is_material: true, sort_order: 17, has_upgrade: true,
      upgrade_name: "钛镁合金门升级Tata",
      upgrade_desc: "欧派/美心门业升级为Tata合金门",
      upgrade_quantity: 1, upgrade_price_type: "per_item", upgrade_price: 300
    },
    {
      name: "木门（实木复合）", category: "", unit: "樘",
      brand: "欧派/美心门业",
      craft: "实木复合门，含五金锁具安装，不限门高。",
      is_material: true, sort_order: 18, has_upgrade: true,
      upgrade_name: "木门升级Tata",
      upgrade_desc: "欧派/美心门业升级为Tata静音木门（含磁吸静音锁）",
      upgrade_quantity: 1, upgrade_price_type: "per_item", upgrade_price: 500
    },
    {
      name: "门窗单包套线", category: "", unit: "项",
      brand: "欧派/美心门业",
      craft: "单包实木复合套线（入户门单包套）。",
      is_material: true, sort_order: 19, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "窗台石（人造大理石）", category: "", unit: "项",
      brand: "", craft: "",
      is_material: true, sort_order: 20, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "踢脚线", category: "", unit: "项",
      brand: "木踢脚线或铝合金踢脚线", craft: "",
      is_material: true, sort_order: 21, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "地砖800×800", category: "", unit: "㎡",
      brand: "东鹏/冠珠/马可波罗",
      craft: "客餐厅+卧室+厨房地面。",
      is_material: true, sort_order: 22, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "墙砖400×800", category: "", unit: "㎡",
      brand: "东鹏/冠珠/马可波罗",
      craft: "厨房+卫生间。",
      is_material: true, sort_order: 23, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "地漏", category: "", unit: "个",
      brand: "潜水艇",
      craft: "洗衣机地漏+卫生间地漏。",
      is_material: true, sort_order: 24, has_upgrade: true,
      upgrade_name: "地漏品牌升级",
      upgrade_desc: "潜水艇升级为九牧防臭地漏",
      upgrade_quantity: 1, upgrade_price_type: "per_item", upgrade_price: 30
    },
    {
      name: "开关插座", category: "", unit: "项",
      brand: "公牛G25",
      craft: "全房开关插座（全屋智能免费升级智能开关配套插座）。",
      is_material: true, sort_order: 25, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "洗菜盆+龙头+拉篮", category: "", unit: "套",
      brand: "悍高",
      craft: "不锈钢龙头+304不锈钢盆。",
      is_material: true, sort_order: 26, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "厨卫LED集成灯", category: "", unit: "个",
      brand: "欧普", craft: "成品LED集成灯。",
      is_material: true, sort_order: 27, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "浴霸（五合一）", category: "", unit: "个",
      brand: "欧普",
      craft: "五合一浴霸（全屋智能免费升级小米智能浴霸）。",
      is_material: true, sort_order: 28, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "开荒保洁", category: "", unit: "项",
      brand: "", craft: "竣工精细保洁全屋。",
      is_material: true, sort_order: 29, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "美缝", category: "", unit: "项",
      brand: "德高/卓高/东方雨虹",
      craft: "地砖墙砖美缝。",
      is_material: true, sort_order: 30, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "厨卫集成吊顶", category: "", unit: "项",
      brand: "荣事达",
      craft: "铝合金材质300×600mm。",
      is_material: true, sort_order: 31, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    },
    {
      name: "橱柜", category: "", unit: "项",
      brand: "柜体多层实木+石英石台面", craft: "",
      is_material: true, sort_order: 32, has_upgrade: false,
      upgrade_name: "", upgrade_desc: "", upgrade_quantity: 0, upgrade_price_type: "", upgrade_price: 0
    }
  ];

  const migrations = [
    { version: 1, name: 'users.department', sql: "ALTER TABLE users ADD COLUMN department TEXT DEFAULT ''" },
    { version: 2, name: 'users.role_id', sql: 'ALTER TABLE users ADD COLUMN role_id INTEGER' },
    { version: 3, name: 'users.wx_openid', sql: 'ALTER TABLE users ADD COLUMN wx_openid TEXT' },
    { version: 4, name: 'users.wx_unionid', sql: 'ALTER TABLE users ADD COLUMN wx_unionid TEXT' },
    { version: 5, name: 'users.wx_nickname', sql: 'ALTER TABLE users ADD COLUMN wx_nickname TEXT' },
    { version: 6, name: 'users.wx_avatar', sql: 'ALTER TABLE users ADD COLUMN wx_avatar TEXT' },
    { version: 7, name: 'customers.business_line', sql: "ALTER TABLE customers ADD COLUMN business_line TEXT DEFAULT '智能整装'" },
    { version: 8, name: 'customers.service_status', sql: 'ALTER TABLE customers ADD COLUMN service_status TEXT' },
    { version: 9, name: 'customer_field_configs.options', sql: 'ALTER TABLE customer_field_configs ADD COLUMN options TEXT' },
    { version: 10, name: 'customer_field_configs.category', sql: "ALTER TABLE customer_field_configs ADD COLUMN category TEXT DEFAULT 'custom_input'" },
    { version: 11, name: 'customer_field_configs.is_filterable', sql: 'ALTER TABLE customer_field_configs ADD COLUMN is_filterable INTEGER DEFAULT 0' },
    { version: 12, name: 'customer_field_configs.filter_options', sql: 'ALTER TABLE customer_field_configs ADD COLUMN filter_options TEXT' },
    { version: 13, name: 'customer_field_configs.section', sql: "ALTER TABLE customer_field_configs ADD COLUMN section TEXT DEFAULT '拓展信息'" },
    { version: 14, name: 'customers.ext_data', sql: 'ALTER TABLE customers ADD COLUMN ext_data TEXT' },
    { version: 15, name: 'customers.project_manager_id', sql: 'ALTER TABLE customers ADD COLUMN project_manager_id INTEGER REFERENCES users(id)' },
    { version: 16, name: 'service_status_templates.parent_type', sql: "ALTER TABLE service_status_templates ADD COLUMN parent_type TEXT DEFAULT 'business_line'" },
    { version: 17, name: 'service_status_templates.visible', sql: "ALTER TABLE service_status_templates ADD COLUMN visible INTEGER DEFAULT 1" },
    { version: 18, name: 'service_status_templates.required', sql: "ALTER TABLE service_status_templates ADD COLUMN required INTEGER DEFAULT 0" },
    { version: 19, name: 'service_status_templates.color', sql: "ALTER TABLE service_status_templates ADD COLUMN color TEXT DEFAULT ''" },
    { version: 20, name: 'users.department_id', sql: 'ALTER TABLE users ADD COLUMN department_id INTEGER REFERENCES departments(id)' },
    { version: 21, name: 'roles.data_scope', sql: "ALTER TABLE roles ADD COLUMN data_scope TEXT DEFAULT 'self'" },
    { version: 22, name: 'projects.business_line', sql: "ALTER TABLE projects ADD COLUMN business_line TEXT DEFAULT '智能整装'" },
    { version: 23, name: 'category_nodes.triggers_project_start', sql: "ALTER TABLE category_nodes ADD COLUMN triggers_project_start INTEGER DEFAULT 0" },
    { version: 24, name: 'project_nodes.triggers_project_start', sql: "ALTER TABLE project_nodes ADD COLUMN triggers_project_start INTEGER DEFAULT 0" },
    { version: 25, name: 'category_nodes.triggers_project_finish', sql: "ALTER TABLE category_nodes ADD COLUMN triggers_project_finish INTEGER DEFAULT 0" },
    { version: 26, name: 'category_nodes.triggers_project_acceptance', sql: "ALTER TABLE category_nodes ADD COLUMN triggers_project_acceptance INTEGER DEFAULT 0" },
    { version: 27, name: 'project_nodes.triggers_project_finish', sql: "ALTER TABLE project_nodes ADD COLUMN triggers_project_finish INTEGER DEFAULT 0" },
    { version: 28, name: 'project_nodes.triggers_project_acceptance', sql: "ALTER TABLE project_nodes ADD COLUMN triggers_project_acceptance INTEGER DEFAULT 0" },
    { version: 29, name: 'inspection_templates.node_ids', sql: "ALTER TABLE inspection_templates ADD COLUMN node_ids TEXT DEFAULT '[]'" },
    { version: 30, name: 'acceptance_templates.node_ids', sql: "ALTER TABLE acceptance_templates ADD COLUMN node_ids TEXT DEFAULT '[]'" },
    { version: 31, name: 'inspection_templates.drop_stage', sql: "ALTER TABLE inspection_templates DROP COLUMN stage" },
    { version: 32, name: 'acceptance_templates.drop_stage', sql: "ALTER TABLE acceptance_templates DROP COLUMN stage" },
    { version: 33, name: 'inspection_templates.drop_category', sql: "ALTER TABLE inspection_templates DROP COLUMN category" },
    { version: 34, name: 'acceptance_templates.drop_category', sql: "ALTER TABLE acceptance_templates DROP COLUMN category" },
    // version 35 removed (construction_templates deleted)
    // product upgrades from smart-home-admin-product
    { version: 36, name: 'products.barcode', sql: 'ALTER TABLE products ADD COLUMN barcode TEXT' },
    { version: 37, name: 'products.external_code', sql: 'ALTER TABLE products ADD COLUMN external_code TEXT' },
    { version: 38, name: 'products.cad_icon', sql: 'ALTER TABLE products ADD COLUMN cad_icon TEXT' },
    { version: 39, name: 'products.show_on_blueprint', sql: 'ALTER TABLE products ADD COLUMN show_on_blueprint INTEGER DEFAULT 1' },
    { version: 40, name: 'products.fixed_install_fee', sql: 'ALTER TABLE products ADD COLUMN fixed_install_fee INTEGER DEFAULT 0' },
    { version: 41, name: 'products.extra_fee_stats', sql: 'ALTER TABLE products ADD COLUMN extra_fee_stats INTEGER DEFAULT 1' },
    { version: 42, name: 'products.allow_discount', sql: 'ALTER TABLE products ADD COLUMN allow_discount INTEGER DEFAULT 1' },
    { version: 43, name: 'products.is_common', sql: 'ALTER TABLE products ADD COLUMN is_common INTEGER DEFAULT 0' },
    { version: 44, name: 'products.sn_enabled', sql: 'ALTER TABLE products ADD COLUMN sn_enabled INTEGER DEFAULT 0' },
    { version: 45, name: 'products.batch_enabled', sql: 'ALTER TABLE products ADD COLUMN batch_enabled INTEGER DEFAULT 0' },
    { version: 46, name: 'products.base_params', sql: 'ALTER TABLE products ADD COLUMN base_params TEXT' },
    { version: 47, name: 'products.blueprint_plan', sql: 'ALTER TABLE products ADD COLUMN blueprint_plan TEXT' },
    { version: 48, name: 'products.wiring_plan', sql: 'ALTER TABLE products ADD COLUMN wiring_plan TEXT' },
    { version: 49, name: 'products.specs', sql: 'ALTER TABLE products ADD COLUMN specs TEXT' },
    { version: 50, name: 'products.packaging', sql: 'ALTER TABLE products ADD COLUMN packaging TEXT' },
    { version: 51, name: 'products.warranty', sql: 'ALTER TABLE products ADD COLUMN warranty TEXT' },
    { version: 52, name: 'products.source', sql: 'ALTER TABLE products ADD COLUMN source TEXT' },
    { version: 53, name: 'products.icon_path', sql: 'ALTER TABLE products ADD COLUMN icon_path TEXT' },
    { version: 54, name: 'products.market_price', sql: 'ALTER TABLE products ADD COLUMN market_price REAL DEFAULT 0' },
    { version: 55, name: 'products.fixed_debug_fee', sql: 'ALTER TABLE products ADD COLUMN fixed_debug_fee REAL DEFAULT 0' },
    { version: 56, name: 'products.measure_unit', sql: 'ALTER TABLE products ADD COLUMN measure_unit TEXT' },
    { version: 57, name: 'products.parent_id', sql: 'ALTER TABLE products ADD COLUMN parent_id INTEGER' },
    { version: 58, name: 'products.variant_attrs', sql: 'ALTER TABLE products ADD COLUMN variant_attrs TEXT' },
    { version: 59, name: 'products.image_source', sql: 'ALTER TABLE products ADD COLUMN image_source TEXT DEFAULT NULL' },
    { version: 60, name: 'product_brands.country', sql: 'ALTER TABLE product_brands ADD COLUMN country TEXT' },
    { version: 61, name: 'product_brands.agent_level', sql: 'ALTER TABLE product_brands ADD COLUMN agent_level TEXT' },
    { version: 62, name: 'product_brands.industry_rank', sql: 'ALTER TABLE product_brands ADD COLUMN industry_rank INTEGER DEFAULT 0' },
    { version: 63, name: 'users.prompt_template', sql: "ALTER TABLE users ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 64, name: 'roles.prompt_template', sql: "ALTER TABLE roles ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 65, name: 'suppliers.prompt_template', sql: "ALTER TABLE suppliers ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 66, name: 'service_templates.prompt_template', sql: "ALTER TABLE service_templates ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 67, name: 'service_status_templates.prompt_template', sql: "ALTER TABLE service_status_templates ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 68, name: 'contract_templates.prompt_template', sql: "ALTER TABLE contract_templates ADD COLUMN prompt_template TEXT DEFAULT ''" },
    { version: 69, name: 'subscriptions.started_at', sql: 'ALTER TABLE subscriptions ADD COLUMN started_at TEXT' },
    { version: 70, name: 'subscriptions.expires_at', sql: 'ALTER TABLE subscriptions ADD COLUMN expires_at TEXT' },
    // version 71 removed (construction_templates deleted)
    { version: 72, name: 'roles.is_system', sql: "ALTER TABLE roles ADD COLUMN is_system INTEGER DEFAULT 0" },
    { version: 73, name: 'customers.service_status', sql: "ALTER TABLE customers ADD COLUMN service_status TEXT" },
    { version: 74, name: 'products.rename_price_fields', sql: `
      CREATE TABLE products_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category_id INTEGER,
        brand_id INTEGER,
        model TEXT,
        unit TEXT DEFAULT '个',
        barcode TEXT,
        external_code TEXT,
        cad_icon TEXT,
        show_on_blueprint INTEGER DEFAULT 1,
        retail_price REAL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        sale_price REAL DEFAULT 0,
        market_price REAL DEFAULT 0,
        stock INTEGER DEFAULT 0,
        description TEXT,
        image_path TEXT,
        icon_path TEXT,
        image_source TEXT DEFAULT NULL,
        params TEXT,
        base_params TEXT,
        blueprint_plan TEXT,
        wiring_plan TEXT,
        specs TEXT,
        packaging TEXT,
        warranty TEXT,
        source TEXT,
        install_price REAL DEFAULT 0,
        extra_fee_stats INTEGER DEFAULT 1,
        allow_discount INTEGER DEFAULT 1,
        debug_price REAL DEFAULT 0,
        is_common INTEGER DEFAULT 0,
        sn_enabled INTEGER DEFAULT 0,
        batch_enabled INTEGER DEFAULT 0,
        measure_unit TEXT,
        parent_id INTEGER,
        variant_attrs TEXT,
        status INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (category_id) REFERENCES product_categories(id),
        FOREIGN KEY (brand_id) REFERENCES product_brands(id)
      );

      INSERT INTO products_new SELECT
        id, name, category_id, brand_id, model, unit, barcode, external_code,
        cad_icon, show_on_blueprint,
        official_retail_price, cost_price, retail_price, market_price, stock,
        description, image_path, icon_path, image_source, params, base_params,
        blueprint_plan, wiring_plan, specs, packaging, warranty, source,
        fixed_install_fee, extra_fee_stats, allow_discount,
        fixed_debug_fee, is_common, sn_enabled, batch_enabled, measure_unit,
        parent_id, variant_attrs, status, created_at, updated_at
      FROM products;

      DROP TABLE products;
      ALTER TABLE products_new RENAME TO products;
    ` },
    { version: 75, name: 'projects.rename_fields', sql: `
      CREATE TABLE projects_new (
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

      INSERT INTO projects_new SELECT
        id, customer_id, name, project_no, category_id, category_type,
        description, address, status,
        contract_amount, total_cost, profit_amount, design_fee, construction_fee, total_amount,
        start_date, expected_end_date, end_date,
        manager_id, designer_id, created_by, created_at, updated_at
      FROM projects;

      DROP TABLE projects;
      ALTER TABLE projects_new RENAME TO projects;
    ` },
    { version: 76, name: 'designs.rename_amount_to_price', sql: `
      CREATE TABLE designs_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER,
        title TEXT NOT NULL,
        address TEXT,
        description TEXT,
        file_path TEXT,
        items TEXT,
        total_price REAL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        profit_price REAL DEFAULT 0,
        status TEXT DEFAULT '初稿',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      INSERT INTO designs_new SELECT id, customer_id, title, address, description, file_path, items, total_amount, cost_amount, profit_amount, status, created_by, created_at, updated_at FROM designs;
      DROP TABLE designs;
      ALTER TABLE designs_new RENAME TO designs;

      CREATE TABLE design_templates_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT DEFAULT 'design',
        description TEXT,
        items TEXT,
        product_count INTEGER DEFAULT 0,
        total_price REAL DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        status INTEGER DEFAULT 1,
        created_by INTEGER,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      INSERT INTO design_templates_new SELECT id, name, type, description, items, product_count, total_amount, sort_order, status, created_by, updated_at, created_at FROM design_templates;
      DROP TABLE design_templates;
      ALTER TABLE design_templates_new RENAME TO design_templates;
    ` },
    { version: 77, name: 'stock_po_quotes.rename_total_amount', sql: `
      CREATE TABLE stock_movements_new (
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
      INSERT INTO stock_movements_new SELECT id, movement_no, movement_type, product_id, warehouse_id, target_warehouse_id, quantity, unit_price, total_amount, reference_type, reference_id, project_id, operator_id, remark, created_at FROM stock_movements;
      DROP TABLE stock_movements;
      ALTER TABLE stock_movements_new RENAME TO stock_movements;

      CREATE TABLE purchase_orders_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_no TEXT UNIQUE NOT NULL,
        supplier_id INTEGER,
        project_id INTEGER,
        type TEXT DEFAULT '普通采购',
        status TEXT DEFAULT '待审批',
        total_price REAL DEFAULT 0,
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
      INSERT INTO purchase_orders_new SELECT id, order_no, supplier_id, project_id, type, status, total_amount, remark, created_by, approved_by, created_at, updated_at FROM purchase_orders;
      DROP TABLE purchase_orders;
      ALTER TABLE purchase_orders_new RENAME TO purchase_orders;

      CREATE TABLE quotes_new (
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
        FOREIGN KEY (created_by) REFERENCES users(id),
        FOREIGN KEY (approved_by) REFERENCES users(id)
      );
      INSERT INTO quotes_new SELECT id, customer_id, project_id, design_id, quote_number, total_amount, discount_amount, final_amount, status, remark, created_by, approved_by, created_at, updated_at FROM quotes;
      DROP TABLE quotes;
      ALTER TABLE quotes_new RENAME TO quotes;
    ` },
    { version: 78, name: 'date_fields.rename_date_to_on', sql: `
      CREATE TABLE project_nodes_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0,
        status TEXT DEFAULT '未开始',
        estimated_days INTEGER DEFAULT 0,
        start_on DATE,
        end_on DATE,
        need_inspection INTEGER DEFAULT 0,
        need_acceptance INTEGER DEFAULT 0,
        need_signature INTEGER DEFAULT 0,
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
      INSERT INTO project_nodes_new SELECT id, project_id, name, sort_order, status, estimated_days, start_date, end_date, need_inspection, need_acceptance, need_signature, estimated_labor_cost, estimated_material_cost, actual_labor_cost, actual_material_cost, remark, triggers_project_start, triggers_project_finish, triggers_project_acceptance, created_at, updated_at FROM project_nodes;
      DROP TABLE project_nodes;
      ALTER TABLE project_nodes_new RENAME TO project_nodes;

      CREATE TABLE project_expenses_new (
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
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (node_id) REFERENCES project_nodes(id),
        FOREIGN KEY (created_by) REFERENCES users(id)
      );
      INSERT INTO project_expenses_new SELECT id, project_id, node_id, expense_category, expense_name, unit_price, quantity, amount, expense_date, vouchers, remark, created_by, created_at, updated_at FROM project_expenses;
      DROP TABLE project_expenses;
      ALTER TABLE project_expenses_new RENAME TO project_expenses;

      CREATE TABLE finance_transactions_new (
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
        remark TEXT,
        operator_id INTEGER,
        transaction_on DATE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (account_id) REFERENCES finance_accounts(id),
        FOREIGN KEY (project_id) REFERENCES projects(id),
        FOREIGN KEY (operator_id) REFERENCES users(id)
      );
      INSERT INTO finance_transactions_new SELECT id, transaction_no, account_id, project_id, type, category, amount, balance_after, reference_type, reference_id, remark, operator_id, transaction_date, created_at FROM finance_transactions;
      DROP TABLE finance_transactions;
      ALTER TABLE finance_transactions_new RENAME TO finance_transactions;

      CREATE TABLE daily_transactions_new (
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
      INSERT INTO daily_transactions_new SELECT id, type, category, amount, description, vouchers, operator_id, transaction_date, created_at FROM daily_transactions;
      DROP TABLE daily_transactions;
      ALTER TABLE daily_transactions_new RENAME TO daily_transactions;
    ` },
    { version: 79, name: 'boolean_fields.rename_need_to_is', sql: `
      CREATE TABLE project_nodes_new (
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
      INSERT INTO project_nodes_new SELECT id, project_id, name, sort_order, status, estimated_days, start_on, end_on, need_inspection, need_acceptance, need_signature, estimated_labor_cost, estimated_material_cost, actual_labor_cost, actual_material_cost, remark, triggers_project_start, triggers_project_finish, triggers_project_acceptance, created_at, updated_at FROM project_nodes;
      DROP TABLE project_nodes;
      ALTER TABLE project_nodes_new RENAME TO project_nodes;

      CREATE TABLE category_nodes_new (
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
      INSERT INTO category_nodes_new SELECT id, template_id, name, sort_order, estimated_days, need_inspection, need_acceptance, need_signature, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance, created_at FROM template_nodes;
      DROP TABLE template_nodes;
      ALTER TABLE category_nodes_new RENAME TO category_nodes;
    ` },
    { version: 80, name: 'users_roles.rename_fields', sql: `
  CREATE TABLE users_new (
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
  INSERT INTO users_new SELECT id, username, password, real_name, phone, department, role, role_id, avatar, wx_openid, wx_unionid, wx_nickname, wx_avatar, status, created_at, updated_at FROM users;
  DROP TABLE users;
  ALTER TABLE users_new RENAME TO users;

  CREATE TABLE roles_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    is_template INTEGER DEFAULT 0,
    permissions TEXT DEFAULT '[]',
    description TEXT DEFAULT '',
    sort_order INTEGER DEFAULT 0,
    data_scope TEXT DEFAULT 'self',
    status INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  INSERT INTO roles_new SELECT id, role_name, is_template, permissions, description, sort_order, data_scope, status, created_at, updated_at FROM roles;
  DROP TABLE roles;
  ALTER TABLE roles_new RENAME TO roles;

  CREATE TABLE field_role_permissions_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    field_key TEXT NOT NULL,
    name TEXT NOT NULL,
    UNIQUE(field_key, name)
  );
  INSERT INTO field_role_permissions_new SELECT id, field_key, role_name FROM field_role_permissions;
  DROP TABLE field_role_permissions;
  ALTER TABLE field_role_permissions_new RENAME TO field_role_permissions;
` },
    { version: 81, name: 'project_expenses.add_approval_columns', sql: `
      ALTER TABLE project_expenses ADD COLUMN approval_status TEXT DEFAULT '待审批';
      ALTER TABLE project_expenses ADD COLUMN payment_status TEXT DEFAULT '未支付';
      ALTER TABLE project_expenses ADD COLUMN approved_by INTEGER REFERENCES users(id);
    ` },
    { version: 82, name: 'customers.merge_channel_customers', sql: `
      ALTER TABLE customers ADD COLUMN channel TEXT;
      ALTER TABLE customers ADD COLUMN referrer TEXT;
      ALTER TABLE customers ADD COLUMN store TEXT;
      ALTER TABLE customers ADD COLUMN area TEXT;

      INSERT INTO customers (name, phone, source, channel, referrer, store, area, ext_data, follow_status, assigned_to, created_by, created_at, updated_at)
      SELECT name, phone, '渠道', channel, referrer, store, area,
        json_object('remark', COALESCE(remark, '')),
        status, assigned_to, created_by, created_at, updated_at
      FROM channel_customers;

      DROP TABLE channel_customers;
    ` },
    { version: 83, name: 'customers.merge_store_appointments', sql: `
      ALTER TABLE customers ADD COLUMN appointment_on DATE;
      ALTER TABLE customers ADD COLUMN appointment_status TEXT;

      INSERT INTO customers (name, phone, source, store, area, appointment_on, appointment_status, ext_data, follow_status, assigned_to, created_by, created_at, updated_at)
      SELECT customer_name, phone, '门店预约', store, area, appointment_date, appointment_status,
        json_object('remark', COALESCE(remark, ''), 'referrer', COALESCE(referrer, '')),
        '未跟进', assigned_to, created_by, created_at, updated_at
      FROM store_appointments;

      DROP TABLE store_appointments;
    ` },
    { version: 84, name: 'designs.merge_schedules', sql: `
      ALTER TABLE designs ADD COLUMN schedule_data TEXT DEFAULT '{}';
      DROP TABLE IF EXISTS schedules;
    ` },

    // v85: products 新增规格/商务字段
    { version: 85, name: 'products.add_spec_fields', sql: `
      ALTER TABLE products ADD COLUMN official_price REAL;
      ALTER TABLE products ADD COLUMN communication_protocol TEXT;
      ALTER TABLE products ADD COLUMN power_supply TEXT;
      ALTER TABLE products ADD COLUMN installation_method TEXT;
      ALTER TABLE products ADD COLUMN rated_power REAL;
      ALTER TABLE products ADD COLUMN standby_power REAL;
      ALTER TABLE products ADD COLUMN dimensions TEXT;
      ALTER TABLE products ADD COLUMN weight TEXT;
      ALTER TABLE products ADD COLUMN internal_barcode TEXT;
      ALTER TABLE products ADD COLUMN spec_url TEXT;
    ` },

    // v86: 创建 platforms 表
    { version: 86, name: 'create.platforms', sql: `
      CREATE TABLE IF NOT EXISTS platforms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon_url TEXT,
        status INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    ` },

    // v87: 创建 product_platforms 关联表
    { version: 87, name: 'create.product_platforms', sql: `
      CREATE TABLE IF NOT EXISTS product_platforms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        platform_id INTEGER NOT NULL,
        UNIQUE(product_id, platform_id),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE CASCADE
      );
    ` },

    // v88: 创建 design_views 表
    { version: 88, name: 'create.design_views', sql: `
      CREATE TABLE IF NOT EXISTS design_views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        filter_categories TEXT DEFAULT '[]',
        description TEXT DEFAULT '',
        icon TEXT,
        sort_order INTEGER DEFAULT 0,
        status INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    ` },

    // v89: 创建 quote_fees 表
    { version: 89, name: 'create.quote_fees', sql: `
      CREATE TABLE IF NOT EXISTS quote_fees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        design_id INTEGER NOT NULL,
        fee_name TEXT NOT NULL,
        fee_type TEXT NOT NULL DEFAULT 'fixed',
        fee_value REAL DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE
      );
    ` },

    // v90: designs 表新增 hide_model 字段
    { version: 90, name: 'designs.add_hide_model', sql: `
      ALTER TABLE designs ADD COLUMN hide_model INTEGER DEFAULT 0;
    ` },

    // v91: designs 表新增 design_view_id 字段
    { version: 91, name: 'designs.add_design_view_id', sql: `
      ALTER TABLE designs ADD COLUMN design_view_id INTEGER;
    ` },

    // v92: 供应商报价表
    { version: 92, name: 'supplier_quotations.create', sql: `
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
    ` },

    // v93: 采购单增加收货方式
    { version: 93, name: 'purchase_orders.add_receipt_type', sql: `
      ALTER TABLE purchase_orders ADD COLUMN receipt_type TEXT DEFAULT 'warehouse';
    ` },

    // v95: 确保供应链管理核心表存在（兼容已有不同版本号的shujuku）
    { version: 95, name: 'supply_chain.ensure_tables', sql: `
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
    ` },

    // v96: 售后工单扩展字段 + 产品质保字段
    { version: 96, name: 'service_tickets.add_fields', sql: `
      ALTER TABLE service_tickets ADD COLUMN business_line TEXT DEFAULT '智能整装';
      ALTER TABLE service_tickets ADD COLUMN service_type TEXT DEFAULT 'debugging';
      ALTER TABLE service_tickets ADD COLUMN is_under_warranty INTEGER DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN warranty_source TEXT;
      ALTER TABLE service_tickets ADD COLUMN warranty_expiry TEXT;
      ALTER TABLE service_tickets ADD COLUMN free_visit_used INTEGER DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN visit_fee REAL DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN service_fee REAL DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN parts_fee REAL DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN logistics_fee REAL DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN total_fee REAL DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN fee_decision TEXT;
      ALTER TABLE service_tickets ADD COLUMN supplier_id INTEGER;
      ALTER TABLE service_tickets ADD COLUMN replacement_product_id INTEGER;
      ALTER TABLE service_tickets ADD COLUMN has_installation INTEGER DEFAULT 0;
      ALTER TABLE service_tickets ADD COLUMN tracking_number TEXT;
      ALTER TABLE products ADD COLUMN warranty_months INTEGER;
      ALTER TABLE products ADD COLUMN warranty_category TEXT;
    ` },

    // v97: 售后费用配置表 + 默认数据
    { version: 97, name: 'service_fee_config.seed', sql: `
      INSERT OR IGNORE INTO service_fee_config (tenant_id, config_key, config_value) VALUES
        ('default', 'visit_fee', '100'),
        ('default', 'service_fee_per_hour', '200'),
        ('default', 'free_installation_visits', '2'),
        ('default', 'free_debugging_months', '12'),
        ('default', 'logistics_payer', 'platform'),
        ('default', 'warranty_system_months', '12'),
        ('default', 'warranty_lighting_months', '24'),
        ('default', 'warranty_hardware_months', '12'),
        ('default', 'warranty_motor_months', '120');
    ` },

    // v98: 产品质保档案表（如果不存在则创建，已在上方CREATE TABLE IF NOT EXISTS中）
    { version: 98, name: 'product_warranties.create', sql: `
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
    ` },

    // v99: 合同表扩展字段
    { version: 99, name: 'contracts.add_fields', sql: `
      ALTER TABLE contracts ADD COLUMN business_line TEXT DEFAULT '智能整装';
      ALTER TABLE contracts ADD COLUMN contract_type TEXT;
      ALTER TABLE contracts ADD COLUMN sign_date TEXT;
      ALTER TABLE contracts ADD COLUMN expire_date TEXT;
      ALTER TABLE contracts ADD COLUMN remark TEXT;
      ALTER TABLE contract_templates ADD COLUMN type TEXT;
    ` },

    // v100: 创建装修报价单表
    { version: 100, name: 'renovation_quotes.create', sql: `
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
      )
    `},
    // v101: 创建装修报价明细行表
    { version: 101, name: 'renovation_quote_items.create', sql: `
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
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `},
    // v102: 创建套餐模板表
    { version: 102, name: 'renovation_packages.create', sql: `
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
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `},
    // v103: 创建套餐升级选项表
    { version: 103, name: 'renovation_package_upgrades.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_package_upgrades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        package_id INTEGER NOT NULL REFERENCES renovation_packages(id) ON DELETE CASCADE,
        item_name TEXT NOT NULL,
        target_category TEXT,
        description TEXT,
        material_surcharge REAL DEFAULT 0,
        labor_surcharge REAL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `},
    // v104: 创建装修费用项表
    { version: 104, name: 'renovation_fee_items.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_fee_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quote_id INTEGER NOT NULL REFERENCES renovation_quotes(id) ON DELETE CASCADE,
        fee_name TEXT NOT NULL,
        fee_type TEXT DEFAULT 'fixed',
        fee_value REAL DEFAULT 0,
        applies_to TEXT DEFAULT '总计',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `},
    // v105: 创建材料价格库表
    { version: 105, name: 'renovation_materials.create', sql: `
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
      )
    `},
    { version: 106, name: 'project_todos.create', sql: `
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
      )
    `},
    { version: 107, name: 'project_requirements.create', sql: `
      CREATE TABLE IF NOT EXISTS project_requirements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        raised_by TEXT,
        status TEXT DEFAULT 'pending',
        created_by INTEGER,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `},
    { version: 108, name: 'project_node_files.create', sql: `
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
      )
    `},
    // v109-v115: 升级 finance_transactions 表，增加业务关联字段
    { version: 109, name: 'finance_transactions.upgrade', sql: `
      ALTER TABLE finance_transactions ADD COLUMN reference_type TEXT;
    `},
    { version: 110, name: 'finance_transactions.upgrade2', sql: `
      ALTER TABLE finance_transactions ADD COLUMN reference_no TEXT;
    `},
    { version: 111, name: 'finance_transactions.upgrade3', sql: `
      ALTER TABLE finance_transactions ADD COLUMN counterparty TEXT;
    `},
    { version: 112, name: 'finance_transactions.upgrade4', sql: `
      ALTER TABLE finance_transactions ADD COLUMN invoice_id INTEGER;
    `},
    { version: 113, name: 'finance_transactions.upgrade5', sql: `
      ALTER TABLE finance_transactions ADD COLUMN approval_status TEXT DEFAULT 'auto';
    `},
    { version: 114, name: 'finance_transactions.upgrade6', sql: `
      ALTER TABLE finance_transactions ADD COLUMN vouchers TEXT;
    `},
    { version: 115, name: 'finance_transactions.upgrade7', sql: `
      ALTER TABLE finance_transactions ADD COLUMN updated_at TEXT;
    `},
    { version: 116, name: 'finance_ar_ap.create', sql: `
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
      )
    `},
    { version: 117, name: 'finance_invoices.create', sql: `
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
      )
    `},
    { version: 118, name: 'finance_budgets.create', sql: `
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
      )
    `},
    { version: 119, name: 'finance_voucher_templates.create', sql: `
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
      INSERT OR IGNORE INTO finance_voucher_templates (event_key, event_name, direction, category, summary_template) VALUES
        ('contract.signed', '合同签署', 'income', '合同收款', '{customer_name} 合同款 {amount}'),
        ('purchase.confirmed', '采购确认', 'expense', '采购付款', '采购付款 {amount}'),
        ('expense.approved', '支出审批通过', 'expense', '项目支出', '{project_name} 支出 {amount}'),
        ('project.collection', '项目收款', 'income', '项目收款', '{project_name} 收款 {amount}'),
        ('service.completed', '服务完成', 'income', '服务收入', '服务收入 {amount}'),
        ('supplier.payment', '供应商付款', 'expense', '供应商付款', '供应商付款 {amount}');
    `},
    { version: 120, name: 'finance_reconciliation.create', sql: `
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
      )
    `},
    { version: 121, name: 'renovation_packages.template_items', sql: `
      ALTER TABLE renovation_packages ADD COLUMN template_items TEXT DEFAULT '[]'
    `},
    // v122: 种子数据 — 墅爱智能788环保套餐（仅当不存在时插入）
    { version: 122, name: 'seed.788_package', sql: `
      INSERT INTO renovation_packages (name, price_per_sqm, min_area, style, duration_days, craft_description, excludes, status, template_items)
      SELECT '墅爱智能788环保套餐', 788, 50, '现代简约', 90,
        '墙刚地柔防水48h闭水试验/墙压地通铺/薄贴法墙砖/阴阳角护角条/腻子2-3遍灯光打磨/底漆一遍面漆两遍/水路50年电路终身质保',
        '封窗、定制柜、家电、软装、地暖、全屋定制、复杂吊顶、断桥铝窗户、防盗门、烟机灶具',
        1,
        '${JSON.stringify(seed788TemplateItems)}'
      WHERE NOT EXISTS (SELECT 1 FROM renovation_packages WHERE name = '墅爱智能788环保套餐')
    `},

    // v123: products 最低零售价
    { version: 123, name: 'products.min_sale_price', sql: `
      ALTER TABLE products ADD COLUMN min_sale_price REAL DEFAULT 0;
    `},
    // v124: 产品多分类关联表
    { version: 124, name: 'product_category_links', sql: `
      CREATE TABLE IF NOT EXISTS product_category_links (
        product_id INTEGER NOT NULL,
        category_id INTEGER NOT NULL,
        PRIMARY KEY (product_id, category_id),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE CASCADE
      );
      INSERT OR IGNORE INTO product_category_links (product_id, category_id)
        SELECT id, category_id FROM products WHERE category_id IS NOT NULL;
    `},
    // v125: product_icons.category_id 替换 category 文本字段
    { version: 125, name: 'product_icons.category_id', sql: `
      ALTER TABLE product_icons ADD COLUMN category_id INTEGER REFERENCES product_categories(id);
    `},
    // v145: 导出素材库 + 模板表
    { version: 126, name: 'export_images.and.templates', sql: `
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
    `},
    { version: 127, name: 'designs.discount_fields', sql: `
      ALTER TABLE designs ADD COLUMN discount_percent REAL DEFAULT 100;
    `},
    { version: 128, name: 'designs.discount_mode', sql: `
      ALTER TABLE designs ADD COLUMN discount_mode TEXT DEFAULT 'unified';
    `},
    { version: 129, name: 'purchase_orders.add_warehouse_id_and_received_qty', sql: `
      ALTER TABLE purchase_orders ADD COLUMN warehouse_id INTEGER REFERENCES warehouses(id);
      ALTER TABLE purchase_order_items ADD COLUMN received_quantity INTEGER DEFAULT 0;
    `},

    // v145: 创建装修房间表
    { version: 130, name: 'renovation_rooms.create', sql: `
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
    `},

    // v131: 创建施工模板表
    { version: 131, name: 'renovation_quote_templates.create', sql: `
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
    `},

    // v132: 创建模板规格表
    { version: 132, name: 'renovation_template_specs.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_template_specs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id INTEGER NOT NULL REFERENCES renovation_quote_templates(id) ON DELETE CASCADE,
        spec_name TEXT DEFAULT '',
        sale_price REAL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        is_default INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `},

    // v133: 创建装修方案表
    { version: 133, name: 'renovation_plans.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER REFERENCES projects(id),
        quote_id INTEGER REFERENCES renovation_quotes(id),
        area REAL DEFAULT 0,
        status TEXT DEFAULT '设计中',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `},

    // v134: 创建方案图纸表
    { version: 134, name: 'renovation_plan_drawings.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_plan_drawings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER NOT NULL REFERENCES renovation_plans(id) ON DELETE CASCADE,
        drawing_type TEXT NOT NULL,
        file_name TEXT DEFAULT '',
        file_path TEXT DEFAULT '',
        file_size INTEGER DEFAULT 0,
        uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `},

    // v135: 创建模块设置表 + 种子数据
    { version: 135, name: 'renovation_settings.create', sql: `
      CREATE TABLE IF NOT EXISTS renovation_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        value TEXT DEFAULT '',
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      INSERT OR IGNORE INTO renovation_settings (key, value) VALUES
        ('default_categories', '["拆除改造","水电改造","泥瓦工程","木工工程","油漆工程","安装工程","其他"]'),
        ('default_fee_mgmt_rate', '5'),
        ('default_fee_design_rate', '0'),
        ('export_group_by', 'category');
    `},

    // v136: quote_items 增加双价+房间字段
    { version: 136, name: 'renovation_quote_items.add_dual_pricing', sql: `
      ALTER TABLE renovation_quote_items ADD COLUMN room_id INTEGER DEFAULT NULL;
      ALTER TABLE renovation_quote_items ADD COLUMN spec_name TEXT DEFAULT '';
      ALTER TABLE renovation_quote_items ADD COLUMN sale_unit_price REAL DEFAULT 0;
      ALTER TABLE renovation_quote_items ADD COLUMN cost_unit_price REAL DEFAULT 0;
      ALTER TABLE renovation_quote_items ADD COLUMN calc_method TEXT DEFAULT 'manual';
    `},

    // v137: 合同设置表
    { version: 137, name: 'contract_settings.create', sql: `
      CREATE TABLE IF NOT EXISTS contract_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        value TEXT DEFAULT '',
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      INSERT OR IGNORE INTO contract_settings (key, value) VALUES
        ('contract_types', '["安装合同","施工合同","采购合同","服务合同","其他"]');
    `},

    // v138: 画布重设计 — products 新增 device_type
    { version: 138, name: 'products.add_device_type', sql: `
      ALTER TABLE products ADD COLUMN device_type TEXT DEFAULT '';
    ` },

    // v139: 画布重设计 — 创建 design_floors + design_rooms 表（含排序字段）
    { version: 139, name: 'design_floors_rooms.create', sql: `
      CREATE TABLE IF NOT EXISTS design_floors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        design_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        floor_order INTEGER DEFAULT 0,
        rooms TEXT DEFAULT '[]',
        floor_plan_url TEXT DEFAULT '',
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE
      );
      -- sort_order 已在 CREATE TABLE 中定义，无需重复 ALTER

      CREATE TABLE IF NOT EXISTS design_rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        design_id INTEGER NOT NULL,
        floor_id INTEGER,
        name TEXT NOT NULL,
        sort_order INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (design_id) REFERENCES designs(id) ON DELETE CASCADE,
        FOREIGN KEY (floor_id) REFERENCES design_floors(id) ON DELETE SET NULL
      );
      -- sort_order 已在 CREATE TABLE 中定义，无需重复 ALTER
    ` },

    // v140: 画布重设计 — 新建 design_room_zones 表
    { version: 140, name: 'create.design_room_zones', sql: `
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
    ` },

    // v141: 画布重设计 — 新建 design_models 表
    { version: 141, name: 'create.design_models', sql: `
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
    ` },

    // v142: 画布重设计 — 新建 design_layer_elements + designs 新增 scale_ratio
    { version: 142, name: 'create.design_layer_elements_and_scale_ratio', sql: `
      CREATE TABLE IF NOT EXISTS design_layer_elements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        design_id INTEGER NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
        layer TEXT NOT NULL DEFAULT 'device',
        element_type TEXT NOT NULL DEFAULT '',
        config TEXT NOT NULL DEFAULT '{}',
        device_id INTEGER,
        model_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      ALTER TABLE designs ADD COLUMN scale_ratio REAL DEFAULT 0;
    ` },
    // v143: designs 表新增 rooms + room_sort_order 用于智能报价房间持久化
    { version: 143, name: 'designs.add_rooms_and_sort_order', sql: `
      ALTER TABLE designs ADD COLUMN rooms TEXT DEFAULT '[]';
      ALTER TABLE designs ADD COLUMN room_sort_order TEXT DEFAULT '[]';
    ` },
    { version: 144, name: 'design_templates.add_business_line', sql: `
      ALTER TABLE design_templates ADD COLUMN business_line TEXT DEFAULT '智能整装';
    ` },
    { version: 145, name: 'customers.field_cleanup', sql: `
      ALTER TABLE customers ADD COLUMN community TEXT;
      ALTER TABLE customers ADD COLUMN house_number TEXT;
      ALTER TABLE customers ADD COLUMN address TEXT;
      ALTER TABLE customers ADD COLUMN remark TEXT;
    ` },
    // v150: customer_field_configs 增加 page_config 列（替代 localStorage per-page 显示/搜索配置）
    { version: 150, name: 'customer_field_configs.page_config', sql:
      "ALTER TABLE customer_field_configs ADD COLUMN page_config TEXT DEFAULT '{}'" },

    // ===== 方案管理模块优化 (claude/optimize-designs) =====

    // v151: designs 表常用查询索引
    { version: 151, name: 'designs.add_indexes', sql: `
      CREATE INDEX IF NOT EXISTS idx_designs_customer_id ON designs(customer_id);
      CREATE INDEX IF NOT EXISTS idx_designs_created_by ON designs(created_by);
      CREATE INDEX IF NOT EXISTS idx_designs_status ON designs(status);
      CREATE INDEX IF NOT EXISTS idx_designs_design_view_id ON designs(design_view_id);
      CREATE INDEX IF NOT EXISTS idx_quotes_design_id ON quotes(design_id);
      CREATE INDEX IF NOT EXISTS idx_design_floors_design_id ON design_floors(design_id);
      CREATE INDEX IF NOT EXISTS idx_design_rooms_design_id ON design_rooms(design_id);
      CREATE INDEX IF NOT EXISTS idx_design_room_zones_design_id ON design_room_zones(design_id);
      CREATE INDEX IF NOT EXISTS idx_design_layer_elements_design_id ON design_layer_elements(design_id);
    ` },

    // v152: quote_fees 添加时间戳
    { version: 152, name: 'quote_fees.add_timestamps', sql: `
      ALTER TABLE quote_fees ADD COLUMN created_at DATETIME DEFAULT (bjnow());
      ALTER TABLE quote_fees ADD COLUMN updated_at DATETIME DEFAULT (bjnow());
    ` },

    // v153: design_views 添加 updated_at
    { version: 153, name: 'design_views.add_updated_at', sql: `
      ALTER TABLE design_views ADD COLUMN updated_at DATETIME DEFAULT (bjnow());
    ` },

    // v154: pairing_configs.name 唯一约束
    { version: 154, name: 'pairing_configs.unique_name', sql: `
      CREATE UNIQUE INDEX IF NOT EXISTS idx_pairing_configs_name ON pairing_configs(name);
    ` },

    // v155: designs.design_no — 方案自动编号
    { version: 155, name: 'designs.design_no', sql: `
      ALTER TABLE designs ADD COLUMN design_no TEXT DEFAULT '';
      CREATE INDEX IF NOT EXISTS idx_designs_design_no ON designs(design_no);
    ` },

    // v156: design_operation_logs — 方案操作日志
    { version: 156, name: 'design_operation_logs', sql: `
      CREATE TABLE IF NOT EXISTS design_operation_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        design_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        detail TEXT DEFAULT '',
        created_at TEXT DEFAULT (bjnow())
      );
      CREATE INDEX IF NOT EXISTS idx_op_logs_design ON design_operation_logs(design_id);
      CREATE INDEX IF NOT EXISTS idx_op_logs_time ON design_operation_logs(created_at);
    ` },

    // v157: designs.design_type — 区分报价方案/设计方案，解决 items 字段双格式问题
    { version: 157, name: 'designs.design_type', sql: `
      ALTER TABLE designs ADD COLUMN design_type TEXT DEFAULT 'quote';
    ` },
    { version: 158, name: 'seed_permission_defs', sql: `-- seeded programmatically from PERMISSION_MAP` },
    { version: 159, name: 'seed_role_templates', sql: `-- seeded programmatically: 11 role templates` },
    { version: 160, name: 'seed_system_field_configs', sql: `-- seeded programmatically: 16 system fields → customer_field_configs` },
    { version: 161, name: 'roles.unique_name_is_template', sql: `
      CREATE TABLE roles_new (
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
      INSERT INTO roles_new SELECT * FROM roles;
      DROP TABLE roles;
      ALTER TABLE roles_new RENAME TO roles;
    `},
    { version: 162, name: 'customers.drop_deprecated_cols', sql: `
      ALTER TABLE customers DROP COLUMN source;
      ALTER TABLE customers DROP COLUMN level;
      ALTER TABLE customers DROP COLUMN referrer;
      ALTER TABLE customers DROP COLUMN channel;
      ALTER TABLE customers DROP COLUMN store;
      ALTER TABLE customers DROP COLUMN area;
      ALTER TABLE customers DROP COLUMN appointment_on;
      ALTER TABLE customers DROP COLUMN appointment_status;
    `},
    { version: 163, name: 'customers.rename_and_cleanup', sql: `
      ALTER TABLE customers RENAME COLUMN business_line TO business_category;
      UPDATE customers SET ext_data = json_remove(ext_data, '$.house_layout', '$.designer', '$.salesperson', '$.first_contact_date', '$.store_source', '$.price_level') WHERE ext_data IS NOT NULL AND ext_data != '' AND ext_data != '{}';
      UPDATE customer_field_configs SET field_key = 'business_category' WHERE field_key = 'business_line';
    `},
    { version: 164, name: 'customer_field_configs.user_id', sql: `
      ALTER TABLE customer_field_configs ADD COLUMN user_id INTEGER DEFAULT 0;
      DROP INDEX IF EXISTS idx_cfc_field_key;
      CREATE UNIQUE INDEX idx_cfc_field_key_user ON customer_field_configs(field_key, user_id);
    `},
    { version: 165, name: 'customers.rename_assigned_to', sql: `
      ALTER TABLE customers RENAME COLUMN assigned_to TO customer_manager_id;
      UPDATE roles SET name = '客户经理' WHERE name = '智能顾问';
      UPDATE roles SET name = '客户总经理' WHERE name = '智能顾问经理';
      UPDATE departments SET name = '客户部' WHERE name = '销售部';
    `},
  ];

  // v125 数据迁移: 将现有 category 文本匹配到 product_categories
  const v125applied = db.prepare('SELECT 1 FROM schema_migrations WHERE version = 125').get();
  if (v125applied) {
    const colExists = db.prepare("PRAGMA table_info(product_icons)").all().some(c => c.name === 'category');
    if (colExists) {
      const icons = db.prepare('SELECT id, category FROM product_icons WHERE category IS NOT NULL AND category != \'\' AND category_id IS NULL').all();
      if (icons.length > 0) {
        const updateIcon = db.prepare('UPDATE product_icons SET category_id = ? WHERE id = ?');
        for (const icon of icons) {
          const cat = db.prepare('SELECT id FROM product_categories WHERE name = ? LIMIT 1').get(icon.category);
          if (cat) updateIcon.run(cat.id, icon.id);
        }
        console.log('[Migration] product_icons category → category_id: matched', icons.length, 'icons');
      }
      // v145: 删除旧 category 列
      try {
        db.exec('ALTER TABLE product_icons DROP COLUMN category');
        console.log('[Migration] product_icons dropped category column');
      } catch (e) {
        console.log('[Migration] product_icons DROP COLUMN category skipped (requires SQLite 3.35+)');
      }
    }
  }

  const maxApplied = db.prepare('SELECT COALESCE(MAX(version), 0) as max FROM schema_migrations').get().max;
  const insertMigration = db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)');

  for (const m of migrations) {
    if (m.version <= maxApplied) continue;
    try {
      db.exec(m.sql);
      insertMigration.run(m.version, m.name);
    } catch (e) {
      // Column may already exist from CREATE TABLE (new DB) or DROP COLUMN on missing column
      insertMigration.run(m.version, m.name);
    }
  }

  /* v72: customers table slim-down — migrate old columns to ext_data, rebuild table */
  const v72applied = db.prepare('SELECT 1 FROM schema_migrations WHERE version = 72').get();
  if (!v72applied) {
    const oldCols = db.prepare('PRAGMA table_info(customers)').all().map(c => c.name);
    const dropCols = ['email', 'address', 'community', 'house_number', 'house_area',
      'house_type', 'decoration_style', 'budget', 'category', 'customer_status',
      'delivery_status', 'business_line', 'remark',
      'designer_id', 'advisor_id', 'project_manager_id'];
    const colsToMigrate = dropCols.filter(c => oldCols.includes(c));

    // 1. Migrate dropped column data into ext_data
    if (colsToMigrate.length > 0) {
      const allCustomers = db.prepare('SELECT * FROM customers').all();
      const updateExt = db.prepare('UPDATE customers SET ext_data = ? WHERE id = ?');
      for (const c of allCustomers) {
        let ext = {};
        try { if (c.ext_data) ext = JSON.parse(c.ext_data); } catch { ext = {}; }
        for (const col of colsToMigrate) {
          if (c[col] != null && c[col] !== '') ext[col] = c[col];
        }
        updateExt.run(JSON.stringify(ext), c.id);
      }
    }

    // 2. Rebuild table with slim schema (handles FK constraints that block DROP COLUMN)
    db.exec(`
      CREATE TABLE customers_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_no TEXT UNIQUE,
        tenant_id TEXT NOT NULL DEFAULT 'default',
        name TEXT NOT NULL,
        phone TEXT,
        source TEXT,
        level TEXT,
        follow_status TEXT DEFAULT '未跟进',
        service_status TEXT,
        assigned_to INTEGER,
        ext_data TEXT DEFAULT '{}',
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id),
        FOREIGN KEY (assigned_to) REFERENCES users(id)
      );

      INSERT INTO customers_new (id, customer_no, tenant_id, name, phone, source, level, follow_status, service_status, assigned_to, ext_data, created_by, created_at, updated_at)
      SELECT id, customer_no, COALESCE(tenant_id, 'default'), name, phone, source, level, follow_status, service_status, assigned_to, ext_data, created_by, created_at, updated_at
      FROM customers;

      DROP TABLE customers;
      ALTER TABLE customers_new RENAME TO customers;
    `);

    db.prepare('INSERT INTO schema_migrations (version, name) VALUES (?, ?)').run(72, 'customers.slim');
    console.log('Migration v72 applied: customers table slimmed down');
  }

  // 确保 v72 之后关键列存在（v72 表重建会移除 business_line/project_manager_id）
  // 也兼容 v145 的 community/house_number/address/remark 在 v72 之后被需要
  const ensureCols = [
    { name: 'community',            def: 'TEXT' },
    { name: 'house_number',          def: 'TEXT' },
    { name: 'address',               def: 'TEXT' },
    { name: 'remark',                def: 'TEXT' },
    { name: 'business_line',         def: "TEXT DEFAULT '智能整装'" },
    { name: 'project_manager_id',    def: 'INTEGER REFERENCES users(id)' },
    { name: 'referrer',              def: 'TEXT' },
  ];
  const existingCols = db.prepare('PRAGMA table_info(customers)').all().map(c => c.name);
  for (const col of ensureCols) {
    if (!existingCols.includes(col.name)) {
      try {
        db.exec(`ALTER TABLE customers ADD COLUMN ${col.name} ${col.def}`);
        console.log(`[Init] Added missing column: customers.${col.name}`);
      } catch (e) {
        console.log(`[Init] Failed to add column customers.${col.name}: ${e.message}`);
      }
    }
  }

  // 确保常用过滤列有索引（必须放在 v72 表重建之后）
  const ensureIndexes = [
    'CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON customers(tenant_id)',
    'CREATE INDEX IF NOT EXISTS idx_customers_follow_status ON customers(follow_status)',
    'CREATE INDEX IF NOT EXISTS idx_customers_assigned_to ON customers(assigned_to)',
    'CREATE INDEX IF NOT EXISTS idx_customers_created_by ON customers(created_by)',
    'CREATE INDEX IF NOT EXISTS idx_customer_logs_customer_id ON customer_logs(customer_id)',
  ];
  for (const sql of ensureIndexes) {
    try { db.exec(sql); } catch (e) { /* index may already exist */ }
  }

  // 清理 ext_data 中已提升为实体列的残留值（v72 把它们移入 ext_data，现已恢复为实体列）
  try {
    const cleanupExtKeys = ['business_line', 'project_manager_id'];
    const customersWithExt = db.prepare("SELECT id, ext_data FROM customers WHERE ext_data IS NOT NULL AND ext_data != '' AND ext_data != '{}'").all();
    let cleanedCount = 0;
    for (const c of customersWithExt) {
      let ext = {};
      try { ext = JSON.parse(c.ext_data); } catch { continue; }
      let changed = false;
      for (const key of cleanupExtKeys) {
        if (key in ext) { delete ext[key]; changed = true; }
      }
      if (changed) {
        const remaining = Object.keys(ext).length > 0 ? JSON.stringify(ext) : null;
        db.prepare('UPDATE customers SET ext_data = ? WHERE id = ?').run(remaining, c.id);
        cleanedCount++;
      }
    }
    if (cleanedCount > 0) console.log(`[Init] Cleaned ext_data for ${cleanedCount} customers (business_line/project_manager_id)`);
  } catch (e) { /* non-critical */ }

  /* Data migration: move existing text department values to departments table */
  try {
    const existingDepts = db.prepare("SELECT DISTINCT department FROM users WHERE department IS NOT NULL AND department != ''").all();
    const insertDept = db.prepare('INSERT OR IGNORE INTO departments (name) VALUES (?)');
    const updateUser = db.prepare('UPDATE users SET department_id = (SELECT id FROM departments WHERE name = ?) WHERE department = ? AND department_id IS NULL');
    for (const row of existingDepts) {
      insertDept.run(row.department);
      updateUser.run(row.department, row.department);
    }
  } catch (e) { /* migration already done or failed, continue */ }

  /* Default project categories — 5项目类别 + 节点由 category_nodes 种子补充 */
  const catCount = db.prepare('SELECT COUNT(*) as count FROM project_categories').get();
  if (catCount.count === 0) {
    const insertCat = db.prepare('INSERT INTO project_categories (name, code, description, sort_order) VALUES (?, ?, ?, ?)');
    insertCat.run('智能整装',     'full_smart',    '含装修+智能硬件全流程', 1);
    insertCat.run('标准装修',     'standard',      '标准装修15节点流程（不含智能硬件）', 2);
    insertCat.run('全屋智能',     'smart_home',    '纯智能家居集成，轻量施工+智能安装', 3);
    insertCat.run('智能方案设计', 'smart_design',  '纯设计服务，远程交付', 4);
    insertCat.run('智能硬件',     'smart_hardware', '智能硬件采购发货签收', 5);
    console.log('Default project categories created (5 categories)');
  }

  /* Default dictionaries */
  const dictCount = db.prepare('SELECT COUNT(*) as count FROM dictionaries').get();
  if (dictCount.count === 0) {
    const insertDict = db.prepare('INSERT INTO dictionaries (type, label, value, sort_order) VALUES (?, ?, ?, ?)');
    const dicts = [
      ['business_line', '智能整装', '智能整装', 1],
      ['business_line', '全屋智能', '全屋智能', 2],
      ['business_line', '智能方案设计', '智能方案设计', 3],
      ['business_line', '标准装修', '标准装修', 4],
      ['business_line', '智能硬件', '智能硬件', 5],
      ['customer_category', '资源客户', '资源客户', 1],
      ['customer_category', '意向客户', '意向客户', 2],
      ['customer_category', '签约客户', '签约客户', 3],
      ['customer_category', '丢单客户', '丢单客户', 4],
      ['customer_category', '合作中', '合作中', 5],
      ['customer_category', '终止合作', '终止合作', 6],
      // customer_source / customer_level 已转为自定义字段，由 customer_field_configs 管理
      ['follow_status', '未跟进', '未跟进', 1],
      ['follow_status', '跟进中', '跟进中', 2],
      ['follow_status', '跟进超时', '跟进超时', 3],
      ['follow_status', '暂停中', '暂停中', 4],
      ['follow_status', '已成交', '已成交', 5],
      ['follow_status', '已丢单', '已丢单', 6],
      ['room_type', '客厅', '客厅', 1],
      ['room_type', '卧室', '卧室', 2],
      ['room_type', '厨房', '厨房', 3],
      ['room_type', '卫生间', '卫生间', 4],
      ['room_type', '书房', '书房', 5],
      ['room_type', '阳台', '阳台', 6],
      ['expense_category', '人工费', '人工费', 1],
      ['expense_category', '材料费', '材料费', 2],
      ['expense_category', '设备采购', '设备采购', 3],
      ['expense_category', '运输费', '运输费', 4],
      ['expense_category', '外包费', '外包费', 5],
      ['expense_category', '差旅费', '差旅费', 6],
      ['expense_category', '其他', '其他', 7],
      // appointment_status / store 列已随 v145 删除
      ['payment_method', '现金', '现金', 1],
      ['payment_method', '转账', '转账', 2],
      ['payment_method', '微信', '微信', 3],
      ['payment_method', '支付宝', '支付宝', 4],
      ['settlement_account', '公户-工商银行', '公户-工商银行', 1],
      ['settlement_account', '公户-建设银行', '公户-建设银行', 2],
      ['lost_reason', '价格过高', '价格过高', 1],
      ['lost_reason', '选择竞品', '选择竞品', 2],
      ['lost_reason', '暂无需求', '暂无需求', 3],
      ['lost_reason', '服务不满意', '服务不满意', 4],
      ['project_status', '待启动', '待启动', 1],
      ['project_status', '进行中', '进行中', 2],
      ['project_status', '已完工', '已完工', 3],
      ['project_status', '已验收', '已验收', 4],
      ['project_status', '已结算', '已结算', 5],
      ['project_status', '已暂停', '已暂停', 6],
      ['service_priority', '紧急', '紧急', 1],
      ['service_priority', '高', '高', 2],
      ['service_priority', '普通', '普通', 3],
      ['service_priority', '低', '低', 4],
      ['movement_type', '采购入库', '采购入库', 1],
      ['movement_type', '项目出库', '项目出库', 2],
      ['movement_type', '销售出库', '销售出库', 3],
      ['movement_type', '调拨', '调拨', 4],
      ['movement_type', '领料', '领料', 5],
      ['movement_type', '退货入库', '退货入库', 6],
      ['movement_type', '盘点调整', '盘点调整', 7],
    ];
    const insertMany = db.transaction((items) => {
      for (const item of items) insertDict.run(...item);
    });
    insertMany(dicts);
    console.log('Default dictionaries created');
  }

  // 迁移：跟进状态 - 已暂停 → 跟进超时，新增 暂停中
  const oldPaused = db.prepare("SELECT id FROM dictionaries WHERE type='follow_status' AND label='已暂停'").get();
  if (oldPaused) {
    db.prepare("UPDATE dictionaries SET label='跟进超时', value='跟进超时' WHERE id=?").run(oldPaused.id);
    console.log('Migrated: 已暂停 → 跟进超时');
  }
  const pausedExists = db.prepare("SELECT id FROM dictionaries WHERE type='follow_status' AND label='暂停中'").get();
  if (!pausedExists) {
    const maxSort = db.prepare("SELECT MAX(sort_order) as max FROM dictionaries WHERE type='follow_status'").get();
    db.prepare("INSERT INTO dictionaries (type, label, value, sort_order) VALUES ('follow_status', '暂停中', '暂停中', ?)").run((maxSort.max || 0) + 1);
    console.log('Migrated: 新增 暂停中');
  }

  /* Default warehouses */
  const whCount = db.prepare('SELECT COUNT(*) as count FROM warehouses').get();
  if (whCount.count === 0) {
    db.prepare("INSERT INTO warehouses (name, address, remark) VALUES (?, ?, ?)")
      .run('主仓库', '产业园区A栋', '默认主仓库');
    db.prepare("INSERT INTO warehouses (name, address, remark) VALUES (?, ?, ?)")
      .run('临时仓', '项目现场', '施工现场临时存放');
    console.log('Default warehouses created');
  }

  /* Default finance accounts */
  const faCount = db.prepare('SELECT COUNT(*) as count FROM finance_accounts').get();
  if (faCount.count === 0) {
    db.prepare("INSERT INTO finance_accounts (name, account_type, account_no, balance) VALUES (?, ?, ?, ?)")
      .run('工商银行公户', 'bank', '6222****8888', 0);
    db.prepare("INSERT INTO finance_accounts (name, account_type, account_no, balance) VALUES (?, ?, ?, ?)")
      .run('微信商户', 'wechat', 'wx_*merchant*', 0);
    db.prepare("INSERT INTO finance_accounts (name, account_type, account_no, balance) VALUES (?, ?, ?, ?)")
      .run('现金账户', 'cash', '', 0);
    console.log('Default finance accounts created');
  }

  /* Default category nodes (种子节点：仅当 project_categories 无节点时才插入) */
  const catNodeCount = db.prepare('SELECT COUNT(*) as count FROM category_nodes').get();
  if (catNodeCount.count === 0) {
    // 获取已存在的分类
    const categories = db.prepare('SELECT id, name FROM project_categories WHERE status = 1').all();
    const catMap = {};
    for (const c of categories) catMap[c.name] = c.id;

    const insertNode = db.prepare(
      "INSERT INTO category_nodes (category_id, name, sort_order, estimated_days, is_inspection_needed, is_acceptance_needed, is_signature_needed, estimated_labor_cost, estimated_material_cost, triggers_project_start, triggers_project_finish, triggers_project_acceptance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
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

    for (const [catName, nodes] of Object.entries(SEED_NODES)) {
      const catId = catMap[catName];
      if (!catId) { console.log(`  跳过 "${catName}": 分类不存在于 project_categories`); continue; }
      for (const n of nodes) insertNode.run(catId, ...n);
    }
    console.log('Default category nodes created');
  }

  /* Default product categories and brands */
  const pcCount = db.prepare('SELECT COUNT(*) as count FROM product_categories').get();
  if (pcCount.count === 0) {
    const insertPC = db.prepare("INSERT INTO product_categories (name, parent_id, sort_order) VALUES (?, ?, ?)");
    const cats = [
      ['智能照明', 0, 1],
      ['智能安防', 0, 2],
      ['智能遮阳', 0, 3],
      ['智能环境', 0, 4],
      ['智能影音', 0, 5],
      ['网络设备', 0, 6],
      ['水电材料', 0, 7],
      ['五金工具', 0, 8],
    ];
    for (const c of cats) insertPC.run(...c);
    console.log('Default product categories created');
  }

  const pbCount = db.prepare('SELECT COUNT(*) as count FROM product_brands').get();
  if (pbCount.count === 0) {
    const insertPB = db.prepare("INSERT INTO product_brands (name, sort_order) VALUES (?, ?)");
    const brands = [
      ['Aqara', 1],
      ['Yeelight', 2],
      ['涂鸦智能', 3],
      ['海尔智家', 4],
      ['欧瑞博', 5],
      ['绿米联创', 6],
    ];
    for (const b of brands) insertPB.run(...b);
    console.log('Default product brands created');
  }

  /* Default service status templates */
  const sstCount = db.prepare('SELECT COUNT(*) as count FROM service_status_templates').get();
  if (sstCount.count === 0) {
    const insertSST = db.prepare(
      'INSERT INTO service_status_templates (business_line, node_name, sort_order) VALUES (?, ?, ?)'
    );
    const templates = [
      ['智能整装', '需求对接', 1],
      ['智能整装', '方案设计', 2],
      ['智能整装', '成品保护', 3],
      ['智能整装', '现场交底', 4],
      ['智能整装', '拆除改造', 5],
      ['智能整装', '地暖施工', 6],
      ['智能整装', '水电施工', 7],
      ['智能整装', '防水施工', 8],
      ['智能整装', '吊顶施工', 9],
      ['智能整装', '瓦工施工', 10],
      ['智能整装', '油工施工', 11],
      ['智能整装', '定制安装', 12],
      ['智能整装', '智能硬件采购', 13],
      ['智能整装', '智能硬件安装', 14],
      ['智能整装', '全屋保洁', 15],
      ['智能整装', '全屋调试', 16],
      ['智能整装', '交付使用', 17],
      ['全屋智能', '需求对接', 1],
      ['全屋智能', '方案设计', 2],
      ['全屋智能', '现场交底', 3],
      ['全屋智能', '水电施工', 4],
      ['全屋智能', '智能硬件安装全屋调试', 5],
      ['全屋智能', '交付使用', 6],
      ['智能方案设计', '需求对接', 1],
      ['智能方案设计', '方案设计', 2],
      ['智能方案设计', '远程现场交底', 3],
      ['标准装修', '需求对接', 1],
      ['标准装修', '方案设计', 2],
      ['标准装修', '成品保护', 3],
      ['标准装修', '现场交底', 4],
      ['标准装修', '拆除改造', 5],
      ['标准装修', '地暖施工', 6],
      ['标准装修', '水电施工', 7],
      ['标准装修', '防水施工', 8],
      ['标准装修', '吊顶施工', 9],
      ['标准装修', '瓦工施工', 10],
      ['标准装修', '油工施工', 11],
      ['标准装修', '定制安装', 12],
      ['标准装修', '五金灯具安装', 13],
      ['标准装修', '全屋保洁', 14],
      ['标准装修', '交付使用', 15],
      ['智能硬件', '需求对接', 1],
      ['智能硬件', '智能硬件备货', 2],
      ['智能硬件', '智能硬件发货', 3],
      ['智能硬件', '智能硬件签收', 4],
    ];
    for (const t of templates) insertSST.run(...t);
    console.log('Default service status templates created');
  }

  /* Default follow_status templates (always fix these 6 values) */
  const followSstCount = db.prepare("SELECT COUNT(*) as count FROM service_status_templates WHERE parent_type='follow_status'").get();
  if (followSstCount.count === 0) {
    const insertFollowSST = db.prepare(
      "INSERT INTO service_status_templates (business_line, parent_type, node_name, sort_order, color) VALUES (?, 'follow_status', ?, ?, ?)"
    );
    const followTemplates = [
      ['follow_status', '未跟进', 1, '#8c8c8c'],
      ['follow_status', '跟进中', 2, '#1677ff'],
      ['follow_status', '跟进超时', 3, '#faad14'],
      ['follow_status', '暂停中', 4, '#722ed1'],
      ['follow_status', '已成交', 5, '#52c41a'],
      ['follow_status', '已丢单', 6, '#ff4d4f'],
    ];
    for (const t of followTemplates) insertFollowSST.run(...t);
    console.log('Default follow_status templates created');
  }

  /* Default status category configs */
  const sccCount = db.prepare('SELECT COUNT(*) as count FROM status_category_configs').get();
  if (sccCount.count === 0) {
    const insertSCC = db.prepare('INSERT INTO status_category_configs (parent_type, visible, required) VALUES (?, 1, 0)');
    insertSCC.run('follow_status');
    insertSCC.run('business_status');
    console.log('Default status category configs created');
  }

  /* 开发用默认 License Key（仅首次初始化） */
  const lkCount = db.prepare('SELECT COUNT(*) as count FROM license_keys').get();
  if (lkCount.count === 0) {
    const devKey = 'DEV-0000-0000-000000000000';
    const keyHash = require('../utils/license').hashLicenseKey(devKey);
    db.prepare("INSERT INTO license_keys (key_hash, tier, max_users, duration_days, status) VALUES (?, 'enterprise', 10, 36500, 'unused')").run(keyHash);
    console.log('[Seed] Default dev license key created: DEV-0000-0000-000000000000 (Enterprise, 10 users, 100 years)');
  }

  /* Default design views */
  const dvCount = db.prepare('SELECT COUNT(*) as count FROM design_views').get();
  if (dvCount.count === 0) {
    const insertDV = db.prepare(
      "INSERT INTO design_views (name, filter_categories, description, sort_order) VALUES (?, ?, ?, ?)"
    );
    insertDV.run('全部设备', '[]', '全部智能设备总览图', 1);
    insertDV.run('开关布局', '["开关类"]', '全屋开关面板布局方案', 2);
    insertDV.run('灯光布局', '["灯光类"]', '全屋灯光设备布局方案', 3);
    insertDV.run('网络覆盖', '["网络类"]', '全屋网络设备覆盖方案', 4);
    insertDV.run('智能设备', '["智能类"]', '智能传感器、中控、窗帘电机布局', 5);
    console.log('Default design views created');
  }

  /* Migration: customer_attachments */
  try {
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
    console.log('[Migration] customer_attachments table ready');
  } catch (e) {
    console.log('[Migration] customer_attachments:', e.message);
  }

  // vXXX: 电商抓取历史
  try {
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
    console.log('[Migration] scrape_history table ready');
  } catch (e) {
    console.log('[Migration] scrape_history:', e.message);
  }

  // vXXX: inspection_photos 表（巡检照片）
  try {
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
    console.log('[Migration] inspection_photos table ready');
  } catch (e) {
    console.log('[Migration] inspection_photos:', e.message);
  }

  // vXXX: customer_field_configs.field_key 唯一约束
  try {
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_cfc_field_key_user ON customer_field_configs(field_key, user_id)');
  } catch (e) { console.log('[Migration] cfc unique index:', e.message); }

  // vXXX: 客户字段初始默认配置（仅全新安装时插入）
  try {
    const count = db.prepare('SELECT COUNT(*) as cnt FROM customer_field_configs').get();
    if (count.cnt === 0) {
      const pg = (cpDisp, cpSearch, mcDisp, mcSearch, acDisp) => {
        const o = {};
        if (cpDisp !== undefined) o.customer_pool = { display: cpDisp, search: cpSearch };
        if (mcDisp !== undefined) o.my_customers = { display: mcDisp, search: mcSearch };
        if (acDisp !== undefined) o.add_customer = { display: acDisp };
        return JSON.stringify(o);
      };
      // [field_key, field_label, field_type, section, sort_order, page_config]
      const fields = [
        // 基本信息 — sort_order 按客户池默认排列
        ['name',           '客户姓名',   'text',   '基本信息', 0,  pg(true,true)],
        ['phone',          '电话',       'text',   '基本信息', 1,  pg(true,true)],
        ['business_category',  '业务类别',   'select', '基本信息', 5,  pg(true,true,  undefined,undefined,  true)],
        ['customer_manager_id', '客户经理', 'select', '基本信息', 11, pg(true,true,  undefined,undefined,  false)],
        ['creator_name',   '创建者',     'text',   '基本信息', 7,  pg(true,false,  false,false,  false)],
        ['customer_demand','客户需求',   'checklist', '拓展信息', 14, pg(false,false)],
        // 房屋信息
        ['house_number',   '户号',       'text',   '房屋信息', 2,  pg(true,false,  true,false,  true)],
        ['community',      '小区',       'text',   '房屋信息', 3,  pg(true,false,  true,false,  true)],
        ['address',        '地址',       'text',   '房屋信息', 4,  pg(true,false,  true,false,  true)],
        // 状态信息
        ['follow_status',  '跟进状态',   'select', '状态信息', 9,  pg(true,false)],
        ['lost_reason',    '丢单原因',   'select', '状态信息', 12, pg(false,false)],
        ['service_status', '服务状态',   'select', '状态信息', 13, pg(false,false)],
        // 列表
        ['created_at',     '创建时间',   'date',   '列表',    8,  pg(true,false,  false,false)],
        ['updated_at',     '更新时间',   'date',   '列表',    6,  pg(true,false)],
        ['last_follow_time','上次跟进时间','date',  '列表',    10, pg(true,true,  true,true)],
        ['attachments',   '附件上传',   'number', '拓展信息', 15, pg(false,false,  true,false)],
      ];
      const REQUIRED_FIELDS = new Set(['name']);
      const insert = db.prepare(
        'INSERT INTO customer_field_configs (field_key, field_label, field_type, section, is_filterable, visible, required, sort_order, page_config, user_id, category) VALUES (?,?,?,?, 1,1, ?, ?,?, 0, \'system\')'
      );
      for (const f of fields) insert.run(...f, REQUIRED_FIELDS.has(f[0]) ? 1 : 0);
      console.log('[Seed] 16 system fields seeded with page_config + sort_order');
    }
  } catch (e) { console.log('[Seed] customer field configs:', e.message); }

  // v145 数据迁移: ext_data 字段提升到实体列 + 删除僵尸列
  const v145applied = db.prepare('SELECT 1 FROM schema_migrations WHERE version = 145').get();
  if (v145applied) {
    try {
      const updateStmt = db.prepare(`
        UPDATE customers SET community = ?, house_number = ?, address = ?, remark = ? WHERE id = ?
      `);

      const allCustomers = db.prepare('SELECT id, ext_data FROM customers').all();
      let migratedCount = 0;

      for (const c of allCustomers) {
        let ext = {};
        if (c.ext_data) { try { ext = JSON.parse(c.ext_data); } catch {} }

        const community = ext.community || null;
        const house_number = ext.house_number || null;
        let address = ext.address || ext.detail_address || null;
        if (ext.address && ext.detail_address && ext.address !== ext.detail_address) {
          address = ext.address + ' ' + ext.detail_address;
        }
        const remark = ext.remark || null;

        if (community || house_number || address || remark) {
          updateStmt.run(community, house_number, address, remark, c.id);
          migratedCount++;
        }

        delete ext.community;
        delete ext.house_number;
        delete ext.address;
        delete ext.detail_address;
        delete ext.remark;
        delete ext.house_layout;
        delete ext.designer;
        delete ext.salesperson;
        delete ext.first_contact_date;
        delete ext.store_source;
        delete ext.price_level;

        const remaining = Object.keys(ext).length > 0 ? JSON.stringify(ext) : null;
        db.prepare('UPDATE customers SET ext_data = ? WHERE id = ?').run(remaining, c.id);
      }

      if (migratedCount > 0) {
        console.log('[Migration v145] Extracted ' + migratedCount + ' customers ext_data to entity columns');
      }

      // 删除僵尸列
      const zombieCols = ['channel', 'store', 'area', 'appointment_on', 'appointment_status'];
      for (const col of zombieCols) {
        try {
          db.exec('ALTER TABLE customers DROP COLUMN ' + col);
          console.log('[Migration v145] Dropped column: ' + col);
        } catch (e) {
          console.log('[Migration v145] DROP COLUMN ' + col + ' skipped: ' + e.message);
        }
      }
    } catch (e) {
      console.log('[Migration v145] Data migration error: ' + e.message);
    }
  }

  // ----- v160: 系统字段配置种子（16个系统字段持久化到 customer_field_configs）-----
  try {
    const pg = (cpDisp, cpSearch, mcDisp, mcSearch, acDisp) => JSON.stringify({
      ...(cpDisp !== undefined ? { customer_pool: { display: cpDisp, search: cpSearch } } : {}),
      ...(mcDisp !== undefined ? { my_customers: { display: mcDisp, search: mcSearch } } : {}),
      ...(acDisp !== undefined ? { add_customer: { display: acDisp } } : {}),
    });
    const systemFields = [
      ['name',           '客户姓名',   'text',   '基本信息', 0,  pg(true,true)],
      ['phone',          '电话',       'text',   '基本信息', 1,  pg(true,true)],
      ['business_category',  '业务类别',   'select', '基本信息', 5,  pg(true,true,  undefined,undefined,  true)],
      ['customer_manager_id', '客户经理', 'select', '基本信息', 11, pg(true,true,  undefined,undefined,  false)],
      ['creator_name',   '创建者',     'text',   '基本信息', 7,  pg(true,false,  false,false,  false)],
      ['customer_demand','客户需求',   'checklist', '拓展信息', 14, pg(false,false)],
      ['house_number',   '户号',       'text',   '房屋信息', 2,  pg(true,false,  true,false,  true)],
      ['community',      '小区',       'text',   '房屋信息', 3,  pg(true,false,  true,false,  true)],
      ['address',        '地址',       'text',   '房屋信息', 4,  pg(true,false,  true,false,  true)],
      ['follow_status',  '跟进状态',   'select', '状态信息', 9,  pg(true,false)],
      ['lost_reason',    '丢单原因',   'select', '状态信息', 12, pg(false,false)],
      ['service_status', '服务状态',   'select', '状态信息', 13, pg(false,false)],
      ['created_at',     '创建时间',   'date',   '列表',    8,  pg(true,false,  false,false)],
      ['updated_at',     '更新时间',   'date',   '列表',    6,  pg(true,false)],
      ['last_follow_time','上次跟进时间','date',  '列表',    10, pg(true,true,  true,true)],
      ['attachments',   '附件上传',   'number', '拓展信息', 15, pg(false,false,  true,false)],
    ];
    const upsert = db.prepare(
      `INSERT OR IGNORE INTO customer_field_configs (field_key, field_label, field_type, section, is_filterable, visible, required, sort_order, page_config, user_id, category)
       VALUES (?,?,?,?, 1,1, ?, ?,?, 0, 'system')`
    );
    const REQ = new Set(['name']);
    for (const f of systemFields) upsert.run(...f, REQ.has(f[0]) ? 1 : 0);
    console.log('[Seed v160] 16 system fields upserted to customer_field_configs');
  } catch (e) {
    console.log('[Seed v160] system field configs skipped:', e.message);
  }

  // 工作室版：无需权限码和角色模板种子数据

  return db;
}

module.exports = { initDatabase, DB_PATH };

