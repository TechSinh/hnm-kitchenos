/* RBAC_HARDENED_v2 */
// src/App.tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ERPProvider } from './contexts/ERPContext';
import { AuthProvider } from './contexts/AuthProvider';
import { Toaster, toast } from 'sonner';

import ErrorBoundary from './components/ErrorBoundary';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

// ===== I. BÁN HÀNG & ĐIỂM BÁN =====
const LoginPage = lazy(() => import('./features/auth/LoginPage'));
const ExecutiveDashboard = lazy(() => import('./features/dashboard/ExecutiveDashboard'));
const ChairmanDashboard = lazy(() => import('./features/dashboard/ChairmanDashboard'));
const MartCatalog = lazy(() => import('./features/pos/MartCatalog'));
const Floor2POSScreen = lazy(() => import('./features/pos/Floor2POSScreen'));
const CanteenShift = lazy(() => import('./features/pos/CanteenShift'));
const PosAndKitchenHub = lazy(() => import('./features/pos-sync/PosAndKitchenHub'));
const MealDistributionHub = lazy(() => import('./features/pos/MealDistributionHub'));

// ===== TRẠM DI ĐỘNG XÁC THỰC PIN (KHÔNG CẦN EMAIL/PASS, BẢO MẬT QUA RPC) =====
const StationKiosk = lazy(() => import('./features/mobile/StationKiosk'));

// ===== II. SẢN XUẤT & BẾP =====
const KitchenProduction = lazy(() => import('./features/inventory/KitchenProduction'));
const DishBomManager = lazy(() => import('./features/dishes/DishBomManager'));
const FoodCostDashboard = lazy(() => import('./features/dishes/FoodCostDashboard'));
const WasteManager = lazy(() => import('./features/waste/WasteManager'));
const ProductionCommandCenter = lazy(() => import('./features/b1-routing/ProductionCommandCenter'));
const PatientManager = lazy(() => import('./features/clinical-meals/PatientManager'));
const ClinicalMealsManager = lazy(() => import('./features/clinical-meals/ClinicalMealsManager'));
const MobileWardDeliveryView = lazy(() => import('./features/clinical-meals/MobileWardDeliveryView'));
const StandaloneWardDeliveryPage = lazy(() => import('./features/clinical-meals/StandaloneWardDeliveryPage'));
const MealPortionAdjustment = lazy(() => import('./features/qa/MealPortionAdjustment'));
const ClinicalKitchenMobileStandalone = lazy(() => import('./features/kitchen/ClinicalKitchenMobileStandalone'));
const DietsPage = lazy(() => import('./features/diets/pages/DietsPage'));
const MenuManager = lazy(() => import('./features/dishes/MenuManager'));

// ===== III. QUẢN LÝ KHO & THU MUA =====
const WarehouseAccountingHub = lazy(() => import('./features/inventory/WarehouseAccountingHub'));
const InventoryDashboard = lazy(() => import('./features/inventory/InventoryDashboard'));
const ExportManager = lazy(() => import('./features/inventory/ExportManager'));
const IngredientReceiptManager = lazy(() => import('./features/inventory/IngredientReceiptManager'));
const WarehouseTransfer = lazy(() => import('./features/inventory/WarehouseTransfer'));
const StocktakeManager = lazy(() => import('./features/inventory/StocktakeManager'));
const StockLedger = lazy(() => import('./features/inventory/StockLedger'));
const SupermarketWarehouse = lazy(() => import('./features/inventory/SupermarketWarehouse'));
const ExpiryWarningManager = lazy(() => import('./features/inventory/ExpiryWarningManager'));
const InventoryReport = lazy(() => import('./features/inventory/InventoryReport'));
const PurchaseReceipts = lazy(() => import('./features/inventory/PurchaseReceipts'));
const AutoPOManager = lazy(() => import('./features/inventory/AutoPOManager'));
const PurchaseOrderManager = lazy(() => import('./features/inventory/PurchaseOrderManager'));
const PricingAndPOAutomation = lazy(() => import('./features/inventory/PricingAndPOAutomation'));
const DebtReconciliation = lazy(() => import('./features/inventory/DebtReconciliation'));
const KernelCostReport = lazy(() => import('./features/inventory/KitchenCostReport'));
const YieldRateManager = lazy(() => import('./features/inventory/YieldRateManager'));
const StorageMonitor = lazy(() => import('./features/inventory/StorageMonitor'));

