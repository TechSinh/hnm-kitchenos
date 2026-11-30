import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
import type { LucideIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { canAccessMenuItem } from '../lib/access';
import { normalizeRole, ROLES, type Role } from '../lib/roles';

type LeafItem = {
  name: string;
  path: string;
  icon: LucideIcon;
  allowedRoles?: readonly Role[];
  divider?: boolean;
};

type ParentItem = {
  name: string;
  icon: LucideIcon;
  children: LeafItem[];
};

type MenuEntry = LeafItem | ParentItem;

type MenuGroupDef = {
  group: string;
  items: MenuEntry[];
};

const ROLES_ALL_OPS: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.FINANCE,
  ROLES.WAREHOUSE,
  ROLES.CHEF,
  ROLES.QA,
  ROLES.COURIER,
];
const ROLES_EXEC: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE];
const ROLES_POS_ALL: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.CASHIER];
const ROLES_POS_WAREHOUSE: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.CASHIER,
  ROLES.WAREHOUSE,
];
const ROLES_KITCHEN_NUTRITION: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.CHEF,
  ROLES.QA,
  ROLES.COURIER,
  ROLES.FINANCE,
];
const ROLES_INVENTORY: readonly Role[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.WAREHOUSE,
  ROLES.FINANCE,
];
const ROLES_QA: readonly Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.CHEF];

