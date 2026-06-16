# 墅爱智装工作室版 — 精简实施计划

> **For agentic workers:** 按任务顺序执行。步骤使用 `- [ ]` 语法跟踪。每个任务完成后运行验证。

**Goal:** 从母项目完整版精简为工作室版：去权限/多租户/统计/系统管理，单SQLite直连

**Architecture:** 后端 Express + better-sqlite3 单库直连；前端 React+Antd，去权限组件包裹，纯页面路由

**Tech Stack:** Node.js, Express, better-sqlite3, React 19, Antd 6, Vite 8

---

## Phase 1: 后端精简

### Task 1.1: 简化 app.js — 去中间件 + 单库直连

**Files:**
- Modify: `server/src/app.js`

**目标：** 用单 SQLite 直连替代 dbRouter，去 tenantIdentify + featureFlag + permission 中间件

- [ ] **Step 1: 重写 app.js**

将整个 app.js 替换为：

```js
process.env.TZ = 'Asia/Shanghai';
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { authMiddleware } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// 单数据库直连
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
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

// 单库注入中间件
app.use('/api', (req, res, next) => {
  req.db = db;
  next();
});

app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:5173'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Public routes
app.use('/api/auth', require('./routes/auth'));

// JWT auth (仅验证登录，不检查权限)
app.use('/api', authMiddleware);

// ===== 保留的业务路由 =====
// 客户
app.use('/api/customers', require('./routes/customerAttachments'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/customer-field-configs', require('./routes/customerFieldConfigs'));
app.use('/api/customer-signatures', require('./routes/customerSignatures'));
app.use('/api/search-field-configs', require('./routes/searchFieldConfigs'));

// 方案
app.use('/api/designs', require('./routes/designs'));
app.use('/api/design-templates', require('./routes/designTemplates'));
app.use('/api/design-drafts', require('./routes/designDrafts'));
app.use('/api/design-views', require('./routes/designViews'));
app.use('/api/design-floors', require('./routes/designFloors'));
app.use('/api/design-room-zones', require('./routes/designRoomZones'));
app.use('/api/design-models', require('./routes/designModels'));
app.use('/api/design-layer-elements', require('./routes/designLayerElements'));
app.use('/api/pairing-configs', require('./routes/pairingConfigs'));
app.use('/api/quotes', require('./routes/quotes'));
app.use('/api/export-images', require('./routes/exportImages'));
app.use('/api/export-templates', require('./routes/exportTemplates'));

// 装修
app.use('/api/renovation-quotes', require('./routes/renovationQuotes'));
app.use('/api/renovation-plans', require('./routes/renovationPlans'));
app.use('/api/renovation-templates', require('./routes/renovationTemplates'));
app.use('/api/renovation-packages', require('./routes/renovationPackages'));
app.use('/api/renovation-materials', require('./routes/renovationMaterials'));
app.use('/api/renovation-settings', require('./routes/renovationSettings'));

// 项目
app.use('/api/projects', require('./routes/projects'));
app.use('/api/project-categories', require('./routes/projectCategories'));
app.use('/api/category-nodes', require('./routes/categoryNodes'));
app.use('/api/project-nodes', require('./routes/projectNodes'));
app.use('/api/project-expenses', require('./routes/projectExpenses'));
app.use('/api/project-inspections', require('./routes/projectInspections'));
app.use('/api/project-acceptances', require('./routes/projectAcceptances'));
app.use('/api/project-todos', require('./routes/projectTodos'));
app.use('/api/project-requirements', require('./routes/projectRequirements'));
app.use('/api/project-node-files', require('./routes/projectNodeFiles'));
app.use('/api/inspection-templates', require('./routes/inspectionTemplates'));
app.use('/api/acceptance-templates', require('./routes/acceptanceTemplates'));
app.use('/api/status-category-configs', require('./routes/statusCategoryConfigs'));

// 产品
app.use('/api/products', require('./routes/products'));
app.use('/api/products', require('./routes/productsBatch'));
app.use('/api/products', require('./routes/productsImages'));
app.use('/api/product-categories', require('./routes/productCategories'));
app.use('/api/product-brands', require('./routes/productBrands'));
app.use('/api/product-images', require('./routes/productImages'));
app.use('/api/product-icons', require('./routes/productIcons'));
app.use('/api/product-specs', require('./routes/productSpecs'));
app.use('/api/product-warranties', require('./routes/productWarranties'));

// 供应链
app.use('/api/warehouses', require('./routes/warehouses'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/stock-movements', require('./routes/stockMovements'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/purchase-orders', require('./routes/purchaseOrders'));
app.use('/api/supplier-quotations', require('./routes/supplierQuotations'));

// 合同
app.use('/api/contracts', require('./routes/contracts'));
app.use('/api/contract-seals', require('./routes/contractSeals'));
app.use('/api/contract-templates', require('./routes/contractTemplates'));
app.use('/api/contract-settings', require('./routes/contractSettings'));

// 售后
app.use('/api/service-tickets', require('./routes/serviceTickets'));
app.use('/api/service-templates', require('./routes/serviceTemplates'));
app.use('/api/service-status-templates', require('./routes/serviceStatusTemplates'));
app.use('/api/service-fee-config', require('./routes/serviceFeeConfig'));

// 财务
app.use('/api/finance-accounts', require('./routes/financeAccounts'));
app.use('/api/finance-transactions', require('./routes/financeTransactions'));
app.use('/api/daily-finance', require('./routes/dailyFinance'));
app.use('/api/finance/entry', require('./routes/financeEntry'));
app.use('/api/finance/project', require('./routes/financeProject'));
app.use('/api/finance-ar-ap', require('./routes/financeArAp'));
app.use('/api/finance-invoices', require('./routes/financeInvoices'));
app.use('/api/finance-reports', require('./routes/financeReports'));

// 通用
app.use('/api/users', require('./routes/users'));
app.use('/api/dictionaries', require('./routes/dictionaries'));
app.use('/api/schedules', require('./routes/schedules'));
app.use('/api/upload', require('./routes/upload'));
app.use('/api/ai', require('./routes/aiGateway'));
app.use('/api/ai-keys', require('./routes/tenantAiKeys'));
app.use('/api/ai-config', require('./routes/aiConfig'));
app.use('/api/ocr', require('./routes/ocr'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ code: 500, message: '服务器内部错误' });
});

// Production: serve frontend
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api')) res.sendFile(path.join(clientDist, 'index.html'));
    });
  }
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Studio Server running on port ${PORT}`);
});
```

- [ ] **Step 2: 验证 — 启动后端**

```bash
cd server && node src/app.js
```

验证控制台输出 `Studio Server running on port 3000`，无报错。

---

### Task 1.2: 删除不需要的后端路由文件

**Files:** 删除以下文件

- [ ] **Step 1: 删除路由文件**

```bash
cd "F:\shuaizhineng-studio\server\src\routes"
rm stats.js roles.js departments.js featureFlags.js subscriptions.js fieldPermissions.js scraper.js scrapeTaskManager.js dashboards.js tenantAiKeys.js platforms.js
```

- [ ] **Step 2: 删除不需要的中间件文件**

```bash
cd "F:\shuaizhineng-studio\server\src\middleware"
rm tenantIdentify.js featureFlag.js permission.js
```

- [ ] **Step 3: 删除不再需要的工具文件**

```bash
cd "F:\shuaizhineng-studio\server\src\utils"
rm featureFlags.js
```

- [ ] **Step 4: 删除 dbRouter.js（已被 app.js 直连替代）**

```bash
cd "F:\shuaizhineng-studio\server\src"
rm dbRouter.js
```

---

### Task 1.3: 简化 auth 中间件

**Files:**
- Modify: `server/src/middleware/auth.js`

- [ ] **Step 1: 替换 auth.js**

权限验证逻辑全部去掉，只保留 JWT 令牌签发和验证：

```js
const jwt = require('jsonwebtoken');

