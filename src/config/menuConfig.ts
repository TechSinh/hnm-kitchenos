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
  ChevronDown,
  ChevronRight,
  Calculator,
  Calendar,
  Clock,
  TrendingUp,
  FileSpreadsheet,
  LogOut,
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
  Search,
  Wallet,
  Layers,
  Pin,
  PinOff,
  Smartphone,
  Thermometer,
  BarChart3,
  HeartHandshake,
  Mail,
  Monitor,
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

export const MENU_GROUPS: MenuGroupDef[] = [
  {
    group: 'TỔNG QUAN & ĐIỀU HÀNG',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard },
      {
        name: 'Dashboard Chủ tịch',
        path: '/dashboard-chairman',
        icon: Landmark,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE],
      },
      {
        name: 'Duyệt yêu cầu',
        path: '/approvals',
        icon: ClipboardList,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE],
      },
      {
        name: 'Báo cáo Quản trị',
        path: '/management-reports',
        icon: BarChart3,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE],
        divider: true,
      },
      {
        name: 'Trạm Kiosk Mobile',
        path: '/kiosk',
        icon: Smartphone,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE, ROLES.WAREHOUSE, ROLES.CHEF, ROLES.QA, ROLES.COURIER],
      },
    ],
  },
  {
    group: 'BÁN HÀNG & POS',
    items: [
      {
        name: 'Điểm bán hàng',
        icon: ShoppingCart,
        children: [
          {
            name: 'POS Siêu thị T1',
            path: '/pos-mart',
            icon: ShoppingCart,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER, ROLES.WAREHOUSE],
          },
          {
            name: 'POS Căng tin T2',
            path: '/pos-canteen',
            icon: ShoppingCart,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
          {
            name: 'Quầy nước T2',
            path: '/pos-beverage-t2',
            icon: Coffee,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
          {
            name: 'POS TeaBreak T2',
            path: '/pos-teabreak-t2',
            icon: Coffee,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
          {
            name: 'POS Căng tin T4',
            path: '/pos-canteen-t4',
            icon: ShoppingCart,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
          {
            name: 'POS Tổ Chay T4',
            path: '/pos-vegan-t4',
            icon: Leaf,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
          {
            name: 'POS Phòng ăn YB',
            path: '/pos-doctor-yb',
            icon: Stethoscope,
            allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
          },
        ],
      },
      {
        name: 'Ca làm việc & Đối soát',
        path: '/canteen-shift',
        icon: Clock,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER],
      },
      {
        name: 'Trung tâm POS & Bếp',
        path: '/pos-sync-hub',
        icon: Layers,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER, ROLES.WAREHOUSE],
      },
      {
        name: 'Quản lý Sản phẩm POS',
        path: '/products',
        icon: Package,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER],
      },
    ],
  },
  {
    group: 'BẾP, THỰC ĐƠN & DINH DƯỠNG',
    items: [
      {
        name: 'Điều hành Bếp B1',
        path: '/b1-routing',
        icon: ChefHat,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE],
      },
      {
        name: 'Sản xuất & Nấu ăn',
        path: '/kitchen-production',
        icon: ChefHat,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE],
      },
      {
        name: 'Giám sát Hao hụt',
        path: '/waste',
        icon: AlertCircle,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE],
        divider: true,
      },
      {
        name: 'Thực đơn & Định mức',
        icon: BookOpen,
        children: [
          { name: 'Thực đơn & Dự trù NVL', path: '/menu-manager', icon: BookOpen, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Định mức Nguyên liệu (BOM)', path: '/dishes-bom', icon: ClipboardList, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Công thức Đồ uống', path: '/drinks', icon: Coffee, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Tối ưu Thực đơn', path: '/menu-plan', icon: TrendingUp, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
        ],
      },
      {
        name: 'Dinh dưỡng & Giao nhận Khoa',
        icon: Stethoscope,
        children: [
          { name: 'Y lệnh Suất ăn', path: '/clinical-meals', icon: ClipboardList, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Hồ sơ Bệnh nhân', path: '/patients', icon: User, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Danh mục Chế độ ăn', path: '/diets', icon: Apple, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Điều chỉnh Suất ăn', path: '/meal-adjustment', icon: Calculator, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Giao nhận 6 khung giờ', path: '/ward-delivery', icon: Truck, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
          { name: 'Cấp phát Suất ăn', path: '/meal-distribution', icon: Utensils, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.COURIER] },
        ],
      },
    ],
  },
  {
    group: 'KHO & THU MUA',
    items: [
      {
        name: 'Kế toán Kho & Điều phối',
        path: '/warehouse-accounting',
        icon: Layers,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE],
      },
      {
        name: 'Tổng quan Kho',
        path: '/inventory',
        icon: Package,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE],
        divider: true,
      },
      {
        name: 'Xuất - Nhập & Tồn',
        icon: ArrowRightLeft,
        children: [
          { name: 'Nhập kho (Bếp)', path: '/import', icon: Truck, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Phiếu Xuất Kho', path: '/export', icon: Truck, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Chuyển kho nội bộ', path: '/transfer', icon: ArrowRightLeft, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Kiểm kê (Stocktake)', path: '/stocktake', icon: ClipboardList, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Kho Siêu thị', path: '/warehouse', icon: PackagePlus, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Bếp trung gian (WIP)', path: '/kitchen-wip', icon: ChefHat, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Tỷ lệ Thu hồi (Yield)', path: '/yield-rate', icon: Scale, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
        ],
      },
      {
        name: 'Thu mua & NCC',
        icon: FileText,
        children: [
          { name: 'Đơn mua hàng (PO)', path: '/po', icon: FileText, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Gợi ý đặt hàng (Auto-PO)', path: '/po-auto', icon: Calculator, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Nhà cung cấp', path: '/suppliers', icon: Users, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Lịch sử Giá & Hợp đồng', path: '/pricing', icon: TrendingUp, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
        ],
      },
      {
        name: 'Sổ kho & Cảnh báo',
        icon: History,
        children: [
          { name: 'Báo cáo Nhập - Xuất - Tồn', path: '/inventory-report', icon: FileSpreadsheet, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Thẻ kho (Lịch sử)', path: '/stock-ledger', icon: History, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Cảnh báo Hết hạn (FEFO)', path: '/expiry', icon: AlertCircle, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
          { name: 'Giám sát Bảo quản', path: '/storage-monitor', icon: Thermometer, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE] },
        ],
      },
    ],
  },
  {
    group: 'TÀI CHÍNH & KẾ TOÁN',
    items: [
      { name: 'Báo cáo Tài chính', path: '/finance', icon: Banknote, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Đối soát & Công nợ NCC', path: '/debt', icon: Banknote, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Hóa đơn Bệnh viện (B2B)', path: '/hospital-invoices', icon: Landmark, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Hợp đồng (Kinh tế)', path: '/contracts', icon: FileText, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.FINANCE], divider: true },
      { name: 'Kiểm soát Food Cost & RCA', path: '/food-cost', icon: PieChart, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Dự báo Food Cost', path: '/food-cost-forecast', icon: TrendingUp, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE, ROLES.CHEF, ROLES.QA] },
      { name: 'Báo cáo Chi phí Mẻ nấu', path: '/kitchen-cost-report', icon: ChefHat, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Báo cáo Suất ăn (Pivot)', path: '/daily-meal-report', icon: FileSpreadsheet, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
    ],
  },
  {
    group: 'AN TOÀN THỰC PHẨM (QA)',
    items: [
      { name: 'Kiểm thực 3 bước', path: '/qa-three-step', icon: ClipboardList, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      { name: 'Lưu mẫu HACCP', path: '/qa-haccp-samples', icon: Beaker, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      { name: 'Giám sát CCP', path: '/qa-ccp', icon: ShieldAlert, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      { name: 'Nhật ký Sơ chế', path: '/food-preparation', icon: Utensils, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.CHEF, ROLES.QA, ROLES.COURIER, ROLES.FINANCE] },
      { name: 'Truy xuất Nguồn gốc', path: '/qa-traceability', icon: GitPullRequest, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      { name: 'Dashboard Truy xuất', path: '/traceability', icon: GitPullRequest, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.CHEF, ROLES.QA] },
      { name: 'Sự cố ATTP', path: '/qa-incidents', icon: AlertCircle, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      { name: 'Cơm & Thức ăn thừa T2/T4', path: '/qa-leftover-meals', icon: Scale, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
      {
        name: 'Đánh giá, CSAT & Đào tạo',
        icon: Award,
        children: [
          { name: 'Đánh giá Nhà cung cấp', path: '/supplier-rating', icon: Award, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
          { name: 'Kiểm tra & Kỷ luật', path: '/qa-inspection', icon: ShieldAlert, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
          { name: 'Khảo sát Hài lòng (CSAT)', path: '/qa-survey', icon: HeartHandshake, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
          { name: 'Đào tạo AIDET Trực quan', path: '/qa-aidet-visual', icon: GraduationCap, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF] },
        ],
      },
    ],
  },
  {
    group: 'NHÂN SỰ, CHẤM CÔNG & LƯƠNG',
    items: [
      { name: 'Quản lý Nhân sự', path: '/staff', icon: Users, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Tuyển dụng', path: '/recruitment', icon: Users, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Lịch trực Tuần', path: '/schedule', icon: Calendar, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Phân ca Ngày (TL.01)', path: '/hr/shift-planner', icon: Calendar, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Quản lý OT (Tăng ca)', path: '/hr/overtime', icon: Clock, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Đối soát Công & Chốt sổ', path: '/hr/attendance', icon: ClipboardList, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE], divider: true },
      {
        name: 'Đào tạo, Kỹ năng & KPI',
        icon: GraduationCap,
        children: [
          { name: 'Đào tạo & Kỹ năng', path: '/training-skills', icon: BookOpen, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
          { name: 'Ma trận Kỹ năng', path: '/hr/skill-matrix', icon: GraduationCap, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
          { name: 'Đánh giá KPI/SLA', path: '/hr/kpi-evaluation', icon: Award, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
        ],
      },
      {
        name: 'Tiền lương & Quỹ thưởng',
        icon: Wallet,
        children: [
          { name: 'Tính lương cơ bản & OT', path: '/payroll', icon: Calculator, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
          { name: 'Lương KPI (Đầu ra)', path: '/payroll-kpi', icon: Award, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
          { name: 'Quỹ thưởng KPI (TL.04)', path: '/hr/khp-bonus', icon: Wallet, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
        ],
      },
    ],
  },
  {
    group: 'HỆ THỐNG & DANH MỤC',
    items: [
      { name: 'Khoa Phòng (Ban hành)', path: '/departments', icon: Building2, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE] },
      { name: 'Quản lý Tài liệu', path: '/documents', icon: FileText, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE] },
      { name: 'Công văn & Văn bản', path: '/correspondences', icon: Mail, allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE] },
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