// ===== IV. CÁC PHÂN HỆ KHÁC =====
const SupplierManager = lazy(() => import('./features/supplier-management/SupplierManager'));
const ContractManager = lazy(() => import('./features/contracts/ContractManager'));
const FinanceControlSuite = lazy(() => import('./features/finance/FinanceControlSuite'));
const DailyMealReport = lazy(() => import('./features/reports/DailyMealReport'));
const FoodCostMonitor = lazy(() => import('./features/finance/FoodCostMonitor'));
const HospitalInvoiceManager = lazy(() => import('./features/finance/HospitalInvoiceManager'));
const PayrollManager = lazy(() => import('./features/payroll/PayrollManager'));
const KPIPayrollManager = lazy(() => import('./features/payroll/KPIPayrollManager'));
const ScheduleManager = lazy(() => import('./features/schedule/ScheduleManager'));
const DepartmentsPage = lazy(() => import('./features/departments/pages/DepartmentsPage'));
const SupplierPayables = lazy(() => import('./features/finance/SupplierPayables'));

// ===== MODULE NHÂN SỰ & KPI =====
const StaffPage = lazy(() => import('./features/staff-management/pages/StaffPage'));
const TrainingAndSkills = lazy(() => import('./features/staff-management/components/TrainingAndSkills'));
const ShiftPlanner = lazy(() => import('./features/staff-management/components/ShiftPlanner'));
const OTManager = lazy(() => import('./features/staff-management/components/OTManager'));
const AttendanceReconciliation = lazy(() => import('./features/staff-management/components/AttendanceReconciliation'));
const SkillMatrix = lazy(() => import('./features/staff-management/components/SkillMatrix'));
const KPIEvaluation = lazy(() => import('./features/staff-management/components/KPIEvaluation'));
const KPIBonusDashboard = lazy(() => import('./features/kpi-bonus/KPIBonusDashboard'));

// ===== V. QA & HỆ THỐNG =====
const ThreeStepInspector = lazy(() => import('./features/qa/ThreeStepInspector'));
const HaccpSampleManager = lazy(() => import('./features/qa/HaccpSampleManager'));
const CCPMonitor = lazy(() => import('./features/qa/CCPMonitor'));
const TraceabilityManager = lazy(() => import('./features/qa/TraceabilityManager'));
const InspectionAndPenalty = lazy(() => import('./features/qa/InspectionAndPenalty'));
const DocumentManager = lazy(() => import('./features/documents/DocumentManager'));
const SystemSettings = lazy(() => import('./features/settings/SystemSettings'));
const AuditLogManager = lazy(() => import('./features/system/AuditLogManager'));
const PosDeviceRegistry = lazy(() => import('./features/pos/PosDeviceRegistry'));
const TraceabilityDashboard = lazy(() => import('./features/traceability/TraceabilityDashboard'));

// ===== CÁC COMPONENT KHÁC =====
const ProductManager = lazy(() => import('./features/products/ProductManager'));
const DrinkRecipeManager = lazy(() => import('./features/drinks/DrinkRecipeManager'));
const MenuOptimizationModule = lazy(() => import('./features/menu-plan/MenuOptimizationModule'));
const KitchenWIPManager = lazy(() => import('./features/inventory/KitchenWIPManager'));
const SupplierRating = lazy(() => import('./features/supplier-management/SupplierRating'));
const ApprovalManager = lazy(() => import('./features/approvals/ApprovalManager'));