if (!process.env.JWT_SECRET) { throw new Error('JWT_SECRET must be set in server/.env'); }
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const AUTH_WHITELIST = [
  '/auth/login', '/auth/wx-login', '/auth/wechat-login',
  '/auth/register', '/license/activate', '/license/status', '/health',
];

function authMiddleware(req, res, next) {
  if (AUTH_WHITELIST.some(p => req.path.startsWith(p))) return next();

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: '未登录或token已过期' });
  }

  try {
    const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ code: 401, message: 'token无效或已过期' });
  }
}

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

module.exports = { authMiddleware, generateToken, JWT_SECRET };
```

- [ ] **Step 2: 验证**

```bash
cd server && node -e "const { generateToken } = require('./src/middleware/auth'); console.log(generateToken({id:1,username:'test'}));"
```

应输出 JWT token 字符串，无报错。

---

### Task 1.4: 简化 auth 路由 — 去权限相关逻辑

**Files:**
- Modify: `server/src/routes/auth.js`

- [ ] **Step 1: 读取 auth.js**（已在上文读取），识别需要修改的部分

需要简化的点：
- `getSubscriptionInfo` 函数去掉（不再查 subscriptions/feature_flags 表）
- 登录接口里不再查 roles/permissions
- token payload 只包含 `{ id, username, display_name, phone }`，不含 `tenant_id`/`tier`/`feature_flags`/`permissions`

- [ ] **Step 2: 修改登录接口**

在 `server/src/routes/auth.js` 中找到 `router.post('/login', ...)` 处理函数，将其替换为：

```js
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
  }
  const db = req.db; // 单库直连，直接使用
  
  const user = db.prepare('SELECT id, username, password, display_name, phone, status FROM users WHERE username = ? AND status = 1').get(username);
  if (!user) return res.status(401).json({ code: 401, message: '用户名或密码错误' });
  
  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) return res.status(401).json({ code: 401, message: '用户名或密码错误' });
  
  // 工作室版：登录即全功能，无权限字段
  const tokenPayload = {
    id: user.id,
    username: user.username,
    display_name: user.display_name || user.username,
    phone: user.phone || '',
  };
  const token = generateToken(tokenPayload);
  
  // 管理会话
  manageUserSessions(db, user.id, token, req);
  
  // 更新最后登录时间
  db.prepare('UPDATE users SET last_login = bjnow() WHERE id = ?').run(user.id);
  
  res.json({
    code: 200,
    data: {
      token,
      user: { ...tokenPayload },
    },
  });
});
```

- [ ] **Step 3: 去掉 getSubscriptionInfo 相关调用**

删除 auth.js 顶部对 `getTierDefaults`, `mergeTenantFlags` 的导入。

- [ ] **Step 4: 清理 register 路由**

查找 `router.post('/register', ...)`，去掉其中 `tenant_id` / `role` 相关逻辑。如果工作室版不需要注册功能，保留但简化为仅创建用户。

---

### Task 1.5: 清理路由文件中的 permission 引用

**Files:** 所有 `server/src/routes/*.js` 文件中使用 `createPermissionMiddleware` 的地方

- [ ] **Step 1: 查找所有引用 permission 的文件**

```bash
cd server/src/routes && grep -l "createPermissionMiddleware" *.js
```

- [ ] **Step 2: 逐个文件去除 permission 包裹**

对每个文件，将：
```js
const { createPermissionMiddleware } = require('../middleware/permission');
router.get('/', createPermissionMiddleware('xxx:list'), (req, res) => {...});
```
改为：
```js
// 工作室版：去权限
router.get('/', (req, res) => {...});
```

即：删除 `require('../middleware/permission')` 导入，去掉所有 `createPermissionMiddleware('...')` 包裹。

> **注意：** 如果文件内同时被删除（在 Task 1.2 已删），则跳过。

- [ ] **Step 3: 特殊处理 — 有 permission 中间件分发的文件**

查找使用了 `createPermissionMiddleware` 做路由级权限分发的文件（如项目路由区分 list/add/edit），统一去掉该中间件参数。

---

## Phase 2: 前端精简

### Task 2.1: 去除权限组件链

**Files:**
- Modify: `client/src/App.jsx`
- Modify: `client/src/layouts/MainLayout.jsx`
- Delete: `client/src/components/PermRoute.jsx`
- Delete: `client/src/components/PermissionGuard.jsx`
- Delete: `client/src/components/PermissionButton.jsx`
- Delete: `client/src/contexts/PermissionContext.jsx`
- Delete: `client/src/hooks/usePermission.js`

- [ ] **Step 1: 删除权限组件文件**

```bash
cd "F:\shuaizhineng-studio\client\src"
rm components/PermRoute.jsx components/PermissionGuard.jsx components/PermissionButton.jsx contexts/PermissionContext.jsx hooks/usePermission.js
```

- [ ] **Step 2: 修改 App.jsx — 去掉 PermissionProvider 和 PermRoute**

将 App.jsx 中：
```jsx
import { PermissionProvider } from './contexts/PermissionContext';
import PermRoute from './components/PermRoute';
```

删除这两行。将：
```jsx
<PermissionProvider>
  <MainLayout />
</PermissionProvider>
```
改为：
```jsx
<MainLayout />
```

将所有 `<PermRoute permission="..."><Page /></PermRoute>` 改为直接 `<Page />`。
同时删除对 Statistics、System 页面的 import 和路由（后续 Task 2.2 处理）。

- [ ] **Step 3: 修改 MainLayout.jsx — 去掉权限过滤和 FeatureFlag 过滤**

删除 `MainLayout.jsx` 中的：
- `userPermissions` 变量和相关权限计算逻辑
- `menuPermMap` 对象
- `filterByPermission` 函数
- `filterByFeatureFlags` 函数

将：
```jsx
const visibleMenuItems = filterByPermission(filterByFeatureFlags(menuItems));
```
改为：
```jsx
// 工作室版：无权限过滤，直接使用全部菜单项
const visibleMenuItems = menuItems;
```

同时删除不再使用的 import：`usePermission` 相关。

---

### Task 2.2: 重整路由 + 删除统计/系统页面

**Files:**
- Modify: `client/src/App.jsx`

- [ ] **Step 1: 重写 App.jsx**

```jsx
import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import { DebugProvider } from './contexts/DebugContext';
import ErrorBoundary from './components/ErrorBoundary';

// 页面 import
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CustomerList from './pages/Customers/CustomerList';
import CustomerSettings from './pages/Customers/CustomerSettings';
import MyPlans from './pages/Designs/MyPlans';
import AiQuote from './pages/Designs/AiQuote';
import CanvasDesign from './pages/Designs/CanvasDesign';
import DesignSettings from './pages/Designs/DesignSettings';
import ExportPreview from './pages/Designs/ExportPreview';
import ExportCanvas from './pages/Designs/ExportCanvas';
import RenovationQuote from './pages/Renovation/RenovationQuote';
import RenovationQuoteForm from './pages/Renovation/RenovationQuoteForm';
import TemplateList from './pages/Renovation/TemplateList';
import RenovationPlanList from './pages/Renovation/RenovationPlanList';
import RenovationPlanDetail from './pages/Renovation/RenovationPlanDetail';
import PackageList from './pages/Renovation/PackageList';
import MaterialPriceList from './pages/Renovation/MaterialPriceList';
import RenovationSettings from './pages/Renovation/RenovationSettings';
import ProjectDashboard from './pages/Projects';
import ProjectList from './pages/Projects/ProjectList';
import ProjectHub from './pages/Projects/ProjectHub';
import ProjectSettings from './pages/Projects/ProjectSettings';
import ProjectSchedule from './pages/Projects/ProjectSchedule';
import ProjectExpenses from './pages/Projects/ProjectExpenses';
import ProductList from './pages/Products/ProductList';
import ProductForm from './pages/Products/ProductForm';
import ProductImages from './pages/Products/ProductImages';
import ProductSettings from './pages/Products/ProductSettings';
import MyStock from './pages/Inventory/MyStock';
import StockMovements from './pages/Inventory/StockMovements';
import ProjectPurchasing from './pages/Inventory/ProjectPurchasing';
import SupplierQuotes from './pages/Inventory/SupplierQuotes';
import PurchaseOrders from './pages/Inventory/PurchaseOrders';
import SupplyChainSettings from './pages/Inventory/SupplyChainSettings';
import TicketList from './pages/Service/TicketList';
import ServiceItems from './pages/Service/ServiceItems';
import WarrantyManage from './pages/Service/WarrantyManage';
import ServiceFlow from './pages/Service/ServiceFlow';
import ServiceSettings from './pages/Service/ServiceSettings';
import ContractList from './pages/Contracts/ContractList';
import ContractSeals from './pages/Contracts/ContractSeals';
import ContractTemplates from './pages/Contracts/ContractTemplates';
import ContractSettings from './pages/Contracts/ContractSettings';
import ProjectFinance from './pages/Finance/ProjectFinance';
import DailyFinance from './pages/Finance/DailyFinance';
import FinanceFlow from './pages/Finance/FinanceFlow';
import FinanceAccounts from './pages/Finance/FinanceAccounts';
import ArApManage from './pages/Finance/ArApManage';
import InvoiceManage from './pages/Finance/InvoiceManage';
import FinanceReports from './pages/Finance/FinanceReports';
import Settings from './pages/Settings';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

function RedirectWithQuery({ to }) {
  const location = useLocation();
  return <Navigate to={to + location.search} replace />;
}

const App = () => (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={
      <PrivateRoute>
        <ErrorBoundary>
          <DebugProvider>
            <MainLayout />
          </DebugProvider>
        </ErrorBoundary>
      </PrivateRoute>
    }>
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard" element={<Dashboard />} />

      {/* 客户管理 */}
      <Route path="customers/list" element={<CustomerList />} />
      <Route path="customers/settings" element={<CustomerSettings />} />
      <Route path="customers/pool" element={<Navigate to="/customers/list" replace />} />
      <Route path="customers/my" element={<Navigate to="/customers/list" replace />} />

      {/* 方案管理 */}
      <Route path="designs/ai-quote" element={<AiQuote />} />
      <Route path="designs/ai-quote/:id" element={<AiQuote />} />
      <Route path="designs/canvas" element={<CanvasDesign />} />
      <Route path="designs/canvas/:id" element={<CanvasDesign />} />
      <Route path="designs/my" element={<MyPlans />} />
      <Route path="designs/settings" element={<DesignSettings />} />
      <Route path="designs/export-preview/:id" element={<ExportPreview />} />
      <Route path="designs/export-canvas/:id" element={<ExportCanvas />} />

      {/* 装修管理 */}
      <Route path="renovation/quotes" element={<RenovationQuote />} />
      <Route path="renovation/quotes/new" element={<RenovationQuoteForm />} />
      <Route path="renovation/quotes/:id" element={<RenovationQuoteForm />} />
      <Route path="renovation/plans" element={<RenovationPlanList />} />
      <Route path="renovation/plans/:id" element={<RenovationPlanDetail />} />
      <Route path="renovation/templates" element={<TemplateList />} />
      <Route path="renovation/packages" element={<PackageList />} />
      <Route path="renovation/materials" element={<MaterialPriceList />} />
      <Route path="renovation/settings" element={<RenovationSettings />} />

      {/* 项目管理 */}
      <Route path="projects" element={<Navigate to="/projects/dashboard" replace />} />
      <Route path="projects/dashboard" element={<ProjectDashboard />} />
      <Route path="projects/list" element={<ProjectHub />} />
      <Route path="projects/schedule" element={<ProjectSchedule />} />
      <Route path="projects/expenses" element={<ProjectExpenses />} />
      <Route path="projects/settings" element={<ProjectSettings />} />

      {/* 产品管理 */}
      <Route path="products/list" element={<ProductList />} />
      <Route path="products/form" element={<ProductForm />} />
      <Route path="products/form/:id" element={<ProductForm />} />
      <Route path="products/form/:id/edit" element={<ProductForm />} />
      <Route path="products/images" element={<ProductImages />} />
      <Route path="products/settings" element={<ProductSettings />} />

      {/* 供应链 */}
      <Route path="supply-chain/my-stock" element={<MyStock />} />
      <Route path="supply-chain/project-purchasing" element={<ProjectPurchasing />} />
      <Route path="supply-chain/purchase-orders" element={<PurchaseOrders />} />
      <Route path="supply-chain/supplier-quotes" element={<SupplierQuotes />} />
      <Route path="supply-chain/movements" element={<StockMovements />} />
      <Route path="supply-chain/settings" element={<SupplyChainSettings />} />

      {/* 售后 */}
      <Route path="service/tickets" element={<TicketList />} />
      <Route path="service/items" element={<ServiceItems />} />
      <Route path="service/warranty" element={<WarrantyManage />} />
      <Route path="service/flow" element={<ServiceFlow />} />
      <Route path="service/settings" element={<ServiceSettings />} />

      {/* 合同 */}
      <Route path="contracts/seals" element={<ContractSeals />} />
      <Route path="contracts/templates" element={<ContractTemplates />} />
      <Route path="contracts/list" element={<ContractList />} />
      <Route path="contracts/settings" element={<ContractSettings />} />

      {/* 财务 */}
      <Route path="finance/project" element={<ProjectFinance />} />
      <Route path="finance/daily" element={<DailyFinance />} />
      <Route path="finance/flow" element={<FinanceFlow />} />
      <Route path="finance/accounts" element={<FinanceAccounts />} />
      <Route path="finance/ar-ap" element={<ArApManage />} />
      <Route path="finance/invoices" element={<InvoiceManage />} />
      <Route path="finance/reports" element={<FinanceReports />} />

      {/* 统一设置 */}
      <Route path="settings" element={<Settings />} />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default App;