const MENU_GROUPS: MenuGroupDef[] = [
  {
    group: 'TỔNG QUAN & ĐIỀU HÀNH',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard },
      {
        name: 'Dashboard Chủ tịch',
        path: '/dashboard-chairman',
        icon: Landmark,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Duyệt yêu cầu',
        path: '/approvals',
        icon: ClipboardList,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Báo cáo Quản trị',
        path: '/management-reports',
        icon: BarChart3,
        allowedRoles: ROLES_EXEC,
        divider: true,
      },
      {
        name: 'Trạm Kiosk Mobile',
        path: '/kiosk',
        icon: Smartphone,
        allowedRoles: ROLES_ALL_OPS,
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
            allowedRoles: ROLES_POS_WAREHOUSE,
          },
          {
            name: 'POS Căng tin T2',
            path: '/pos-canteen',
            icon: ShoppingCart,
            allowedRoles: ROLES_POS_ALL,
          },
          {
            name: 'Quầy nước T2',
            path: '/pos-beverage-t2',
            icon: Coffee,
            allowedRoles: ROLES_POS_ALL,
          },
          {
            name: 'POS TeaBreak T2',
            path: '/pos-teabreak-t2',
            icon: Coffee,
            allowedRoles: ROLES_POS_ALL,
          },
          {
            name: 'POS Căng tin T4',
            path: '/pos-canteen-t4',
            icon: ShoppingCart,
            allowedRoles: ROLES_POS_ALL,
          },
          {
            name: 'POS Tổ Chay T4',
            path: '/pos-vegan-t4',
            icon: Leaf,
            allowedRoles: ROLES_POS_ALL,
          },
          {
            name: 'POS Phòng ăn YB',
            path: '/pos-doctor-yb',
            icon: Stethoscope,
            allowedRoles: ROLES_POS_ALL,
          },
        ],
      },
      {
        name: 'Ca làm việc & Đối soát',
        path: '/canteen-shift',
        icon: Clock,
        allowedRoles: ROLES_POS_ALL,
      },
      {
        name: 'Trung tâm POS & Bếp',
        path: '/pos-sync-hub',
        icon: Layers,
        allowedRoles: ROLES_POS_WAREHOUSE,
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
        allowedRoles: ROLES_KITCHEN_NUTRITION,
      },
      {
        name: 'Sản xuất & Nấu ăn',
        path: '/kitchen-production',
        icon: ChefHat,
        allowedRoles: ROLES_KITCHEN_NUTRITION,
      },
      {
        name: 'Giám sát Hao hụt',
        path: '/waste',
        icon: AlertCircle,
        allowedRoles: ROLES_KITCHEN_NUTRITION,
        divider: true,
      },
      {
        name: 'Thực đơn & Định mức',
        icon: BookOpen,
        children: [
          {
            name: 'Thực đơn & Dự trù NVL',
            path: '/menu-manager',
            icon: BookOpen,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Định mức Nguyên liệu (BOM)',
            path: '/dishes-bom',
            icon: ClipboardList,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Công thức Đồ uống',
            path: '/drinks',
            icon: Coffee,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Tối ưu Thực đơn',
            path: '/menu-plan',
            icon: TrendingUp,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
        ],
      },
      {
        name: 'Dinh dưỡng & Giao nhận Khoa',
        icon: Stethoscope,
        children: [
          {
            name: 'Y lệnh Suất ăn',
            path: '/clinical-meals',
            icon: ClipboardList,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Hồ sơ Bệnh nhân',
            path: '/patients',
            icon: User,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Danh mục Chế độ ăn',
            path: '/diets',
            icon: Apple,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Điều chỉnh Suất ăn',
            path: '/meal-adjustment',
            icon: Calculator,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
          {
            name: 'Giao nhận 6 khung giờ',
            path: '/ward-delivery',
            icon: Truck,
            allowedRoles: ROLES_KITCHEN_NUTRITION,
          },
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
    group: 'KHO & THU MUA',
    items: [
      {
        name: 'Kế toán Kho & Điều phối',
        path: '/warehouse-accounting',
        icon: Layers,
        allowedRoles: ROLES_INVENTORY,
      },
      {
        name: 'Tổng quan Kho',
        path: '/inventory',
        icon: Package,
        allowedRoles: ROLES_INVENTORY,
        divider: true,
      },
      {
        name: 'Xuất - Nhập & Tồn',
        icon: ArrowRightLeft,
        children: [
          {
            name: 'Nhập kho (Bếp)',
            path: '/import',
            icon: Truck,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Phiếu Xuất Kho',
            path: '/export',
            icon: Truck,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Chuyển kho nội bộ',
            path: '/transfer',
            icon: ArrowRightLeft,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Kiểm kê (Stocktake)',
            path: '/stocktake',
            icon: ClipboardList,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Kho Siêu thị',
            path: '/warehouse',
            icon: PackagePlus,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Bếp trung gian (WIP)',
            path: '/kitchen-wip',
            icon: ChefHat,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Tỷ lệ Thu hồi (Yield)',
            path: '/yield-rate',
            icon: Scale,
            allowedRoles: ROLES_INVENTORY,
          },
        ],
      },
      {
        name: 'Thu mua & NCC',
        icon: FileText,
        children: [
          {
            name: 'Đơn mua hàng (PO)',
            path: '/po',
            icon: FileText,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Gợi ý đặt hàng (Auto-PO)',
            path: '/po-auto',
            icon: Calculator,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Nhà cung cấp',
            path: '/suppliers',
            icon: Users,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Lịch sử Giá & Hợp đồng',
            path: '/pricing',
            icon: TrendingUp,
            allowedRoles: ROLES_INVENTORY,
          },
        ],
      },
      {
        name: 'Sổ kho & Cảnh báo',
        icon: History,
        children: [
          {
            name: 'Báo cáo Nhập - Xuất - Tồn',
            path: '/inventory-report',
            icon: FileSpreadsheet,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Thẻ kho (Lịch sử)',
            path: '/stock-ledger',
            icon: History,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Cảnh báo Hết hạn (FEFO)',
            path: '/expiry',
            icon: AlertCircle,
            allowedRoles: ROLES_INVENTORY,
          },
          {
            name: 'Giám sát Bảo quản',
            path: '/storage-monitor',
            icon: Thermometer,
            allowedRoles: ROLES_INVENTORY,
          },
        ],
      },
    ],
  },
  {
    group: 'TÀI CHÍNH & KẾ TOÁN',
    items: [
      {
        name: 'Báo cáo Tài chính',
        path: '/finance',
        icon: Banknote,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Đối soát & Công nợ NCC',
        path: '/debt',
        icon: Banknote,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Hóa đơn Bệnh viện (B2B)',
        path: '/hospital-invoices',
        icon: Landmark,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Hợp đồng (Kinh tế)',
        path: '/contracts',
        icon: FileText,
        allowedRoles: ROLES_INVENTORY,
        divider: true,
      },
      {
        name: 'Kiểm soát Food Cost & RCA',
        path: '/food-cost',
        icon: PieChart,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Dự báo Food Cost',
        path: '/food-cost-forecast',
        icon: TrendingUp,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE, ROLES.CHEF, ROLES.QA],
      },
      {
        name: 'Báo cáo Chi phí Mẻ nấu',
        path: '/kitchen-cost-report',
        icon: ChefHat,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Báo cáo Suất ăn (Pivot)',
        path: '/daily-meal-report',
        icon: FileSpreadsheet,
        allowedRoles: ROLES_EXEC,
      },
    ],
  },
  {
    group: 'AN TOÀN THỰC PHẨM (QA)',
    items: [
      {
        name: 'Kiểm thực 3 bước',
        path: '/qa-three-step',
        icon: ClipboardList,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Lưu mẫu HACCP',
        path: '/qa-haccp-samples',
        icon: Beaker,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Giám sát CCP',
        path: '/qa-ccp',
        icon: ShieldAlert,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Nhật ký Sơ chế',
        path: '/food-preparation',
        icon: Utensils,
        allowedRoles: ROLES_KITCHEN_NUTRITION,
      },
      {
        name: 'Truy xuất Nguồn gốc',
        path: '/qa-traceability',
        icon: GitPullRequest,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Dashboard Truy xuất',
        path: '/traceability',
        icon: GitPullRequest,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.WAREHOUSE, ROLES.CHEF, ROLES.QA],
      },
      {
        name: 'Sự cố ATTP',
        path: '/qa-incidents',
        icon: AlertCircle,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Cơm & Thức ăn thừa T2/T4',
        path: '/qa-leftover-meals',
        icon: Scale,
        allowedRoles: ROLES_QA,
      },
      {
        name: 'Đánh giá, CSAT & Đào tạo',
        icon: Award,
        children: [
          {
            name: 'Đánh giá Nhà cung cấp',
            path: '/supplier-rating',
            icon: Award,
            allowedRoles: ROLES_QA,
          },
          {
            name: 'Kiểm tra & Kỷ luật',
            path: '/qa-inspection',
            icon: ShieldAlert,
            allowedRoles: ROLES_QA,
          },
          {
            name: 'Khảo sát Hài lòng (CSAT)',
            path: '/qa-csat',
            icon: HeartHandshake,
            allowedRoles: ROLES_QA,
          },
          {
            name: 'Đào tạo AIDET Trực quan',
            path: '/qa-aidet-visual',
            icon: GraduationCap,
            allowedRoles: ROLES_QA,
          },
        ],
      },
    ],
  },
  {
    group: 'NHÂN SỰ, CHẤM CÔNG & LƯƠNG',
    items: [
      {
        name: 'Quản lý Nhân sự',
        path: '/staff',
        icon: Users,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Tuyển dụng',
        path: '/recruitment',
        icon: Users,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Lịch trực Tuần',
        path: '/schedule',
        icon: Calendar,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Phân ca Ngày (TL.01)',
        path: '/hr/shift-planner',
        icon: Calendar,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Quản lý OT (Tăng ca)',
        path: '/hr/overtime',
        icon: Clock,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Đối soát Công & Chốt sổ',
        path: '/hr/attendance',
        icon: ClipboardList,
        allowedRoles: ROLES_EXEC,
        divider: true,
      },
      {
        name: 'Đào tạo, Kỹ năng & KPI',
        icon: GraduationCap,
        children: [
          {
            name: 'Đào tạo & Kỹ năng',
            path: '/training-skills',
            icon: BookOpen,
            allowedRoles: ROLES_EXEC,
          },
          {
            name: 'Ma trận Kỹ năng',
            path: '/hr/skill-matrix',
            icon: GraduationCap,
            allowedRoles: ROLES_EXEC,
          },
          {
            name: 'Đánh giá KPI/SLA',
            path: '/hr/kpi-evaluation',
            icon: Award,
            allowedRoles: ROLES_EXEC,
          },
        ],
      },
      {
        name: 'Tiền lương & Quỹ thưởng',
        icon: Wallet,
        children: [
          {
            name: 'Tính lương cơ bản & OT',
            path: '/payroll',
            icon: Calculator,
            allowedRoles: ROLES_EXEC,
          },
          {
            name: 'Lương KPI (Đầu ra)',
            path: '/payroll-kpi',
            icon: Award,
            allowedRoles: ROLES_EXEC,
          },
          {
            name: 'Quỹ thưởng KPI (TL.04)',
            path: '/hr/kpi-bonus',
            icon: Wallet,
            allowedRoles: ROLES_EXEC,
          },
        ],
      },
    ],
  },
  {
    group: 'HỆ THỐNG & DANH MỤC',
    items: [
      {
        name: 'Khoa Phòng (Ban hành)',
        path: '/departments',
        icon: Building2,
        allowedRoles: ROLES_EXEC,
      },
      {
        name: 'Quản lý Tài liệu',
        path: '/documents',
        icon: FileText,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE],
      },
      {
        name: 'Công văn & Văn bản',
        path: '/correspondences',
        icon: Mail,
        allowedRoles: [ROLES.ADMIN, ROLES.MANAGER, ROLES.QA, ROLES.FINANCE],
      },
      {
        name: 'Thiết bị POS',
        path: '/pos-device-registry',
        icon: Monitor,
        allowedRoles: [ROLES.ADMIN],
      },
      {
        name: 'Cài đặt Hệ thống',
        path: '/settings',
        icon: Settings,
        allowedRoles: [ROLES.ADMIN],
      },
      {
        name: 'Nhật ký hoạt động',
        path: '/audit-logs',
        icon: History,
        allowedRoles: [ROLES.ADMIN],
      },
    ],
  },
];

