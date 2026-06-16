import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import { DebugProvider } from './contexts/DebugContext';
import ErrorBoundary from './components/ErrorBoundary';

// 页面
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
import ProjectList from './pages/Projects/ProjectList';
import ProjectHub from './pages/Projects/ProjectHub';
import ProjectDashboard from './pages/Projects';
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
import SystemSettings from './pages/System/SystemSettings';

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

      {/* 客户管理 — 合并客户池+我的客户 */}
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
      <Route path="settings" element={<SystemSettings />} />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default App;