```

- [ ] **Step 2: 验证 — 启动前端**

```bash
cd client && npm run dev
```

检查控制台无 import 错误。

---

### Task 2.3: 精简侧边栏菜单

**Files:**
- Modify: `client/src/layouts/MainLayout.jsx`

- [ ] **Step 1: 删除统计和系统管理菜单项**

在 `menuItems` 数组中删除以下两项：
```js
{
  key: 'statistics',
  icon: <BarChartOutlined />,
  label: '数据统计',
  children: [...],
},
{
  key: '/system',
  icon: <SettingOutlined />,
  label: '系统管理',
},
```

- [ ] **Step 2: 合并客户菜单项**

将客户管理的 children 从：
```js
children: [
  { key: '/customers/pool', icon: <DatabaseOutlined />, label: '客户池' },
  { key: '/customers/my', icon: <TeamOutlined />, label: '我的客户' },
  { key: '/customers/settings', icon: <SettingOutlined />, label: '设置' },
],
```
改为：
```js
children: [
  { key: '/customers/list', icon: <TeamOutlined />, label: '客户列表' },
  { key: '/customers/settings', icon: <SettingOutlined />, label: '客户设置' },
],
```

- [ ] **Step 3: 添加统一设置菜单项**

在 menuItems 末尾添加（替代被删的系统管理）：
```js
{
  key: '/settings',
  icon: <SettingOutlined />,
  label: '统一设置',
},
```

- [ ] **Step 4: 删除不再使用的图标 import**

从 `@ant-design/icons` 的 import 中删除 `BarChartOutlined`（如果统计是唯一使用者）。

- [ ] **Step 5: 删除 ScrapeIndicator 和 ScrapeProgressModal**

删除 import 和渲染（工作室版不需要电商爬虫）：
```jsx
// 删除这两行
import ScrapeIndicator from '../pages/Products/components/ScrapeIndicator';
import ScrapeProgressModal from '../pages/Products/components/ScrapeProgressModal';

