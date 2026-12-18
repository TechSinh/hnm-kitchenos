import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  ShoppingCart,
  Utensils,
  ChefHat,
  ClipboardList,
  Scale,
  Package,
  Truck,
  Users,
  Banknote,
  FileText,
  ShieldAlert,
  Settings,
  Calculator,
  Calendar,
  Clock,
  TrendingUp,
  FileSpreadsheet,
  RefreshCw,
  AlertCircle,
  PackagePlus,
  User,
  Coffee,
  BookOpen,
  History,
  Building2,
  Apple,
  Landmark,
  GitPullRequest,
  Award,
  Beaker,
  PieChart,
  GraduationCap,
  ArrowRightLeft,
  Leaf,
  Stethoscope,
  Wallet,
  Layers,
  Smartphone,
  Thermometer,
  BarChart3,
  HeartHandshake,
  Mail,
  Monitor,
  LayoutGrid,
  Compass,
  Store,
  CupSoda,
  CakeSlice,
  UtensilsCrossed,
  FileSearch,
  ClipboardCheck,
  Flame,
  Receipt,
} from 'lucide-react';
import { ROLES } from '../lib/roles';

export type Role = (typeof ROLES)[keyof typeof ROLES];

export type MenuLeafItem = {
  name: string;
  path: string;
  icon: LucideIcon;
  allowedRoles?: readonly Role[];
  divider?: boolean;
};

export type MenuParentItem = {
  name: string;
  icon: LucideIcon;
  children: MenuLeafItem[];
};

export type MenuEntry = MenuLeafItem | MenuParentItem;

export type MenuGroupDef = {
  group: string;
  items: MenuEntry[];
};

/** Bộ role dùng lại — tránh lặp hàng trăm lần, dễ soát phân quyền */
const R_EXEC: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE];
const R_POS: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER];
const R_POS_WH: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER, ROLES.WAREHOUSE];
const R_KITCHEN: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE];
const R_WAREHOUSE: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE];
/** Như R_KITCHEN nhưng bỏ COURIER: shipper chỉ cần y lệnh/giao nhận, không cần sản xuất/BOM/thực đơn. Chỉ ẩn menu, route vẫn cho phép. */
const R_KITCHEN_OPS: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.FINANCE];
const R_QA: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF];
const R_HR: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE];

/**
 * MENU v3 (bản xem thử) — 10 nhóm theo quy trình hằng ngày: mua → kho → bếp → bán → tiền.
 * Xem docs/DE_XUAT_CAI_TO.md mục 3.
 *
 * NGUYÊN TẮC BẤT BIẾN:
 * 1. KHÔNG XÓA ROUTE. Mọi path cũ vẫn hoạt động → không gãy deep-link, QR, bookmark.
 * 2. Bản này chỉ đổi NHÓM và TÊN HIỂN THỊ; path và allowedRoles của từng mục giữ nguyên (không đổi phân quyền).
 * 3. Chưa gộp trang thành tab (cần viết trang mới): các mục trùng vẫn là mục riêng, xếp cạnh nhau.
 */