const ROLE_LABELS: Record<string, string> = {
  [ROLES.ADMIN]: 'Quản trị viên',
  [ROLES.MANAGER]: 'Quản lý',
  [ROLES.FINANCE]: 'Kế toán / Tài chính',
  [ROLES.WAREHOUSE]: 'Thủ kho',
  [ROLES.CHEF]: 'Bếp / Sản xuất',
  [ROLES.CASHIER]: 'Thu ngân',
  [ROLES.QA]: 'QA / ATTP',
  [ROLES.COURIER]: 'Giao nhận bệnh lý',
  [ROLES.VIEWER]: 'Người xem',
};

type SidebarProps = { isOpen?: boolean; setIsOpen?: (open: boolean) => void };

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const PINNED_STORAGE_KEY = 'hnm.sidebar.pinned.v1';
const MAX_PINNED_ITEMS = 5;

function readPinnedPaths(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function MenuLeafLink({
  item,
  isNested,
  isPinned,
  onTogglePin,
  onNavigate,
}: {
  item: LeafItem;
  isNested?: boolean;
  isPinned?: boolean;
  onTogglePin?: (path: string) => void;
  onNavigate: () => void;
}) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive = pathname === item.path;

  return (
    <>
      <div className="group/row relative flex items-center">
        <NavLink
          to={item.path}
          end={item.path === '/'}
          onClick={onNavigate}
          className={`group flex flex-1 items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 pr-8 font-medium transition-all ${
            isNested ? 'text-[12.5px]' : 'text-[13px]'
          } ${
            isActive
              ? 'border-blue-400/20 bg-blue-500/15 text-blue-200 shadow-inner shadow-blue-950/20'
              : 'text-slate-400 hover:border-white/5 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-200'
            }`}
          />
          <span className="truncate">{item.name}</span>
        </NavLink>
        {onTogglePin && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTogglePin(item.path);
            }}
            title={isPinned ? 'Bỏ ghim menu' : 'Ghim lên đầu Sidebar'}
            aria-label={isPinned ? `Bỏ ghim ${item.name}` : `Ghim ${item.name}`}
            className={`absolute right-1.5 rounded-lg p-1 transition-opacity ${
              isPinned
                ? 'text-cyan-400 opacity-100 hover:bg-white/10'
                : 'text-slate-500 opacity-0 hover:bg-white/10 hover:text-slate-200 group-hover/row:opacity-100'
            }`}
          >
            {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
      {item.divider && <div className="mx-3 my-2 h-px bg-slate-800" />}
    </>
  );
}