// 在 Content 中删除：
<ScrapeIndicator />
<ScrapeProgressModal />
```

---

### Task 2.4: 创建客户列表页（合并客户池+我的客户）

**Files:**
- Create: `client/src/pages/Customers/CustomerList.jsx`

- [ ] **Step 1: 创建合并后的客户列表页**

> 由于 CustomerPool 和 MyCustomers 逻辑高度相似（仅数据过滤不同），创建一个新的 CustomerList 页面，默认显示所有客户（因为工作室版无权限区分）。

```jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Input, Select, Tag, Modal, message } from 'antd';
import { PlusOutlined, ReloadOutlined, ExportOutlined, ImportOutlined } from '@ant-design/icons';
import request from '../../utils/request';
import CustomerFormModal from './components/CustomerFormModal';
import CustomerDetailModal from './components/CustomerDetailModal';

const CustomerList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [formVisible, setFormVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');

  const fetchData = useCallback(async (page = 1, pageSize = 20) => {
    setLoading(true);
    try {
      const params = { page, pageSize };
      if (search) params.search = search;
      if (level) params.level = level;
      // 工作室版：无 scope 参数，拉全部客户
      const res = await request.get('/customers', { params });
      const d = res.data || {};
      setData(d.list || []);
      setPagination(prev => ({ ...prev, current: page, pageSize, total: d.total || 0 }));
    } catch (e) { message.error('加载客户列表失败'); }
    finally { setLoading(false); }
  }, [search, level]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name', align: 'center' },
    { title: '电话', dataIndex: 'phone', key: 'phone', align: 'center' },
    { title: '等级', dataIndex: 'level', key: 'level', align: 'center', render: v => v ? <Tag>{v}</Tag> : '-' },
    { title: '来源', dataIndex: 'source', key: 'source', align: 'center' },
    { title: '状态', dataIndex: 'service_status', key: 'service_status', align: 'center', render: v => <Tag color={v === '已成交' ? 'green' : 'blue'}>{v || '跟进中'}</Tag> },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', align: 'center' },
    {
      title: '操作', key: 'actions', align: 'center',
      render: (_, record) => (
        <Space>
          <Button type="link" onClick={() => { setViewingId(record.id); setDetailVisible(true); }}>查看</Button>
          <Button type="link" onClick={() => { setEditingId(record.id); setFormVisible(true); }}>编辑</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space>
          <Input.Search placeholder="搜索客户" value={search} onChange={e => setSearch(e.target.value)} onSearch={() => fetchData()} style={{ width: 250 }} />
          <Select placeholder="等级筛选" value={level} onChange={setLevel} allowClear style={{ width: 120 }}>
            <Select.Option value="A">A</Select.Option>
            <Select.Option value="B">B</Select.Option>
            <Select.Option value="C">C</Select.Option>
          </Select>
        </Space>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchData()}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingId(null); setFormVisible(true); }}>新增客户</Button>
        </Space>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{ ...pagination, showSizeChanger: true, showTotal: t => `共 ${t} 条` }}
        onChange={p => fetchData(p.current, p.pageSize)} />
      <CustomerFormModal visible={formVisible} customerId={editingId} onClose={() => setFormVisible(false)} onSuccess={() => { setFormVisible(false); fetchData(); }} />
      <CustomerDetailModal visible={detailVisible} customerId={viewingId} onClose={() => setDetailVisible(false)} />
    </div>
  );
};

