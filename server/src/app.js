process.env.TZ = 'Asia/Shanghai';
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { authMiddleware } = require('./middleware/auth');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 单数据库直连
const dbPath = process.env.DB_PATH || path.join(dataDir, 'smarthome.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// 注册 bjnow() 函数
db.function('bjnow', () => {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
});

// 初始化表结构
const { initV2 } = require('./db/init_v2');
initV2(db);
console.log('Database initialized:', dbPath);

// 单库注入中间件 — 所有路由通过 req.db 获取数据库
app.use('/api', (req, res, next) => {
  req.db = db;
  next();
});

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:5173'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Public routes
const authRouter = require('./routes/auth');
app.use('/api/auth', authRouter);

// Protected routes - V1 (existing)
const customersRouter = require('./routes/customers');
const projectsRouter = require('./routes/projects');
const designsRouter = require('./routes/designs');
const quotesRouter = require('./routes/quotes');
const productsRouter = require('./routes/products');
const productsBatchRouter = require('./routes/productsBatch');
const productsImagesRouter = require('./routes/productsImages');


// Protected routes - V2 (new)
const projectCategoriesRouter = require('./routes/projectCategories');
const categoryNodesRouter = require('./routes/categoryNodes');
const projectNodesRouter = require('./routes/projectNodes');
const projectExpensesRouter = require('./routes/projectExpenses');
const warehousesRouter = require('./routes/warehouses');
const inventoryRouter = require('./routes/inventory');
const stockMovementsRouter = require('./routes/stockMovements');
const suppliersRouter = require('./routes/suppliers');
const purchaseOrdersRouter = require('./routes/purchaseOrders');
const supplierQuotationsRouter = require('./routes/supplierQuotations');
const serviceTicketsRouter = require('./routes/serviceTickets');
const serviceTemplatesRouter = require('./routes/serviceTemplates');
const serviceFeeConfigRouter = require('./routes/serviceFeeConfig');
const productWarrantiesRouter = require('./routes/productWarranties');
const inspectionTemplatesRouter = require('./routes/inspectionTemplates');
const acceptanceTemplatesRouter = require('./routes/acceptanceTemplates');
const contractSealsRouter = require('./routes/contractSeals');
const contractTemplatesRouter = require('./routes/contractTemplates');
const contractsRouter = require('./routes/contracts');
const contractSettingsRouter = require('./routes/contractSettings');
const financeAccountsRouter = require('./routes/financeAccounts');
const financeTransactionsRouter = require('./routes/financeTransactions');
const dailyFinanceRouter = require('./routes/dailyFinance');
const financeEntryRouter = require('./routes/financeEntry');
const financeProjectRouter = require('./routes/financeProject');
const financeArApRouter = require('./routes/financeArAp');
const financeInvoicesRouter = require('./routes/financeInvoices');
const financeReportsRouter = require('./routes/financeReports');
const productCategoriesRouter = require('./routes/productCategories');
const productBrandsRouter = require('./routes/productBrands');
const designTemplatesRouter = require('./routes/designTemplates');
const pairingConfigsRouter = require('./routes/pairingConfigs');
const designViewsRouter = require('./routes/designViews');
const designFloorsRouter = require('./routes/designFloors');
const usersRouter = require('./routes/users');
const customerFieldConfigsRouter = require('./routes/customerFieldConfigs');
const searchFieldConfigsRouter = require('./routes/searchFieldConfigs');
const renovationQuotesRouter = require('./routes/renovationQuotes');
const renovationPackagesRouter = require('./routes/renovationPackages');
const renovationMaterialsRouter = require('./routes/renovationMaterials');
const renovationTemplatesRouter = require('./routes/renovationTemplates');
const renovationPlansRouter = require('./routes/renovationPlans');
const renovationSettingsRouter = require('./routes/renovationSettings');

const dictionariesRouter = require('./routes/dictionaries');
const projectInspectionsRouter = require('./routes/projectInspections');
const projectAcceptancesRouter = require('./routes/projectAcceptances');
const customerSignaturesRouter = require('./routes/customerSignatures');
const serviceStatusTemplatesRouter = require('./routes/serviceStatusTemplates');
const statusCategoryConfigsRouter = require('./routes/statusCategoryConfigs');
const productImagesRouter = require('./routes/productImages');
const productIconsRouter = require('./routes/productIcons');
const productSpecsRouter = require('./routes/productSpecs');
const aiConfigRouter = require('./routes/aiConfig');
const uploadRouter = require('./routes/upload');
const designDraftsRouter = require('./routes/designDrafts');
const projectTodosRouter = require('./routes/projectTodos');
const projectRequirementsRouter = require('./routes/projectRequirements');
const projectNodeFilesRouter = require('./routes/projectNodeFiles');
const ocrRouter = require('./routes/ocr');
const customerAttachmentsRouter = require('./routes/customerAttachments');
const exportImagesRouter = require('./routes/exportImages');
const exportTemplatesRouter = require('./routes/exportTemplates');
const schedulesRouter = require('./routes/schedules');

// Auth middleware
app.use('/api', authMiddleware);

// V1 route registration
app.use('/api/customers', customerAttachmentsRouter);  // 必须放在 customersRouter 之前，确保 /:id/attachments 优先匹配
app.use('/api/customers', customersRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/designs', designsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/products', productsRouter);
app.use('/api/products', productsBatchRouter);
app.use('/api/products', productsImagesRouter);


// V2 route registration
app.use('/api/project-categories', projectCategoriesRouter);
app.use('/api/category-nodes', categoryNodesRouter);
app.use('/api/project-nodes', projectNodesRouter);
app.use('/api/project-expenses', projectExpensesRouter);
app.use('/api/warehouses', warehousesRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/stock-movements', stockMovementsRouter);
app.use('/api/suppliers', suppliersRouter);
app.use('/api/purchase-orders', purchaseOrdersRouter);
app.use('/api/supplier-quotations', supplierQuotationsRouter);
app.use('/api/service-tickets', serviceTicketsRouter);
app.use('/api/service-templates', serviceTemplatesRouter);
app.use('/api/inspection-templates', inspectionTemplatesRouter);
app.use('/api/acceptance-templates', acceptanceTemplatesRouter);
app.use('/api/contract-seals', contractSealsRouter);
app.use('/api/contract-templates', contractTemplatesRouter);
app.use('/api/contracts', contractsRouter);
app.use('/api/contract-settings', contractSettingsRouter);
app.use('/api/finance-accounts', financeAccountsRouter);
app.use('/api/finance-transactions', financeTransactionsRouter);
app.use('/api/daily-finance', dailyFinanceRouter);
app.use('/api/finance/entry', financeEntryRouter);
app.use('/api/finance/project', financeProjectRouter);
app.use('/api/finance-ar-ap', financeArApRouter);
app.use('/api/finance-invoices', financeInvoicesRouter);
app.use('/api/finance-reports', financeReportsRouter);
app.use('/api/product-categories', productCategoriesRouter);
app.use('/api/product-brands', productBrandsRouter);
app.use('/api/design-templates', designTemplatesRouter);
app.use('/api/pairing-configs', pairingConfigsRouter);
app.use('/api/design-views', designViewsRouter);
app.use('/api/design-floors', designFloorsRouter);
app.use('/api/design-room-zones', require('./routes/designRoomZones'));
app.use('/api/design-models', require('./routes/designModels'));
app.use('/api/design-layer-elements', require('./routes/designLayerElements'));
app.use('/api/users', usersRouter);
app.use('/api/customer-field-configs', customerFieldConfigsRouter);
app.use('/api/search-field-configs', searchFieldConfigsRouter);
app.use('/api/renovation-quotes', renovationQuotesRouter);
app.use('/api/renovation-packages', renovationPackagesRouter);
app.use('/api/renovation-materials', renovationMaterialsRouter);
app.use('/api/renovation-templates', renovationTemplatesRouter);
app.use('/api/renovation-plans', renovationPlansRouter);
app.use('/api/renovation-settings', renovationSettingsRouter);

app.use('/api/dictionaries', dictionariesRouter);
app.use('/api/project-inspections', projectInspectionsRouter);
app.use('/api/project-acceptances', projectAcceptancesRouter);
app.use('/api/customer-signatures', customerSignaturesRouter);
app.use('/api/service-status-templates', serviceStatusTemplatesRouter);
app.use('/api/service-fee-config', serviceFeeConfigRouter);
app.use('/api/product-warranties', productWarrantiesRouter);
app.use('/api/status-category-configs', statusCategoryConfigsRouter);
app.use('/api/product-images', productImagesRouter);
app.use('/api/product-icons', productIconsRouter);
app.use('/api/product-specs', productSpecsRouter);
app.use('/api/ai-config', aiConfigRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/design-drafts', designDraftsRouter);
app.use('/api/project-todos', projectTodosRouter);
app.use('/api/project-requirements', projectRequirementsRouter);
app.use('/api/project-node-files', projectNodeFilesRouter);
app.use('/api/ocr', ocrRouter);
app.use('/api/export-images', exportImagesRouter);
app.use('/api/export-templates', exportTemplatesRouter);
app.use('/api/schedules', schedulesRouter);

// AI Gateway
app.use('/api/ai', require('./routes/aiGateway'));

// 兼容路由 - qianduan使用不同路径
// /api/finance/daily → dailyFinance
app.use('/api/finance/daily', dailyFinanceRouter);
// /api/finance/flow → financeTransactions
app.use('/api/finance/flow', financeTransactionsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Production mode: serve frontend build
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(clientDist, 'index.html'));
      }
    });
    console.log('Serving frontend from:', clientDist);
  }
}

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Studio Server running on port ${PORT}`);
  console.log(`API base URL: http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down...');
  if (db && db.close) db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down...');
  if (db && db.close) db.close();
  process.exit(0);
});