export default function Sidebar({ isOpen = false, setIsOpen = () => {} }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, user, signOut } = useAuth();

  const [userProfile, setUserProfile] = useState({ name: 'Đang tải...', roleLabel: '' });
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});
  const [pinnedPaths, setPinnedPaths] = useState<string[]>(() => readPinnedPaths());

  const keyword = normalize(search.trim());

  const pinnedItems = useMemo(() => {
    const byPath = new Map<string, LeafItem>();
    for (const group of MENU_GROUPS) {
      for (const entry of group.items) {
        if ('path' in entry) {
          byPath.set(entry.path, entry);
        } else {
          for (const child of entry.children) {
            byPath.set(child.path, child);
          }
        }
      }
    }
    return pinnedPaths
      .map((p) => byPath.get(p))
      .filter((item): item is LeafItem => Boolean(item && canAccessMenuItem(item, role)));
  }, [pinnedPaths, role]);

  const togglePin = (path: string) => {
    setPinnedPaths((prev) => {
      let next: string[];
      if (prev.includes(path)) {
        next = prev.filter((p) => p !== path);
      } else {
        if (prev.length >= MAX_PINNED_ITEMS) {
          toast.info(`Chỉ ghim tối đa ${MAX_PINNED_ITEMS} mục hay dùng.`);
          return prev;
        }
        next = [...prev, path];
      }
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const filteredGroups = useMemo(() => {
    return MENU_GROUPS.map((group) => {
      const items = group.items
        .map((entry): MenuEntry | null => {
          if ('path' in entry) {
            if (!canAccessMenuItem(entry, role)) return null;
            if (keyword && !normalize(entry.name).includes(keyword)) return null;
            return entry;
          }
          const children = entry.children.filter((child) => {
            if (!canAccessMenuItem(child, role)) return false;
            if (keyword && !normalize(child.name).includes(keyword)) return false;
            return true;
          });
          if (children.length === 0) return null;
          return { ...entry, children };
        })
        .filter((x): x is MenuEntry => x !== null);

      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [keyword, role]);

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (authUser) {
        const canonicalRole = normalizeRole(role);
        const roleLabel = ROLE_LABELS[canonicalRole] || 'Nhân viên';
        const displayName =
          authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'admin';
        setUserProfile({ name: displayName, roleLabel });
      }
    };
    fetchUser();
  }, [role, user]);

  useEffect(() => {
    const path = location.pathname;
    const nextGroups: Record<string, boolean> = {};
    const nextSubs: Record<string, boolean> = {};

    for (const group of MENU_GROUPS) {
      for (const entry of group.items) {
        if ('path' in entry) {
          if (entry.path === path) nextGroups[group.group] = true;
        } else if (entry.children.some((c) => c.path === path)) {
          nextGroups[group.group] = true;
          nextSubs[entry.name] = true;
        }
      }
    }

    if (Object.keys(nextGroups).length > 0) {
      setOpenGroups((prev) => ({ ...prev, ...nextGroups }));
    }
    if (Object.keys(nextSubs).length > 0) {
      setOpenSubmenus((prev) => ({ ...prev, ...nextSubs }));
    }
  }, [location.pathname]);

  const toggleGroup = (name: string) =>
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));

  const toggleSubmenu = (name: string) =>
    setOpenSubmenus((prev) => ({ ...prev, [name]: !prev[name] }));

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
      toast.success('Đã đăng xuất!');
    } catch (error) {
      console.error('Không thể đăng xuất khỏi Supabase:', error);
      toast.error('Không thể đăng xuất khỏi Supabase. Vui lòng thử lại.');
    }
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[min(19rem,88vw)] shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-300 shadow-2xl transition-transform duration-200 md:static md:z-auto md:w-72 md:translate-x-0 ${
          isOpen ? 'translate-x-0 visible' : '-translate-x-full invisible md:visible'
        }`}
      >
        <div className="flex h-[4.5rem] shrink-0 items-center border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-950/50">
              <ChefHat className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-sm leading-tight">HNM KITCHENOS</h1>
              <p className="text-[10px] font-medium text-slate-400">Vận hành bếp &amp; dịch vụ</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-b border-white/10 px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm menu..."
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-[13px] text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none"
            />
          </div>
        </div>

        <nav
          aria-label="Điều hướng chính"
          className="custom-scrollbar flex-1 space-y-1 overflow-y-auto p-3"
        >
          {!keyword && pinnedItems.length > 0 && (
            <div className="mb-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-400">
                <Pin className="h-3 w-3" />
                <span>Đã ghim ({pinnedItems.length}/{MAX_PINNED_ITEMS})</span>
              </div>
              <div className="space-y-1">
                {pinnedItems.map((item) => (
                  <MenuLeafLink
                    key={`pinned-${item.path}`}
                    item={{ ...item, divider: false }}
                    isPinned
                    onTogglePin={togglePin}
                    onNavigate={() => setIsOpen(false)}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredGroups.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              Không tìm thấy menu phù hợp
            </div>
          )}

          {filteredGroups.map((group) => {
            const groupOpen = keyword.length > 0 ? true : openGroups[group.group] === true;

            return (
              <div key={group.group} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.group)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
                >
                  <span>{group.group}</span>
                  {groupOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                    groupOpen
                      ? 'grid-rows-[1fr] visible opacity-100'
                      : 'grid-rows-[0fr] invisible opacity-0'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="space-y-1 pb-2">
                      {group.items.map((entry) => {
                        if ('path' in entry) {
                          return (
                            <MenuLeafLink
                              key={entry.path}
                              item={entry}
                              isPinned={pinnedPaths.includes(entry.path)}
                              onTogglePin={togglePin}
                              onNavigate={() => setIsOpen(false)}
                            />
                          );
                        }

                        const parentOpen =
                          keyword.length > 0 ? true : openSubmenus[entry.name] === true;
                        const ParentIcon = entry.icon;

                        return (
                          <React.Fragment key={entry.name}>
                            <button
                              type="button"
                              onClick={() => toggleSubmenu(entry.name)}
                              className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-[13px] font-medium text-slate-400 transition-all hover:border-white/5 hover:bg-white/5 hover:text-white"
                            >
                              <ParentIcon className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-200" />
                              <span className="flex-1 text-left">{entry.name}</span>
                              {parentOpen ? (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                              )}
                            </button>

                            {parentOpen && (
                              <div className="ml-4 space-y-1 border-l border-white/5 pl-1">
                                {entry.children.map((child) => (
                                  <MenuLeafLink
                                    key={child.path}
                                    item={child}
                                    isNested
                                    isPinned={pinnedPaths.includes(child.path)}
                                    onTogglePin={togglePin}
                                    onNavigate={() => setIsOpen(false)}
                                  />
                                ))}
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 bg-slate-950 p-4">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-blue-300/20 bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white">
              <User className="h-5 w-5" />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="truncate text-sm font-bold capitalize text-white">
                {userProfile.name}
              </div>
              <div className="truncate text-[10px] font-semibold uppercase text-blue-400">
                {userProfile.roleLabel}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:border-rose-300/20 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