export default CustomerList;
```

- [ ] **Step 2: 旧路由重定向**

已在 App.jsx (Task 2.2) 中添加：
```jsx
<Route path="customers/pool" element={<Navigate to="/customers/list" replace />} />
<Route path="customers/my" element={<Navigate to="/customers/list" replace />} />
```

---

### Task 2.5: 创建工作台简版统计

**Files:**
- Modify: `client/src/pages/Dashboard/index.jsx`

- [ ] **Step 1: 在工作台嵌入统计卡片**

读取现有 `Dashboard/index.jsx`，在页面顶部添加统计卡片区域：

```jsx
// 添加在现有 Dashboard 内容之前
const [stats, setStats] = useState({ customers: 0, contracts: 0, projects: 0, revenue: 0 });

useEffect(() => {
  // 并行请求统计概览
  Promise.all([
    request.get('/customers?pageSize=1').then(r => r.data?.total || 0),
    request.get('/contracts?pageSize=1').then(r => r.data?.total || 0),
    request.get('/projects?pageSize=1').then(r => r.data?.total || 0),
  ]).then(([customers, contracts, projects]) => {
    setStats({ customers, contracts, projects });
  }).catch(() => {});
}, []);

// 渲染统计卡片
<div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
  <Card style={{ flex: 1 }}><Statistic title="客户总数" value={stats.customers} prefix={<TeamOutlined />} /></Card>
  <Card style={{ flex: 1 }}><Statistic title="合同总数" value={stats.contracts} prefix={<FileTextOutlined />} /></Card>
  <Card style={{ flex: 1 }}><Statistic title="项目总数" value={stats.projects} prefix={<ProjectOutlined />} /></Card>
