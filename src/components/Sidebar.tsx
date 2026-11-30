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
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { canAccessMenuItem } from '../lib/access';
import { normalizeRole, ROLES } from '../lib/roles';

type LeafItem = {
  name: string;
  path: string;
  icon: LucideIcon;
  adminOnly?: boolean;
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

const MENU_GROUPS: MenuGroupDef[] = [
  {
    group: 'TỔNG QUAN',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard },
      { name: 'Dashboard Chủ tịch', path: '/dashboard-chairman', icon: Landmark, adminOnly: true },
      { name: 'Duyệt yêu cầu', path: '/approvals', icon: ClipboardList, adminOnly: true, divider: true },
    ],
  },
  {
    group: 'BÁN HÀNG & POS',
    items: [
      {
        name: 'Điểm bán hàng',
        icon: ShoppingCart,
        children: [
          { name: 'POS Siêu thị T1', path: '/pos-mart', icon: ShoppingCart },
          { name: 'POS Căng tin T2', path: '/pos-canteen', icon: ShoppingCart },
          { name: 'Quầy nước T2', path: '/pos-beverage-t2', icon: Coffee },
          { name: 'POS TeaBreak T2', path: '/pos-teabreak-t2', icon: Coffee },
          { name: 'POS Căng tin T4', path: '/pos-canteen-t4', icon: ShoppingCart },
          { name: 'POS Tổ Chay T4', path: '/pos-vegan-t4', icon: Leaf },
          { name: 'POS Phòng ăn YB', path: '/pos-doctor-yb', icon: Stethoscope },
        ],
      },
      { name: 'Ca làm việc & Đối soát', path: '/canteen-shift', icon: Clock },
    ],
  },
  {
    group: 'SẢN XUẤT & BẾP',
    items: [
      { name: 'Sản xuất & Nấu ăn', path: '/kitchen-production', icon: ChefHat },
      { name: 'Giám sát Hao hụt', path: '/waste', icon: AlertCircle },
      { name: 'Điều hành Bếp B1', path: '/b1-routing', icon: ChefHat, divider: true },
      { name: 'Quản lý Thực đơn', path: '/menu-manager', icon: BookOpen, adminOnly: true },
      { name: 'Định mức Nguyên liệu (BOM)', path: '/dishes-bom', icon: ClipboardList, adminOnly: true },
    ],
  },
  {
    group: 'DINH DƯỠNG & BỆNH NHÂN',
    items: [
      { name: 'Y lệnh Suất ăn', path: '/clinical-meals', icon: ClipboardList },
      { name: 'Hồ sơ Bệnh nhân', path: '/patients', icon: User },
      { name: 'Danh mục Chế độ ăn', path: '/diets', icon: Apple },
      { name: 'Điều chỉnh Suất ăn', path: '/meal-adjustment', icon: Calculator },
      { name: 'Giao nhận 6 khung giờ', path: '/ward-delivery', icon: Truck, divider: true },
    ],
  },
  {
    group: 'QUẢN LÝ KHO',
    items: [
      { name: 'Kế toán Kho & Đặt hàng', path: '/warehouse-accounting', icon: Layers, divider: true },
      { name: 'Tổng quan Kho', path: '/inventory', icon: Package },
      { name: 'Báo cáo Nhập - Xuất - Tồn', path: '/inventory-report', icon: FileSpreadsheet, divider: true },
      { name: 'Nhập kho (Bếp)', path: '/import', icon: Truck },
      { name: 'Phiếu nhận hàng', path: '/purchase-receipts', icon: Truck, adminOnly: true },
      { name: 'Phiếu Xuất Kho', path: '/export', icon: Truck },
      { name: 'Chuyển kho nội bộ', path: '/transfer', icon: ArrowRightLeft, divider: true },
      { name: 'Kiểm kê (Stocktake)', path: '/stocktake', icon: ClipboardList },
      { name: 'Thẻ kho (Lịch sử)', path: '/stock-ledger', icon: History },
      { name: 'Cảnh báo Hết hạn', path: '/expiry', icon: AlertCircle, divider: true },
      { name: 'Kho Siêu thị', path: '/warehouse', icon: PackagePlus, adminOnly: true },
    ],
  },
  {
    group: 'THU MUA & NHÀ CUNG CẤP',
    items: [
      { name: 'Tự động tạo PO', path: '/po-auto', icon: Calculator },
      { name: 'Đơn mua hàng (PO)', path: '/po', icon: FileText, divider: true },
      { name: 'Nhà cung cấp', path: '/suppliers', icon: Users },
      { name: 'Lịch sử Giá', path: '/pricing', icon: TrendingUp },
    ],
  },
  {
    group: 'NHÂN SỰ & CHẤM CÔNG',
    items: [
      { name: 'Quản lý Nhân sự', path: '/staff', icon: Users },
      { name: 'Tuyển dụng', path: '/recruitment', icon: Users, adminOnly: true },
      { name: 'Phân ca làm việc', path: '/hr/shift-planner', icon: Calendar, adminOnly: true },
      { name: 'Lịch trực & Chấm công', path: '/schedule', icon: Calendar },
      { name: 'Quản lý OT (Tăng ca)', path: '/hr/overtime', icon: Clock, adminOnly: true },
      { name: 'Cấp phát Suất ăn', path: '/meal-distribution', icon: Utensils },
    ],
  },
  {
    group: 'ĐÀO TẠO & ĐÁNH GIÁ',
    items: [
      { name: 'Đào tạo & Kỹ năng', path: '/training-skills', icon: BookOpen },
      { name: 'Ma trận Kỹ năng', path: '/hr/skill-matrix', icon: GraduationCap, adminOnly: true },
      { name: 'Đánh giá KPI/SLA', path: '/hr/kpi-evaluation', icon: Award, adminOnly: true },
    ],
  },
  {
    group: 'LƯƠNG THƯỞNG & QUẢN TRỊ (C&B)',
    items: [
      { name: 'Đối soát Công (Chốt sổ)', path: '/hr/attendance', icon: ClipboardList, adminOnly: true },
      { name: 'Tính lương cơ bản & OT', path: '/payroll', icon: Calculator, adminOnly: true },
      { name: 'Lương KPI (Đầu ra)', path: '/payroll-kpi', icon: Award, adminOnly: true },
      { name: 'Quỹ thưởng KPI (TL.04)', path: '/hr/kpi-bonus', icon: Wallet, adminOnly: true },
    ],
  },
  {
    group: 'KẾ TOÁN & TÀI CHÍNH',
    items: [
      { name: 'Báo cáo Tài chính', path: '/finance', icon: Banknote, adminOnly: true },
      { name: 'Đối soát Công nợ', path: '/debt', icon: Banknote, adminOnly: true },
      { name: 'Công nợ Nhà cung cấp', path: '/supplier-payables', icon: FileText, adminOnly: true },
      { name: 'Hóa đơn Bệnh viện (B2B)', path: '/hospital-invoices', icon: Landmark, adminOnly: true },
      { name: 'Hợp đồng (Kinh tế)', path: '/contracts', icon: FileText },
      { name: 'Báo cáo Chi phí Bếp', path: '/kitchen-cost-report', icon: ChefHat, adminOnly: true },
      { name: 'Kiểm soát Food Cost', path: '/food-cost', icon: PieChart, adminOnly: true },
      { name: 'Báo cáo Suất ăn (Pivot)', path: '/daily-meal-report', icon: FileSpreadsheet, adminOnly: true },
    ],
  },
  {
    group: 'AN TOÀN THỰC PHẨM (QA)',
    items: [
      { name: 'Kiểm thực 3 bước', path: '/qa-three-step', icon: ClipboardList },
      { name: 'Lưu mẫu HACCP', path: '/qa-haccp-samples', icon: Beaker },
      { name: 'Giám sát CCP', path: '/qa-ccp', icon: ShieldAlert },
      { name: 'Truy xuất Nguồn gốc', path: '/qa-traceability', icon: GitPullRequest },
      { name: 'Sự cố ATTP', path: '/qa-incidents', icon: AlertCircle },
      { name: 'Cơm & Thức ăn thừa T2/T4', path: '/qa-leftover-meals', icon: Scale },
      { name: 'Đánh giá Nhà cung cấp', path: '/supplier-rating', icon: Award },
      { name: 'Kiểm tra & Kỷ luật', path: '/qa-inspection', icon: ShieldAlert, divider: true },
      { name: 'Quản lý Tài liệu', path: '/documents', icon: FileText },
    ],
  },
  {
    group: 'HỆ THỐNG & DANH MỤC',
    items: [
      { name: 'Khoa Phòng (Ban hành)', path: '/departments', icon: Building2 },
      { name: 'Cài đặt Hệ thống', path: '/settings', icon: Settings, adminOnly: true },
      { name: 'Nhật ký hoạt động', path: '/audit-logs', icon: History, adminOnly: true },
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

function MenuLeafLink({
  item,
  isNested,
  onNavigate,
}: {
  item: LeafItem;
  isNested?: boolean;
  onNavigate: () => void;
}) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive = pathname === item.path;

  return (
    <>
      <NavLink
        to={item.path}
        end={item.path === '/'}
        onClick={onNavigate}
        className={`group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 font-medium transition-all ${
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
        {item.name}
      </NavLink>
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

  const keyword = normalize(search.trim());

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