const ImportStaffExcel = lazy(() => import('./features/staff-management/components/ImportStaffExcel'));
const SyncExternalData = lazy(() => import('./features/staff-management/components/SyncExternalData'));
const RecruitmentManager = lazy(() => import('./features/staff-management/components/RecruitmentManager'));

const FoodPreparationLog = lazy(() => import('./features/qa/FoodPreparationLog'));
const SopAssessmentPreview = lazy(() => import('./features/qa/SopAssessmentPreview'));
const FoodSafetyIncidents = lazy(() => import('./features/qa/FoodSafetyIncidents'));
const LeftoverMealsTracker = lazy(() => import('./features/qa/LeftoverMealsTracker'));
const LeftoverMealsMobileStandalone = lazy(() => import('./features/qa/LeftoverMealsMobileStandalone'));
const SatisfactionSurvey = lazy(() => import('./features/qa/SatisfactionSurvey'));
const CsatMonitor = lazy(() => import('./features/qa/CsatMonitor'));
const AidetVisualTraining = lazy(() => import('./features/qa/AidetVisualTraining'));
const ManagementReports = lazy(() => import('./features/reports/ManagementReports'));
const PublicSurvey = lazy(() => import('./features/qa/PublicSurvey'));
const CorrespondenceManager = lazy(() => import('./features/documents/CorrespondenceManager'));

