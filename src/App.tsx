import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ERPProvider } from './contexts/ERPContext';
import { AuthProvider } from './contexts/AuthContext';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute'; // Bắt buộc phải có để bảo vệ trang Import/Sync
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
import SupermarketWarehouse from './features/warehouse/SupermarketWarehouse'; 
import ExportManager from './features/inventory/ExportManager';
import StocktakeManager from './features/inventory/StocktakeManager';
import ExpiryWarningManager from './features/inventory/ExpiryWarningManager';
import KitchenWIPManager from './features/warehouse/KitchenWIPManager';
import YieldRateManager from './features/inventory/YieldRateManager';

// ===== V. THU MUA & NCC =====
import SupplierManager from './features/supplier-management/SupplierManager';
import PriceHistoryManager from './features/pricing/PriceHistoryManager';
import PurchaseOrderManager from './features/po/PurchaseOrderManager';
import PricingAndPOAutomation from './features/pricing/PricingAndPOAutomation'; 
import ContractManager from './features/contracts/ContractManager';

// ===== VI. TÀI CHÍNH & NHÂN SỰ =====
import FinanceControlSuite from './features/finance/FinanceControlSuite';
import DebtReconciliation from './features/debt/DebtReconciliation';
import ApprovalManager from './features/approvals/ApprovalManager'; 
import ScheduleManager from './features/schedule/ScheduleManager';
import AttendanceManager from './features/attendance/AttendanceManager';
import PayrollManager from './features/payroll/PayrollManager';
import StaffPage from './features/staff/StaffPage'; 
import ImportStaffExcel from './features/staff/ImportStaffExcel'; 
import SyncExternalData from './features/staff/SyncExternalData'; // 🟢 IMPORT TRANG ĐỒNG BỘ MỚI
import RecruitmentManager from './features/hr/RecruitmentManager'; 

// ===== VII. KIỂM TRA & TÀI LIỆU =====
import InspectionAndPenalty from './features/qa/InspectionAndPenalty';
import ThreeStepInspector from './features/qa/ThreeStepInspector';
import CCPMonitor from './features/qa/CCPMonitor'; 
import SatisfactionSurvey from './features/qa/SatisfactionSurvey'; 
import PublicSurvey from './features/qa/PublicSurvey'; 
import DocumentManager from './features/documents/DocumentManager';
import CorrespondenceManager from './features/documents/CorrespondenceManager'; 
import SystemSettings from './features/settings/SystemSettings';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ERPProvider>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              {/* Trang Đăng nhập */}
              <Route path="/login" element={<LoginPage />} />

              {/* 🟢 TRANG KHẢO SÁT CÔNG KHAI (Không cần đăng nhập) */}
              <Route path="/survey" element={<PublicSurvey />} />

              {/* Các Route yêu cầu đăng nhập (Hệ thống nội bộ) */}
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
                  <Route path="/warehouse" element={<SupermarketWarehouse />} />
                  <Route path="/import" element={<WarehouseManager />} />
                  <Route path="/export" element={<ExportManager />} />
                  <Route path="/stocktake" element={<StocktakeManager />} />
                  <Route path="/expiry" element={<ExpiryWarningManager />} />
                  <Route path="/kitchen-wip" element={<KitchenWIPManager />} />
                  <Route path="/yield-rate" element={<YieldRateManager />} />

                  {/* ===== V. THU MUA & NCC ===== */}
                  <Route path="/suppliers" element={<SupplierManager />} />
                  <Route path="/po" element={<PurchaseOrderManager />} />
                  <Route path="/pricing" element={<PricingAndPOAutomation />} />
                  <Route path="/contracts" element={<ContractManager />} />

                  {/* ===== VI. TÀI CHÍNH & NHÂN SỰ ===== */}
                  <Route path="/finance" element={<FinanceControlSuite />} />
                  <Route path="/debt" element={<DebtReconciliation />} />
                  <Route path="/approvals" element={<ApprovalManager />} /> 
                  <Route path="/schedule" element={<ScheduleManager />} />
                  <Route path="/attendance" element={<AttendanceManager />} />
                  <Route path="/payroll" element={<PayrollManager />} />
                  
                  {/* Phân hệ Nhân sự & Bảng lương */}
                  <Route path="/staff" element={<StaffPage />} />
                  
                  <Route 
                    path="/staff/import" 
                    element={
                      <AdminRoute>
                        <ImportStaffExcel />
                      </AdminRoute>
                    } 
                  />

                  {/* 🟢 ROUTE ĐỒNG BỘ BẢO HIỂM & STK NGÂN HÀNG */}
                  <Route 
                    path="/staff/sync" 
                    element={
                      <AdminRoute>
                        <SyncExternalData />
                      </AdminRoute>
                    } 
                  />
                  
                  <Route path="/recruitment" element={<RecruitmentManager />} />

                  {/* ===== VII. KIỂM TRA & TÀI LIỆU ===== */}
                  <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                  <Route path="/qa-three-step" element={<ThreeStepInspector />} />
                  <Route path="/qa-ccp" element={<CCPMonitor />} />
                  <Route path="/qa-survey" element={<SatisfactionSurvey />} /> 
                  <Route path="/correspondences" element={<CorrespondenceManager />} /> 
                  <Route path="/documents" element={<DocumentManager />} />
                  <Route path="/settings" element={<SystemSettings />} />

                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ERPProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}