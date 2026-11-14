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

// ===== II. DANH MỤC & ĐỊNH MỨC =====
const ProductManager = lazy(() => import('./features/products/ProductManager'));
const DishBOManager = lazy(() => import('./features/dishes/DishBOManager'));
const DishBomManager = lazy(() => import('./features/dishes/DishBomManager')); // Quản lý BOM chuyên sâu
const MenuManager = lazy(() => import('./features/dishes/MenuManager')); 
const DrinkRecipeManager = lazy(() => import('./features/drinks/DrinkRecipeManager'));
const MenuOptimizationModule = lazy(() => import('./features/menu-plan/MenuOptimizationModule'));
const DepartmentsPage = lazy(() => import('./features/departments/pages/DepartmentsPage'));
const DietsPage = lazy(() => import('./features/diets/pages/DietsPage'));

// ===== III. BẾP B1 & DINH DƯỠNG =====
const ProductionCommandCenter = lazy(() => import('./features/b1-routing/ProductionCommandCenter'));
const PatientManager = lazy(() => import('./features/patients/PatientManager'));
const ClinicalMealsManager = lazy(() => import('./features/clinical-meals/ClinicalMealsManager'));
const WasteManager = lazy(() => import('./features/waste/WasteManager'));
const MealPortionAdjustment = lazy(() => import('./features/pos/MealPortionAdjustment'));

// ===== IV. QUẢN TRỊ KHO =====
const InventoryDashboard = lazy(() => import('./features/inventory/InventoryDashboard'));
const IngredientReceiptManager = lazy(() => import('./features/inventory/IngredientReceiptManager'));
const SupermarketWarehouse = lazy(() => import('./features/warehouse/SupermarketWarehouse')); // Kho Siêu thị
const ExportManager = lazy(() => import('./features/inventory/ExportManager'));
const StocktakeManager = lazy(() => import('./features/inventory/StocktakeManager'));
const ExpiryWarningManager = lazy(() => import('./features/inventory/ExpiryWarningManager'));
const KitchenWIPManager = lazy(() => import('./features/warehouse/KitchenWIPManager'));
const YieldRateManager = lazy(() => import('./features/inventory/YieldRateManager'));
const StorageMonitor = lazy(() => import('./features/inventory/StorageMonitor'));
const StockLedger = lazy(() => import('./features/inventory/StockLedger'));
const WarehouseTransfer = lazy(() => import('./features/inventory/WarehouseTransfer'));
const InventoryReport = lazy(() => import('./features/inventory/InventoryReport'));

// 🟢 CÁC TÍNH NĂNG MỚI (AUTO PO, KITCHEN PRODUCTION, DEBT, KITCHEN COST)
const AutoPOManager = lazy(() => import('./features/inventory/AutoPOManager'));
const KitchenProduction = lazy(() => import('./features/inventory/KitchenProduction'));
const DebtReconciliation = lazy(() => import('./features/inventory/DebtReconciliation'));
const KitchenCostReport = lazy(() => import('./features/inventory/KitchenCostReport'));

// ===== V. THU MUA & NCC =====
const SupplierManager = lazy(() => import('./features/supplier-management/SupplierManager'));
const SupplierRating = lazy(() => import('./features/supplier-management/SupplierRating'));
const PurchaseOrderManager = lazy(() => import('./features/po/PurchaseOrderManager'));
const PricingAndPOAutomation = lazy(() => import('./features/pricing/PricingAndPOAutomation'));
const ContractManager = lazy(() => import('./features/contracts/ContractManager'));

// ===== VI. TÀI CHÍNH & NHÂN SỰ =====
const FinanceControlSuite = lazy(() => import('./features/finance/FinanceControlSuite'));
const FoodCostMonitor = lazy(() => import('./features/finance/FoodCostMonitor'));
const ApprovalManager = lazy(() => import('./features/approvals/ApprovalManager'));
const ScheduleManager = lazy(() => import('./features/schedule/ScheduleManager'));
const AttendanceManager = lazy(() => import('./features/attendance/AttendanceManager'));
const PayrollManager = lazy(() => import('./features/payroll/PayrollManager'));
const KPIPayrollManager = lazy(() => import('./features/payroll/KPIPayrollManager'));
const StaffPage = lazy(() => import('./features/staff/StaffPage'));
const ImportStaffExcel = lazy(() => import('./features/staff/ImportStaffExcel'));
const SyncExternalData = lazy(() => import('./features/staff/SyncExternalData'));
const RecruitmentManager = lazy(() => import('./features/hr/RecruitmentManager'));
const HospitalInvoiceManager = lazy(() => import('./features/finance/HospitalInvoiceManager'));