</div>
```

> 具体插入位置取决于现有 Dashboard 布局，以不破坏原有结构为前提。

---

## Phase 3: 数据库清理

### Task 3.1: 创建清理脚本

**Files:**
- Create: `server/src/db/cleanup-studio.js`

- [ ] **Step 1: 编写数据库清理脚本**

```js
// 工作室版数据库清理 — 删除不需要的表
// 用法: node src/db/cleanup-studio.js

const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'smarthome.db');
const db = new Database(dbPath);

const TABLES_TO_DROP = [
  'feature_flags',
  'field_role_permissions',
  'permission_defs',
  'user_roles',
  'roles',
  'departments',
  'subscriptions',
  'license_keys',
  'platforms',
  'tenant_ai_keys',
  'scrape_history',
  'schema_migrations',
  'user_sessions',       // 会由 auth 自动重建
  'feature_flags',
  'design_operation_logs',
];

console.log('Studio DB Cleanup — 清理非工作室版表...');
for (const table of TABLES_TO_DROP) {
  try {
    db.exec(`DROP TABLE IF EXISTS ${table}`);
    console.log(`  ✓ DROP ${table}`);
  } catch (e) {
    console.log(`  ✗ ${table}: ${e.message}`);
  }
}

// 清理 users 表中的权限相关列（如果存在）
try {
  db.exec(`ALTER TABLE users DROP COLUMN role`);
} catch (e) { /* 列可能不存在 */ }

