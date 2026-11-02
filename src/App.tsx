import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ERPProvider } from './contexts/ERPContext';
import { AuthProvider } from './contexts/AuthContext';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';

// Import tất cả các module
import ExecutiveDashboard from './features/dashboard/ExecutiveDashboard';
import PosTerminal from './features/pos/PosTerminal';
import PosAndKitchenHub from './features/pos-sync/PosAndKitchenHub';
import ClinicalMealsManager from './features/clinical-meals/ClinicalMealsManager';
import FinanceControlSuite from './features/finance/FinanceControlSuite';
import InspectionAndPenalty from './features/qa/InspectionAndPenalty';
import DocumentManager from './features/documents/DocumentManager';
import PayrollManager from './features/payroll/PayrollManager';
import AttendanceManager from './features/attendance/AttendanceManager';
import InventoryProcurementSuite from './features/inventory/InventoryProcurementSuite';
import StaffManager from './features/staff/StaffManager';
import DishBOManager from './features/dishes/DishBOManager';
import MenuOptimizationModule from './features/menu-plan/MenuOptimizationModule';
import ProductManager from './features/products/ProductManager';
import DebtReconciliation from './features/debt/DebtReconciliation';
import ExportManager from './features/inventory/ExportManager';
import DrinkRecipeManager from './features/drinks/DrinkRecipeManager';
import WasteManager from './features/waste/WasteManager';
import StocktakeManager from './features/inventory/StocktakeManager';
import PriceHistoryManager from './features/pricing/PriceHistoryManager';
import PurchaseOrderManager from './features/po/PurchaseOrderManager';
import ExpiryWarningManager from './features/inventory/ExpiryWarningManager';

// Import các module mới
import PatientManager from './features/patients/PatientManager';
import ScheduleManager from './features/schedule/ScheduleManager';
import ProductionCommandCenter from './features/b1-routing/ProductionCommandCenter';
import SystemSettings from './features/settings/SystemSettings';

// IMPORT MODULE NHẬP KHO MỚI
import WarehouseManager from './features/warehouse/WarehouseManager';

const Placeholder = () => (
  <div className="flex items-center justify-center h-full min-h-[60vh] p-10">
    <div className="text-center">
      <h2 className="text-xl font-semibold text-slate-700">Tính năng đang phát triển</h2>
      <p className="text-slate-500 mt-2 text-sm">Vui lòng quay lại sau.</p>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ERPProvider>
          <BrowserRouter>
            <Routes>
              {/* Route Đăng nhập */}
              <Route path="/login" element={<LoginPage />} />

              {/* Các Route được bảo vệ (Phải đăng nhập mới vào được) */}
              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  
                  {/* I. BÁN HÀNG & ĐIỂM BÁN */}
                  <Route index element={<ExecutiveDashboard />} />
                  <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />
                  <Route path="/pos-mart" element={<PosTerminal />} />
                  <Route path="/pos-canteen" element={<PosTerminal />} />
                  
                  {/* II. DANH MỤC & ĐỊNH MỨC */}
                  <Route path="/products" element={<ProductManager />} />
                  <Route path="/dishes" element={<DishBOManager />} />
                  <Route path="/drinks" element={<DrinkRecipeManager />} />
                  <Route path="/menu-plan" element={<MenuOptimizationModule />} />
                  
                  {/* III. BẾP B1 & DINH DƯỠNG */}
                  <Route path="/b1-routing" element={<ProductionCommandCenter />} />
                  <Route path="/patients" element={<PatientManager />} />
                  <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
                  <Route path="/waste" element={<WasteManager />} />
                  
                  {/* IV & V. QUẢN TRỊ KHO, THU MUA, NCC */}
                  <Route path="/suppliers" element={<InventoryProcurementSuite />} />
                  <Route path="/inventory" element={<InventoryProcurementSuite />} />
                  
                  {/* ĐÃ SỬA ĐƯỜNG DẪN /IMPORT TRỎ VỀ WAREHOUSE MANAGER */}
                  <Route path="/import" element={<WarehouseManager />} />
                  
                  <Route path="/export" element={<ExportManager />} />
                  <Route path="/stocktake" element={<StocktakeManager />} />
                  <Route path="/expiry" element={<ExpiryWarningManager />} />
                  <Route path="/pricing" element={<PriceHistoryManager />} />
                  <Route path="/po" element={<PurchaseOrderManager />} />
                  
                  {/* VI. TÀI CHÍNH & KIỂM SOÁT */}
                  <Route path="/finance" element={<FinanceControlSuite />} />
                  <Route path="/debt" element={<DebtReconciliation />} />
                  
                  {/* VII. HỆ THỐNG & TỔ CHỨC */}
                  <Route path="/schedule" element={<ScheduleManager />} />
                  <Route path="/attendance" element={<AttendanceManager />} />
                  <Route path="/payroll" element={<PayrollManager />} />
                  <Route path="/staff" element={<StaffManager />} />
                  
                  {/* VIII. QUẢN LÝ CA & KIỂM TRA */}
                  <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                  <Route path="/documents" element={<DocumentManager />} />
                  <Route path="/settings" element={<SystemSettings />} />

                </Route>
              </Route>
              
              {/* Nếu vào đường dẫn không tồn tại, đẩy về trang chủ */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ERPProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}