const DailyMealReport = lazy(() => import('./features/reports/DailyMealReport'));
const TrainingAndSkills = lazy(() => import('./features/hr/TrainingAndSkills'));

// ===== VII. KIỂM TRA & TÀI LIỆU =====
const InspectionAndPenalty = lazy(() => import('./features/qa/InspectionAndPenalty'));
const ThreeStepInspector = lazy(() => import('./features/qa/ThreeStepInspector'));
const FoodPreparationLog = lazy(() => import('./features/qa/FoodPreparationLog'));
const SopAssessmentPreview = lazy(() => import('./features/qa/SopAssessmentPreview'));
const FoodSafetyIncidents = lazy(() => import('./features/qa/FoodSafetyIncidents'));
const CCPMonitor = lazy(() => import('./features/qa/CCPMonitor'));
const HaccpSampleManager = lazy(() => import('./features/qa/HaccpSampleManager')); 
const SatisfactionSurvey = lazy(() => import('./features/qa/SatisfactionSurvey'));
const CsatMonitor = lazy(() => import('./features/qa/CsatMonitor'));
const AidetVisualTraining = lazy(() => import('./features/qa/AidetVisualTraining'));
const ManagementReports = lazy(() => import('./features/reports/ManagementReports'));
const PublicSurvey = lazy(() => import('./features/qa/PublicSurvey'));
const DocumentManager = lazy(() => import('./features/documents/DocumentManager'));
const CorrespondenceManager = lazy(() => import('./features/documents/CorrespondenceManager'));
const SystemSettings = lazy(() => import('./features/settings/SystemSettings'));
const TraceabilityManager = lazy(() => import('./features/qa/TraceabilityManager'));

const AuditLogManager = lazy(() => import('./features/system/AuditLogManager'));

