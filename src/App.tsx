import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ERPProvider } from './contexts/ERPContext';
import { AuthProvider } from './contexts/AuthContext';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';

// ===== I. BÁN HÀNG & ĐIỂM BÁN =====
import ExecutiveDashboard from './features/dashboard/ExecutiveDashboard';
import PosTerminal from './features/pos/PosTerminal';
import Floor2POSScreen from './features/pos/Floor2POSScreen';
import PosAndKitchenHub from './features/pos-sync/PosAndKitchenHub';
import MealDistributionHub from './features/pos/MealDistributionHub'; 

// ===== II. DANH MỤC & ĐỊNH MỨC =====
import ProductManager from './features/products/ProductManager';
import DishBOManager from './features/dishes/DishBOManager';
import DrinkRecipeManager from './features/drinks/DrinkRecipeManager';
import MenuOptimizationModule from './features/menu-plan/MenuOptimizationModule';

// ===== III. BẾP B1 & DINH DƯỠNG =====
import ProductionCommandCenter from './features/b1-routing/ProductionCommandCenter';
import PatientManager from './features/patients/PatientManager';
import ClinicalMealsManager from './features/clinical-meals/ClinicalMealsManager';
import WasteManager from './features/waste/WasteManager'; 

// ===== IV. QUẢN TRỊ KHO =====
import InventoryProcurementSuite from './features/inventory/InventoryProcurementSuite';
import WarehouseManager from './features/warehouse/WarehouseManager';
import ExportManager from './features/inventory/ExportManager';
import StocktakeManager from './features/inventory/StocktakeManager';
import ExpiryWarningManager from './features/inventory/ExpiryWarningManager';
import KitchenWIPManager from './features/warehouse/KitchenWIPManager';

// ===== V. THU MUA & NCC =====
import SupplierManager from './features/supplier-management/SupplierManager';
import PriceHistoryManager from './features/pricing/PriceHistoryManager';
import PurchaseOrderManager from './features/po/PurchaseOrderManager';
import PricingAndPOAutomation from './features/pricing/PricingAndPOAutomation'; 

// ===== VI. TÀI CHÍNH & NHÂN SỰ =====
import FinanceControlSuite from './features/finance/FinanceControlSuite';
import DebtReconciliation from './features/debt/DebtReconciliation';
import ScheduleManager from './features/schedule/ScheduleManager';
import AttendanceManager from './features/attendance/AttendanceManager';
import PayrollManager from './features/payroll/PayrollManager';
import StaffManager from './features/staff/StaffManager';

// ===== VII. KIỂM TRA & TÀI LIỆU =====
import InspectionAndPenalty from './features/qa/InspectionAndPenalty';
import ThreeStepInspector from './features/qa/ThreeStepInspector';
import CCPMonitor from './features/qa/CCPMonitor'; // 🟢 IMPORT MÀN HÌNH CCP MỚI
import DocumentManager from './features/documents/DocumentManager';
import SystemSettings from './features/settings/SystemSettings';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ERPProvider>
          <BrowserRouter>
            <Routes>
              {/* Trang Đăng nhập */}
              <Route path="/login" element={<LoginPage />} />

              {/* Các Route yêu cầu đăng nhập */}
              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>

                  {/* ===== I. BÁN HÀNG & ĐIỂM BÁN ===== */}
                  <Route index element={<ExecutiveDashboard />} />
                  <Route path="/meal-distribution" element={<MealDistributionHub />} /> 
                  <Route path="/pos-canteen" element={<Floor2POSScreen />} />
                  <Route path="/pos-remote" element={<PosAndKitchenHub />} />
                  <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />
                  <Route path="/pos-mart" element={<PosTerminal />} />

                  {/* ===== II. DANH MỤC & ĐỊNH MỨC ===== */}
                  <Route path="/products" element={<ProductManager />} />
                  <Route path="/dishes" element={<DishBOManager />} />
                  <Route path="/drinks" element={<DrinkRecipeManager />} />
                  <Route path="/menu-plan" element={<MenuOptimizationModule />} />

                  {/* ===== III. BẾP B1 & DINH DƯỠNG ===== */}
                  <Route path="/b1-routing" element={<ProductionCommandCenter />} />
                  <Route path="/patients" element={<PatientManager />} />
                  <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
                  <Route path="/waste" element={<WasteManager />} />

                  {/* ===== IV. QUẢN TRỊ KHO ===== */}
                  <Route path="/inventory" element={<InventoryProcurementSuite />} />
                  <Route path="/import" element={<WarehouseManager />} />
                  <Route path="/export" element={<ExportManager />} />
                  <Route path="/stocktake" element={<StocktakeManager />} />
                  <Route path="/expiry" element={<ExpiryWarningManager />} />
                  <Route path="/kitchen-wip" element={<KitchenWIPManager />} />

                  {/* ===== V. THU MUA & NCC ===== */}
                  <Route path="/suppliers" element={<SupplierManager />} />
                  <Route path="/po" element={<PurchaseOrderManager />} />
                  <Route path="/pricing" element={<PricingAndPOAutomation />} />

                  {/* ===== VI. TÀI CHÍNH & NHÂN SỰ ===== */}
                  <Route path="/finance" element={<FinanceControlSuite />} />
                  <Route path="/debt" element={<DebtReconciliation />} />
                  <Route path="/schedule" element={<ScheduleManager />} />
                  <Route path="/attendance" element={<AttendanceManager />} />
                  <Route path="/payroll" element={<PayrollManager />} />
                  <Route path="/staff" element={<StaffManager />} />

                  {/* ===== VII. KIỂM TRA & TÀI LIỆU ===== */}
                  <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                  
                  {/* 🟢 ROUTE MỚI CHO SỔ KIỂM THỰC */}
                  <Route path="/qa-three-step" element={<ThreeStepInspector />} />
                  
                  {/* 🟢 ROUTE MỚI CHO KIỂM SOÁT NHIỆT ĐỘ (CCP) */}
                  <Route path="/qa-ccp" element={<CCPMonitor />} />
                  
                  <Route path="/documents" element={<DocumentManager />} />
                  <Route path="/settings" element={<SystemSettings />} />

                </Route>
              </Route>

              {/* Fallback 404 → về Dashboard */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ERPProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}