console.log('Done. Studio database cleaned.');
db.close();
```

- [ ] **Step 2: 执行清理**

```bash
cd server && node src/db/cleanup-studio.js
```

---

## Phase 4: 验证 + 报告

### Task 4.1: 全链路验证

- [ ] **Step 1: 启动后端**

```bash
cd server && node src/app.js
```

预期：`Studio Server running on port 3000`，无路由注册错误。

- [ ] **Step 2: 启动前端**

```bash
cd client && npm run dev
```

预期：Vite 启动成功，浏览器打开无 console 错误。

- [ ] **Step 3: 登录测试**

浏览器访问 `http://localhost:5173/login`，用 admin/admin123 登录。

预期：登录成功，跳转工作台，侧边栏显示 11 个模块菜单，无统计/系统管理。

- [ ] **Step 4: 页面抽查**

依次点击侧边栏各模块，确认每个页面能正常加载、无 403/白屏/import 错误。

---

### Task 4.2: 生成三个 HTML 审计报告

**Files:**
- Create: `docs/page-refactor/页面审计报告.html`
- Create: `docs/page-refactor/术语词典.html`
- Create: `docs/db-refactor/系统审计报告.html`

- [ ] **Step 1: 创建目录**

```bash
mkdir -p docs/page-refactor docs/db-refactor
```

- [ ] **Step 2: 生成页面审计报告**

包含每页状态（已审计/待修复/已修复）、数据库列来源、问题记录。

- [ ] **Step 3: 生成术语词典**

包含字段改名映射：`客户池→客户列表`、`系统管理→统一设置` 等。

- [ ] **Step 4: 生成系统审计报告**

包含表状态（保留/已删除）、列变更记录。

> 详细报告内容由后续 `page-refactor` / `db-refactor` skills 逐步填充，初始版本标记所有页面为"待审计"。

---

## 完成检查清单

- [ ] 后端启动无报错
- [ ] 前端启动无报错
- [ ] 登录正常
- [ ] 11 个模块菜单齐全
- [ ] 统计管理模块已删除
- [ ] 系统管理模块已删除
- [ ] 权限组件已删除
- [ ] 客户列表页可访问
- [ ] 三个 HTML 报告已生成