export const MENU_GROUPS: MenuGroupDef[] = [
  {
    group: '1. HÔM NAY',
    items: [
      {
        name: 'Việc hôm nay',
        icon: Compass,
        children: [
          { name: 'Trang chủ', path: '/', icon: LayoutDashboard },
          { name: 'Tất cả chức năng', path: '/command-center', icon: Compass },
          { name: 'Dashboard Chủ tịch', path: '/dashboard-chairman', icon: Landmark, allowedRoles: R_EXEC },
        ],
      },
      { name: 'Duyệt yêu cầu', path: '/approvals', icon: ClipboardList, allowedRoles: R_EXEC },
      {
        name: 'Màn hình nhanh (Kiosk)',
        path: '/kiosk',
        icon: Smartphone,
        allowedRoles: [...R_POS_WH, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE],
      },
    ],
  },
  {
    group: '2. MUA HÀNG',
    items: [
      { name: 'Đơn mua hàng', path: '/po', icon: FileText, allowedRoles: R_WAREHOUSE },
      { name: 'Máy gợi ý cần mua', path: '/po-auto', icon: Calculator, allowedRoles: R_WAREHOUSE },
      {
        name: 'Nhà cung cấp',
        icon: Users,
        children: [
          { name: 'Danh sách nhà cung cấp', path: '/suppliers', icon: Users, allowedRoles: R_WAREHOUSE },
          { name: 'Đánh giá nhà cung cấp', path: '/supplier-rating', icon: Award, allowedRoles: R_QA },
        ],
      },
      {
        name: 'Giá & Hợp đồng',
        icon: TrendingUp,
        children: [
          { name: 'Lịch sử giá', path: '/pricing', icon: TrendingUp, allowedRoles: R_WAREHOUSE },
          { name: 'Hợp đồng (Kinh tế)', path: '/contracts', icon: FileText, allowedRoles: R_WAREHOUSE },
        ],
      },
    ],
  },
  {
    group: '3. NHẬN HÀNG & KHO',
    items: [
      { name: 'Kế toán Kho & Điều phối', path: '/warehouse-accounting', icon: Layers, allowedRoles: R_WAREHOUSE },
      {
        name: 'Nhập – Xuất – Chuyển',
        icon: ArrowRightLeft,
        children: [
          { name: 'Nhập hàng (Bếp)', path: '/import', icon: Truck, allowedRoles: R_WAREHOUSE },
          { name: 'Xuất kho', path: '/export', icon: Truck, allowedRoles: R_WAREHOUSE },
          { name: 'Chuyển kho nội bộ', path: '/transfer', icon: ArrowRightLeft, allowedRoles: R_WAREHOUSE },
        ],
      },
      {
        name: 'Tồn kho',
        icon: Package,
        children: [
          { name: 'Tổng quan kho', path: '/inventory', icon: Package, allowedRoles: R_WAREHOUSE },
          { name: 'Kho Siêu thị', path: '/warehouse', icon: PackagePlus, allowedRoles: R_WAREHOUSE },
          { name: 'Kiểm kho', path: '/stocktake', icon: ClipboardList, allowedRoles: R_WAREHOUSE },
        ],
      },
      {
        name: 'Sổ kho & Cảnh báo',
        icon: History,
        children: [
          { name: 'Hàng sắp hết hạn, xuất trước', path: '/expiry', icon: AlertCircle, allowedRoles: R_WAREHOUSE },
          { name: 'Thẻ kho (Lịch sử)', path: '/stock-ledger', icon: History, allowedRoles: R_WAREHOUSE },
        ],
      },
    ],
  },
  {
    group: '4. BẾP & MÓN ĂN',
    items: [
      { name: 'Điều hành Bếp B1', path: '/b1-routing', icon: ChefHat, allowedRoles: R_KITCHEN },
      { name: 'Nấu ăn hôm nay', path: '/kitchen-production', icon: Flame, allowedRoles: R_KITCHEN_OPS },
      { name: 'Giám sát Hao hụt', path: '/waste', icon: AlertCircle, allowedRoles: R_KITCHEN_OPS },
      {
        name: 'Thực đơn & Công thức',
        icon: BookOpen,
        children: [
          { name: 'Món hôm nay & Dự trù NVL', path: '/menu-manager', icon: BookOpen, allowedRoles: R_KITCHEN_OPS },
          { name: 'Công thức món', path: '/dishes-bom', icon: ClipboardList, allowedRoles: R_KITCHEN_OPS },
          { name: 'Công thức Đồ uống', path: '/drinks', icon: Coffee, allowedRoles: R_KITCHEN_OPS },
          { name: 'Tối ưu Thực đơn', path: '/menu-plan', icon: TrendingUp, allowedRoles: R_KITCHEN_OPS },
        ],
      },
      {
        name: 'Sơ chế & Bán thành phẩm',
        icon: Utensils,
        children: [
          { name: 'Nhật ký Sơ chế', path: '/food-preparation', icon: Utensils, allowedRoles: R_KITCHEN_OPS },
          { name: 'Bán thành phẩm (bếp trung gian)', path: '/kitchen-wip', icon: ChefHat, allowedRoles: R_WAREHOUSE },
          { name: 'Tỷ lệ nấu ra được', path: '/yield-rate', icon: Scale, allowedRoles: R_WAREHOUSE },
        ],
      },
    ],
  },
  {
    group: '5. SUẤT ĂN BỆNH NHÂN',
    items: [
      {
        name: 'Suất ăn bệnh lý',
        icon: Stethoscope,
        children: [
          { name: 'Y lệnh Suất ăn', path: '/clinical-meals', icon: ClipboardList, allowedRoles: R_KITCHEN },
          { name: 'Hồ sơ Bệnh nhân', path: '/patients', icon: User, allowedRoles: R_KITCHEN },
          { name: 'Danh mục Chế độ ăn', path: '/diets', icon: Apple, allowedRoles: R_KITCHEN },
          { name: 'Điều chỉnh Suất ăn', path: '/meal-adjustment', icon: Calculator, allowedRoles: R_KITCHEN },
          { name: 'Số suất theo khoa', path: '/ward-meal-counts', icon: ClipboardList, allowedRoles: R_KITCHEN },
        ],
      },
      {
        name: 'Giao nhận & Cấp phát',
        icon: Truck,
        children: [
          { name: 'Giao nhận 6 khung giờ', path: '/ward-delivery', icon: Truck, allowedRoles: R_KITCHEN },
          {
            name: 'Cấp phát Suất ăn',
            path: '/meal-distribution',
            icon: Utensils,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.COURIER],
          },
        ],
      },
    ],
  },
  {
    group: '6. BÁN HÀNG',
    items: [
      {
        name: 'Quầy bán',
        icon: ShoppingCart,
        children: [
          { name: 'Siêu thị T1', path: '/pos-mart', icon: Store, allowedRoles: R_POS_WH },
          { name: 'Căng tin T2', path: '/pos-canteen', icon: ShoppingCart, allowedRoles: R_POS },
          { name: 'Quầy nước T2', path: '/pos-beverage-t2', icon: CupSoda, allowedRoles: R_POS },
          { name: 'TeaBreak T2', path: '/pos-teabreak-t2', icon: CakeSlice, allowedRoles: R_POS },
          { name: 'Căng tin T4', path: '/pos-canteen-t4', icon: UtensilsCrossed, allowedRoles: R_POS },
          { name: 'Tổ Chay T4', path: '/pos-vegan-t4', icon: Leaf, allowedRoles: R_POS },
          { name: 'Phòng ăn YB', path: '/pos-doctor-yb', icon: Stethoscope, allowedRoles: R_POS },
        ],
      },
      { name: 'Mở/Chốt ca & Đối soát tiền', path: '/canteen-shift', icon: Clock, allowedRoles: R_POS },
      { name: 'Sản phẩm bán', path: '/products', icon: Package, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER] },
      { name: 'Đồng bộ bán hàng ↔ Bếp', path: '/pos-sync-hub', icon: Layers, allowedRoles: R_POS_WH },
    ],
  },
  {
    group: '7. AN TOÀN THỰC PHẨM',
    items: [
      { name: 'Kiểm thực 3 bước', path: '/qa-three-step', icon: ClipboardCheck, allowedRoles: R_QA },
      { name: 'Lưu mẫu', path: '/qa-haccp-samples', icon: Beaker, allowedRoles: R_QA },
      { name: 'Điểm kiểm soát an toàn', path: '/qa-ccp', icon: ShieldAlert, allowedRoles: R_QA },
      { name: 'Giám sát Bảo quản (nhiệt độ)', path: '/storage-monitor', icon: Thermometer, allowedRoles: R_WAREHOUSE },
      { name: 'Sự cố ATTP', path: '/qa-incidents', icon: AlertCircle, allowedRoles: R_QA },
      { name: 'Cơm & Thức ăn thừa T2/T4', path: '/qa-leftover-meals', icon: Scale, allowedRoles: R_QA },
      // /qa-traceability (tra cứu 1 lô, 3 bước) không còn trong menu: Dashboard bao phủ; route giữ nguyên, còn link từ Y lệnh Suất ăn.
      {
        name: 'Truy xuất Nguồn gốc',
        path: '/traceability',
        icon: GitPullRequest,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.CHEF, ROLES.QA],
      },
      {
        name: 'Kiểm tra & Khách khen/chê',
        icon: Award,
        children: [
          { name: 'Kiểm tra & Kỷ luật', path: '/qa-inspection', icon: ShieldAlert, allowedRoles: R_QA },
          { name: 'Khảo sát hài lòng', path: '/qa-survey', icon: HeartHandshake, allowedRoles: R_QA },
          { name: 'Theo dõi khách khen/chê', path: '/qa-csat', icon: BarChart3, allowedRoles: R_QA },
          { name: 'Xem trước đánh giá SOP', path: '/qa-sop-preview', icon: FileSearch, allowedRoles: R_QA },
        ],
      },
    ],
  },
  {
    group: '8. TIỀN & BÁO CÁO',
    items: [
      { name: 'Công nợ nhà cung cấp', path: '/debt', icon: Banknote, allowedRoles: R_EXEC },
      { name: 'Hóa đơn Bệnh viện', path: '/hospital-invoices', icon: Landmark, allowedRoles: R_EXEC },
      {
        name: 'Doanh thu & Giá vốn',
        icon: PieChart,
        children: [
          { name: 'Báo cáo Quản trị', path: '/management-reports', icon: BarChart3, allowedRoles: R_EXEC },
          { name: 'Báo cáo Doanh thu', path: '/revenue-report', icon: BarChart3, allowedRoles: R_EXEC },
          { name: 'Báo cáo Tài chính', path: '/finance', icon: Banknote, allowedRoles: R_EXEC },
          { name: 'Giá vốn: Báo cáo & nguyên nhân', path: '/food-cost', icon: PieChart, allowedRoles: R_EXEC },
          {
            name: 'Giá vốn: Dự báo & Theo dõi',
            path: '/food-cost-forecast',
            icon: TrendingUp,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE, ROLES.CHEF, ROLES.QA],
          },
          { name: 'Chi phí Mẻ nấu', path: '/kitchen-cost-report', icon: Receipt, allowedRoles: R_EXEC },
        ],
      },
      {
        name: 'Báo cáo Suất ăn & Kho',
        icon: FileSpreadsheet,
        children: [
          { name: 'Báo cáo Suất ăn (Pivot)', path: '/daily-meal-report', icon: FileSpreadsheet, allowedRoles: R_EXEC },
          { name: 'Báo cáo Nhập – Xuất – Tồn', path: '/inventory-report', icon: FileSpreadsheet, allowedRoles: R_WAREHOUSE },
        ],
      },
    ],
  },
  {
    group: '9. NHÂN SỰ & LƯƠNG',
    items: [
      {
        name: 'Hồ sơ Nhân sự',
        icon: Users,
        children: [
          { name: 'Hồ sơ nhân sự', path: '/staff', icon: Users, allowedRoles: R_HR },
          { name: 'Tuyển dụng', path: '/recruitment', icon: Users, allowedRoles: R_HR },
        ],
      },
      {
        name: 'Lịch trực & Phân ca',
        icon: Calendar,
        children: [
          { name: 'Lịch tuần', path: '/schedule', icon: Calendar, allowedRoles: R_HR },
          { name: 'Phân ca theo ngày', path: '/hr/shift-planner', icon: Calendar, allowedRoles: R_HR },
        ],
      },
      {
        name: 'Công & Lương',
        icon: ClipboardList,
        children: [
          { name: 'Chấm công & chốt sổ', path: '/hr/attendance', icon: ClipboardList, allowedRoles: R_HR },
          { name: 'Tăng ca (OT)', path: '/hr/overtime', icon: Clock, allowedRoles: R_HR },
        ],
      },
      {
        name: 'KPI & Đào tạo',
        icon: GraduationCap,
        children: [
          { name: 'Đào tạo & Kỹ năng', path: '/training-skills', icon: BookOpen, allowedRoles: R_HR },
          { name: 'Ma trận Kỹ năng', path: '/hr/skill-matrix', icon: GraduationCap, allowedRoles: R_HR },
          { name: 'Đánh giá KPI/SLA', path: '/hr/kpi-evaluation', icon: Award, allowedRoles: R_HR },
          // Phải khớp ProtectedRoute ['ADMIN','MANAGER','QA','CHEF'] trong App.tsx.
          // KHÔNG dùng R_HR: FINANCE sẽ thấy mục rồi bị đá 403.
          { name: 'Đào tạo AIDET Trực quan', path: '/qa-aidet-visual', icon: GraduationCap, allowedRoles: R_QA },
        ],
      },
      {
        name: 'Lương & Thưởng',
        icon: Wallet,
        children: [
          { name: 'Bảng lương', path: '/payroll', icon: Calculator, allowedRoles: R_HR },
          { name: 'Lương theo KPI', path: '/payroll-kpi', icon: Award, allowedRoles: R_HR },
          { name: 'Quỹ thưởng', path: '/hr/kpi-bonus', icon: Wallet, allowedRoles: R_HR },
        ],
      },
    ],
  },
  {
    group: '10. HỆ THỐNG',
    items: [
      { name: 'Khoa Phòng (Ban hành)', path: '/departments', icon: Building2, allowedRoles: R_HR },
      {
        name: 'Tài liệu & Công văn',
        icon: FileText,
        children: [
          { name: 'Quản lý Tài liệu', path: '/documents', icon: FileText, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE] },
          { name: 'Công văn & Văn bản', path: '/correspondences', icon: Mail, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE] },
        ],
      },
      {
        name: 'Dữ liệu Nhân sự',
        icon: Users,
        children: [
          { name: 'Nhập nhân sự từ Excel', path: '/staff/import', icon: FileSpreadsheet, allowedRoles: [ROLES.ADMIN] },
          { name: 'Đồng bộ dữ liệu nhân sự', path: '/staff/sync', icon: RefreshCw, allowedRoles: [ROLES.ADMIN] },
        ],
      },
      { name: 'Thiết bị POS', path: '/pos-device-registry', icon: Monitor, allowedRoles: [ROLES.ADMIN] },
      { name: 'Cài đặt Hệ thống', path: '/settings', icon: Settings, allowedRoles: [ROLES.ADMIN] },
      { name: 'Nhật ký hoạt động', path: '/audit-logs', icon: History, allowedRoles: [ROLES.ADMIN] },
    ],
  },
];

export const MENU_GROUPS_FROM_CONFIG: MenuGroupDef[] = MENU_GROUPS;
export const MENU_LEAVES: MenuLeafItem[] = MENU_GROUPS.flatMap((g) =>
  g.items.flatMap((e) => {
    if ('path' in e) return [e];
    return e.children;
  })
);
export const MENU_BY_PATH: Record<string, MenuLeafItem> = MENU_LEAVES.reduce((acc, item) => {
  acc[item.path] = item;
  return acc;
}, {} as Record<string, MenuLeafItem>);

export const MENU_CONFIG = { MENU_GROUPS, MENU_LEAVES, MENU_BY_PATH };
export default MENU_CONFIG;