if (typeof window !== 'undefined') {
  window.alert = (message?: unknown) => toast(String(message));
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1, staleTime: 5 * 60 * 1000 },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Toaster position="top-right" richColors closeButton duration={4000} />
        <AuthProvider>
          <ERPProvider>
            <BrowserRouter>
              <Suspense fallback={<div className="p-6 text-center text-slate-500">Đang tải phân hệ...</div>}>
                <Routes>
                  {/* CHỈ GIỮ CÁC ROUTE CÔNG KHAI & TRẠM KIOSK XÁC THỰC PIN */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/survey" element={<PublicSurvey />} />
                  <Route path="/kiosk" element={<StationKiosk />} />

                  {/* TẤT CẢ ROUTE VẬN HÀNH & DỮ LIỆU BỆNH NHÂN ĐỀU BẮT BUỘC ĐĂNG NHẬP */}
                  <Route element={<ProtectedRoute />}>
                    {/* 3 MÀN HÌNH MOBILE FULL-SCREEN (KHÔNG DÙNG SIDEBAR DESKTOP, NHƯNG BẮT BUỘC AUTH) */}
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'QA', 'CHEF', 'CASHIER']} />}>
                      <Route path="/leftover-mobile" element={<LeftoverMealsMobileStandalone />} />
                    </Route>
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'QA', 'CHEF', 'COURIER']} />}>
                      <Route path="/ward-delivery-mobile" element={<StandaloneWardDeliveryPage />} />
                    </Route>
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'QA', 'CHEF']} />}>
                      <Route path="/clinical-kitchen-mobile" element={<ClinicalKitchenMobileStandalone />} />
                    </Route>

                    <Route element={<MainLayout />}>
                      <Route index element={<ExecutiveDashboard />} />

                      {/* DASHBOARD CHỦ TỊCH */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'FINANCE']} />}>
                        <Route path="/dashboard-chairman" element={<ChairmanDashboard />} />
                        <Route path="/daily-meal-report" element={<DailyMealReport />} />
                      </Route>

                      {/* 1. NHÓM BÁN HÀNG */}
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CHEF","COURIER"]} />}>
                        <Route path="/meal-distribution" element={<MealDistributionHub />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER","WAREHOUSE"]} />}>
                        <Route path="/pos-mart" element={<MartCatalog />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-canteen" element={<Floor2POSScreen key="floor2" floor={2} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-beverage-t2" element={<Floor2POSScreen key="beverage" floor={2} isBeverage={true} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-teabreak-t2" element={<Floor2POSScreen key="teabreak" floor={2} isTeaBreak={true} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-canteen-t4" element={<Floor2POSScreen key="floor4" floor={4} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-vegan-t4" element={<Floor2POSScreen key="vegan" floor={4} isVegan={true} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/pos-doctor-yb" element={<Floor2POSScreen key="doctor" floor={4} isDoctorRoom={true} />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER"]} />}>
                        <Route path="/canteen-shift" element={<CanteenShift />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER","WAREHOUSE"]} />}>
                        <Route path="/pos-remote" element={<PosAndKitchenHub />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","CASHIER","WAREHOUSE"]} />}>
                        <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER"]} />}>
                        <Route path="/products" element={<ProductManager />} />
                      </Route>

                      {/* 2. NHÓM SẢN XUẤT, BẾP & SUẤT ĂN BỆNH LÝ (ĐÃ ĐƯA VÀO PROTECTED ROUTE) */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'CHEF', 'QA', 'COURIER', 'FINANCE']} />}>
                        <Route path="/kitchen-production" element={<KitchenProduction />} />
                        <Route path="/dishes-bom" element={<DishBomManager />} />
                        <Route path="/dishes" element={<DishBomManager />} />
                        <Route path="/waste" element={<WasteManager />} />
                        <Route path="/b1-routing" element={<ProductionCommandCenter />} />
                        <Route path="/food-preparation" element={<FoodPreparationLog />} />
                        <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
                        <Route path="/ward-delivery" element={<MobileWardDeliveryView />} />
                        <Route path="/patients" element={<PatientManager />} />
                        <Route path="/meal-adjustment" element={<MealPortionAdjustment />} />
                        <Route path="/diets" element={<DietsPage />} />
                        <Route path="/menu-manager" element={<MenuManager />} />
                        <Route path="/drinks" element={<DrinkRecipeManager />} />
                        <Route path="/menu-plan" element={<MenuOptimizationModule />} />
                      </Route>

                      {/* 3. NHÓM QUẢN LÝ KHO */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'WAREHOUSE', 'FINANCE']} />}>
                        <Route path="/warehouse-accounting" element={<WarehouseAccountingHub />} />
                        <Route path="/inventory" element={<InventoryDashboard />} />
                        <Route path="/export" element={<ExportManager />} />
                        <Route path="/import" element={<IngredientReceiptManager />} />
                        <Route path="/purchase-receipts" element={<PurchaseReceipts />} />
                        <Route path="/transfer" element={<WarehouseTransfer />} />
                        <Route path="/stocktake" element={<StocktakeManager />} />
                        <Route path="/stock-ledger" element={<StockLedger />} />
                        <Route path="/warehouse" element={<SupermarketWarehouse />} />
                        <Route path="/expiry" element={<ExpiryWarningManager />} />
                        <Route path="/inventory-report" element={<InventoryReport />} />
                        <Route path="/storage-monitor" element={<StorageMonitor />} />
                        <Route path="/kitchen-wip" element={<KitchenWIPManager />} />
                        <Route path="/yield-rate" element={<YieldRateManager />} />
                      </Route>

                      {/* 4. NHÓM THU MUA & NCC */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'WAREHOUSE', 'FINANCE']} />}>
                        <Route path="/po-auto" element={<AutoPOManager />} />
                        <Route path="/po" element={<PurchaseOrderManager />} />
                        <Route path="/suppliers" element={<SupplierManager />} />
                        <Route path="/pricing" element={<PricingAndPOAutomation />} />
                      </Route>

                      {/* 4b. HỢP ĐỒNG */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'WAREHOUSE', 'FINANCE']} />}>
                        <Route path="/contracts" element={<ContractManager />} />
                      </Route>

                      {/* 5a. NHÓM TÀI CHÍNH */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'FINANCE']} />}>
                        <Route path="/finance" element={<FinanceControlSuite />} />
                        <Route path="/debt" element={<DebtReconciliation />} />
                        <Route path="/supplier-payables" element={<SupplierPayables />} />
                        <Route path="/kitchen-cost-report" element={<KernelCostReport />} />
                        <Route path="/food-cost" element={<FoodCostMonitor />} />
                        <Route path="/hospital-invoices" element={<HospitalInvoiceManager />} />
                      </Route>

                      {/* 5b. NHÓM LƯƠNG & NHÂN SỰ */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'FINANCE']} />}>
                        <Route path="/payroll" element={<PayrollManager />} />
                        <Route path="/payroll-kpi" element={<KPIPayrollManager />} />
                        <Route path="/staff" element={<StaffPage />} />
                        <Route path="/schedule" element={<ScheduleManager />} />
                        <Route path="/training-skills" element={<TrainingAndSkills />} />
                        <Route path="/departments" element={<DepartmentsPage />} />
                        <Route path="/approvals" element={<ApprovalManager />} />
                        <Route path="/recruitment" element={<RecruitmentManager />} />
                        <Route path="/attendance" element={<Navigate to="/hr/attendance" replace />} />
                      </Route>

                      {/* MODULE 01 */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'FINANCE', 'CHEF', 'QA']} />}>
                        <Route path="/food-cost-forecast" element={<FoodCostDashboard />} />
                      </Route>

                      {/* MODULE 02 */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'WAREHOUSE', 'CHEF', 'QA']} />}>
                        <Route path="/traceability" element={<TraceabilityDashboard />} />
                      </Route>

                      {/* 6. NHÓM QA & HỆ THỐNG */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'QA', 'CHEF']} />}>
                        <Route path="/qa-three-step" element={<ThreeStepInspector />} />
                        <Route path="/qa-haccp-samples" element={<HaccpSampleManager />} />
                        <Route path="/qa-ccp" element={<CCPMonitor />} />
                        <Route path="/qa-traceability" element={<TraceabilityManager />} />
                        <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                        <Route path="/qa-sop-preview" element={<SopAssessmentPreview />} />
                        <Route path="/qa-incidents" element={<FoodSafetyIncidents />} />
                        <Route path="/qa-leftover-meals" element={<LeftoverMealsTracker />} />
                        <Route path="/qa-survey" element={<SatisfactionSurvey />} />
                        <Route path="/qa-csat" element={<CsatMonitor />} />
                        <Route path="/qa-aidet-visual" element={<AidetVisualTraining />} />
                        <Route path="/supplier-rating" element={<SupplierRating />} />
                      </Route>

                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","QA","FINANCE"]} />}>
                        <Route path="/documents" element={<DocumentManager />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","QA","FINANCE"]} />}>
                        <Route path="/correspondences" element={<CorrespondenceManager />} />
                      </Route>
                      <Route element={<ProtectedRoute allowedRoles={["ADMIN","MANAGER","FINANCE"]} />}>
                        <Route path="/management-reports" element={<ManagementReports />} />
                      </Route>

                      {/* CÀI ĐẶT & ADMIN */}
                      <Route path="/settings" element={<AdminRoute><SystemSettings /></AdminRoute>} />
                      <Route path="/pos-device-registry" element={<AdminRoute><PosDeviceRegistry /></AdminRoute>} />
                      <Route path="/staff/import" element={<AdminRoute><ImportStaffExcel /></AdminRoute>} />
                      <Route path="/staff/sync" element={<AdminRoute><SyncExternalData /></AdminRoute>} />
                      <Route path="/audit-logs" element={<AdminRoute><AuditLogManager /></AdminRoute>} />

                      {/* HR CHUYÊN SÂU & QUỸ THƯỞNG TL.04 */}
                      <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'FINANCE']} />}>
                        <Route path="/hr/shift-planner" element={<ShiftPlanner />} />
                        <Route path="/hr/overtime" element={<OTManager />} />
                        <Route path="/hr/attendance" element={<AttendanceReconciliation />} />
                        <Route path="/hr/skill-matrix" element={<SkillMatrix />} />
                        <Route path="/hr/kpi-evaluation" element={<KPIEvaluation />} />
                        <Route path="/hr/kpi-bonus" element={<KPIBonusDashboard />} />
                      </Route>
                    </Route>
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ERPProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}