if (typeof window !== 'undefined') {
  window.alert = (message?: unknown) => toast(String(message));
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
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
                <Route path="/login" element={<LoginPage />} />
                <Route path="/survey" element={<PublicSurvey />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<MainLayout />}>
                    <Route index element={<ExecutiveDashboard />} />

                    {/* 🟢 DASHBOARD CHỦ TỊCH */}
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'KETOAN', 'FINANCE']} />}>
                      <Route path="/dashboard-chairman" element={<ChairmanDashboard />} />
                      <Route path="/daily-meal-report" element={<DailyMealReport />} />
                    </Route>
                    
                    {/* 1. NHÓM BÁN HÀNG */}
                    <Route path="/meal-distribution" element={<MealDistributionHub />} /> 
                    <Route path="/pos-canteen" element={<Floor2POSScreen key="floor2" floor={2} />} />
                    <Route path="/pos-beverage-t2" element={<Floor2POSScreen key="beverage" floor={2} isBeverage={true} />} />
                    <Route path="/pos-canteen-t4" element={<Floor2POSScreen key="floor4" floor={4} />} />
                    <Route path="/canteen-shift" element={<CanteenShift />} />
                    <Route path="/pos-mart" element={<MartCatalog />} />
                    <Route path="/pos-remote" element={<PosAndKitchenHub />} />
                    <Route path="/pos-sync-hub" element={<PosAndKitchenHub />} />

                    {/* 2. NHÓM DANH MỤC */}
                    <Route path="/products" element={<ProductManager />} />
                    <Route path="/menu-manager" element={<MenuManager />} />
                    <Route path="/dishes" element={<DishBOManager />} />
                    <Route path="/dishes-bom" element={<DishBomManager />} />
                    <Route path="/drinks" element={<DrinkRecipeManager />} />
                    <Route path="/menu-plan" element={<MenuOptimizationModule />} />
                    <Route path="/departments" element={<DepartmentsPage />} />
                    <Route path="/diets" element={<DietsPage />} />

                    {/* 3. NHÓM BẾP & BỆNH LÝ */}
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'BEP']} />}>
                       <Route path="/b1-routing" element={<ProductionCommandCenter />} />
                       <Route path="/food-preparation" element={<FoodPreparationLog />} />
                       <Route path="/clinical-meals" element={<ClinicalMealsManager />} />
                       <Route path="/patients" element={<PatientManager />} />
                       <Route path="/waste" element={<WasteManager />} />
                       <Route path="/meal-adjustment" element={<MealPortionAdjustment />} />
                       <Route path="/kitchen-production" element={<KitchenProduction />} />
                    </Route>

                    {/* 4. NHÓM KHO */}
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'KHO']} />}>
                      <Route path="/inventory" element={<InventoryDashboard />} />
                      <Route path="/warehouse" element={<SupermarketWarehouse />} />
                      <Route path="/import" element={<IngredientReceiptManager />} />
                      <Route path="/export" element={<ExportManager />} />
                      <Route path="/stock-ledger" element={<StockLedger />} />
                      <Route path="/transfer" element={<WarehouseTransfer />} />
                      <Route path="/inventory-report" element={<InventoryReport />} />
                      <Route path="/stocktake" element={<StocktakeManager />} />
                      <Route path="/expiry" element={<ExpiryWarningManager />} />
                      <Route path="/storage-monitor" element={<StorageMonitor />} />
                      <Route path="/kitchen-wip" element={<KitchenWIPManager />} />
                      <Route path="/yield-rate" element={<YieldRateManager />} />
                      <Route path="/suppliers" element={<SupplierManager />} />
                      <Route path="/supplier-rating" element={<SupplierRating />} />
                      <Route path="/po" element={<PurchaseOrderManager />} />
                      <Route path="/po-auto" element={<AutoPOManager />} />
                      <Route path="/pricing" element={<PricingAndPOAutomation />} />
                    </Route>

                    {/* 5. NHÓM TÀI CHÍNH, KẾ TOÁN, NHÂN SỰ */}
                    <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'KETOAN', 'MANAGER']} />}>
                      <Route path="/finance" element={<FinanceControlSuite />} />
                      <Route path="/debt" element={<DebtReconciliation />} />
                      <Route path="/food-cost" element={<FoodCostMonitor />} />
                      <Route path="/contracts" element={<ContractManager />} />
                      <Route path="/hospital-invoices" element={<HospitalInvoiceManager />} />
                      <Route path="/approvals" element={<ApprovalManager />} />
                      <Route path="/schedule" element={<ScheduleManager />} />
                      <Route path="/attendance" element={<AttendanceManager />} />
                      <Route path="/payroll" element={<PayrollManager />} />
                      <Route path="/payroll-kpi" element={<KPIPayrollManager />} />
                      <Route path="/staff" element={<StaffPage />} />
                      <Route path="/recruitment" element={<RecruitmentManager />} />
                      <Route path="/training-skills" element={<TrainingAndSkills />} />
                      <Route path="/kitchen-cost-report" element={<KitchenCostReport />} />
                    </Route>

                    {/* 6. NHÓM QA */}
                    <Route path="/qa-inspection" element={<InspectionAndPenalty />} />
                    <Route path="/qa-sop-preview" element={<SopAssessmentPreview />} />
                    <Route path="/qa-incidents" element={<FoodSafetyIncidents />} />
                    <Route path="/qa-three-step" element={<ThreeStepInspector />} />
                    <Route path="/qa-haccp-samples" element={<HaccpSampleManager />} /> 
                    <Route path="/qa-ccp" element={<CCPMonitor />} />
                    <Route path="/qa-traceability" element={<TraceabilityManager />} />
                    <Route path="/qa-survey" element={<SatisfactionSurvey />} /> 
                    <Route path="/qa-csat" element={<CsatMonitor />} />
                    <Route path="/qa-aidet-visual" element={<AidetVisualTraining />} />
                    
                    {/* 7. NHÓM QUẢN TRỊ CAO CẤP */}
                    <Route path="/management-reports" element={<ManagementReports />} />
                    <Route path="/correspondences" element={<CorrespondenceManager />} /> 
                    <Route path="/documents" element={<DocumentManager />} />
                    <Route path="/settings" element={<SystemSettings />} />
                    
                    <Route path="/staff/import" element={<AdminRoute><ImportStaffExcel /></AdminRoute>} />
                    <Route path="/staff/sync" element={<AdminRoute><SyncExternalData /></AdminRoute>} />
                    <Route path="/audit-logs" element={<AdminRoute><AuditLogManager /></AdminRoute>} />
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