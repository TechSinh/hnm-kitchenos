import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, ShoppingCart, Utensils, ChefHat, ClipboardList, 
  Package, Truck, Users, Banknote, FileText, ShieldAlert, 
  Settings, ChevronDown, ChevronRight, Calculator, Calendar, Clock,
  Briefcase, TrendingUp, FileSpreadsheet, LogOut, AlertCircle, 
  ShoppingBag, PackagePlus, User, Coffee, BookOpen, History,
  Building2, Apple, Landmark, GitPullRequest, Award, Beaker,
  PieChart, GraduationCap, ArrowRightLeft, Leaf, Stethoscope
} from 'lucide-react';
import { isMockDataEnabled, supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

const MENU_GROUPS = [
  {
    group: 'TỔNG QUAN',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard, adminOnly: false },
      { name: 'Dashboard Chủ tịch', path: '/dashboard-chairman', icon: Landmark, adminOnly: true },
    ]
  },
  {
    group: 'I. BÁN HÀNG & POS',
    items: [
      // --- CỤM 1: KHU VỰC TẦNG 1 ---
      { name: 'POS Siêu thị T1', path: '/pos-mart', icon: ShoppingCart, adminOnly: false, divider: true },
      
      // --- CỤM 2: KHU VỰC TẦNG 2 ---
      { name: 'POS Căng tin T2', path: '/pos-canteen', icon: ShoppingCart, adminOnly: false },
      { name: 'Quầy nước T2', path: '/pos-beverage-t2', icon: Coffee, adminOnly: false },
      { name: 'POS TeaBreak T2', path: '/pos-teabreak-t2', icon: Coffee, adminOnly: false, divider: true },
      
      // --- CỤM 3: KHU VỰC TẦNG 4 ---
      { name: 'POS Căng tin T4', path: '/pos-canteen-t4', icon: ShoppingCart, adminOnly: false },
      { name: 'POS Tổ Chay T4', path: '/pos-vegan-t4', icon: Leaf, adminOnly: false },
      { name: 'POS Phòng ăn YB', path: '/pos-doctor-yb', icon: Stethoscope, adminOnly: false, divider: true },
      
      // --- CỤM 4: VẬN HÀNH CHUNG ---
      { name: 'Ca làm việc & Đối soát', path: '/canteen-shift', icon: Clock, adminOnly: false },
      { name: 'Cấp phát Suất ăn', path: '/meal-distribution', icon: Utensils, adminOnly: false },
    ]
  },
  {
    group: 'II. SẢN XUẤT & BẾP',
    items: [
      // --- CỤM 1: VẬN HÀNH SẢN XUẤT ---
      { name: 'Sản xuất & Nấu ăn', path: '/kitchen-production', icon: ChefHat, adminOnly: false },
      { name: 'Giám sát Hao hụt', path: '/waste', icon: AlertCircle, adminOnly: false },
      { name: 'Điều hành Bếp B1', path: '/b1-routing', icon: ChefHat, adminOnly: false, divider: true },

      // --- CỤM 2: THIẾT LẬP DANH MỤC ---
      { name: 'Quản lý Thực đơn', path: '/menu-manager', icon: BookOpen, adminOnly: true },
      { name: 'Món ăn & Công thức', path: '/dishes', icon: Utensils, adminOnly: true },
      { name: 'Định mức Nguyên liệu (BOM)', path: '/dishes-bom', icon: Calculator, adminOnly: true, divider: true },

      // --- CỤM 3: NGHIỆP VỤ BỆNH VIỆN ---
      { name: 'Y lệnh Suất ăn', path: '/clinical-meals', icon: ClipboardList, adminOnly: false },
      { name: 'Hồ sơ Bệnh nhân', path: '/patients', icon: User, adminOnly: false },
      { name: 'Danh mục Chế độ ăn', path: '/diets', icon: Apple, adminOnly: false },
      { name: 'Điều chỉnh Suất ăn', path: '/meal-adjustment', icon: Calculator, adminOnly: false },
    ]
  },
  {
    group: 'III. QUẢN LÝ KHO',
    items: [
      // --- CỤM 1: TỔNG QUAN & BÁO CÁO ---
      { name: 'Tổng quan Kho', path: '/inventory', icon: Package, adminOnly: false },
      { name: 'Báo cáo Nhập - Xuất - Tồn', path: '/inventory-report', icon: FileSpreadsheet, adminOnly: false, divider: true },

      // --- CỤM 2: GIAO DỊCH KHO HÀNG NGÀY ---
      { name: 'Nhập kho (Bếp)', path: '/import', icon: Truck, adminOnly: false },
      { name: 'Phiếu Xuất Kho', path: '/export', icon: Truck, adminOnly: false },
      { name: 'Chuyển kho nội bộ', path: '/transfer', icon: ArrowRightLeft, adminOnly: false, divider: true },

      // --- CỤM 3: KIỂM SOÁT & TRUY XUẤT ---
      { name: 'Kiểm kê (Stocktake)', path: '/stocktake', icon: ClipboardList, adminOnly: false },
      { name: 'Thẻ kho (Lịch sử)', path: '/stock-ledger', icon: History, adminOnly: false },
      { name: 'Cảnh báo Hết hạn', path: '/expiry', icon: AlertCircle, adminOnly: false, divider: true },

      // --- CỤM 4: KHO CHUYÊN BIỆT ---
      { name: 'Kho Siêu thị', path: '/warehouse', icon: PackagePlus, adminOnly: true },
    ]
  },
  {
    group: 'IV. THU MUA & NHÀ CUNG CẤP',
    items: [
      // --- CỤM 1: NGHIỆP VỤ MUA HÀNG ---
      { name: 'Tự động tạo PO', path: '/po-auto', icon: Calculator, adminOnly: false },
      { name: 'Đơn mua hàng (PO)', path: '/po', icon: FileText, adminOnly: false, divider: true },

      // --- CỤM 2: QUẢN LÝ ĐỐI TÁC & GIÁ ---
      { name: 'Nhà cung cấp', path: '/suppliers', icon: Users, adminOnly: false },
      { name: 'Lịch sử Giá', path: '/pricing', icon: TrendingUp, adminOnly: false },
      { name: 'Hợp đồng', path: '/contracts', icon: FileText, adminOnly: false },
    ]
  },
  {
    group: 'V. TÀI CHÍNH & NHÂN SỰ',
    items: [
      // --- CỤM 1: TÀI CHÍNH & BÁO CÁO ---
      { name: 'Báo cáo Tài chính', path: '/finance', icon: Banknote, adminOnly: true },
      { name: 'Đối soát Công nợ', path: '/debt', icon: Banknote, adminOnly: true },
      { name: 'Hóa đơn Bệnh viện (B2B)', path: '/hospital-invoices', icon: Landmark, adminOnly: true },
      { name: 'Báo cáo Chi phí Bếp', path: '/kitchen-cost-report', icon: ChefHat, adminOnly: true },
      { name: 'Kiểm soát Food Cost', path: '/food-cost', icon: Calculator, adminOnly: true },
      { name: 'Báo cáo Suất ăn (Pivot)', path: '/daily-meal-report', icon: PieChart, adminOnly: true, divider: true },

      // --- CỤM 2: TIỀN LƯƠNG & KPI ---
      { name: 'Tính lương', path: '/payroll', icon: Calculator, adminOnly: true },
      { name: 'Lương KPI (Đầu ra)', path: '/payroll-kpi', icon: Award, adminOnly: true, divider: true },

      // --- CỤM 3: TỔ CHỨC & NHÂN SỰ ---
      { name: 'Quản lý Nhân sự', path: '/staff', icon: Users, adminOnly: false },
      { name: 'Lịch trực & Chấm công', path: '/schedule', icon: Calendar, adminOnly: false },
      { name: 'Đào tạo & Kỹ năng', path: '/training-skills', icon: GraduationCap, adminOnly: false },
      { name: 'Khoa Phòng', path: '/departments', icon: Building2, adminOnly: false },
    ]
  },
  {
    group: 'VI. AN TOÀN & HỆ THỐNG',
    items: [
      // --- CỤM 1: QUẢN LÝ AN TOÀN THỰC PHẨM (QA) ---
      { name: 'Kiểm thực 3 bước', path: '/qa-three-step', icon: ClipboardList, adminOnly: false },
      { name: 'Lưu mẫu HACCP', path: '/qa-haccp-samples', icon: Beaker, adminOnly: false },
      { name: 'Giám sát CCP', path: '/qa-ccp', icon: ShieldAlert, adminOnly: false },
      { name: 'Truy xuất Nguồn gốc', path: '/qa-traceability', icon: GitPullRequest, adminOnly: false },
      { name: 'Kiểm tra & Kỷ luật', path: '/qa-inspection', icon: ShieldAlert, adminOnly: false, divider: true },

      // --- CỤM 2: TÀI LIỆU & HỆ THỐNG ---
      { name: 'Quản lý Tài liệu', path: '/documents', icon: FileText, adminOnly: false },
      { name: 'Cài đặt Hệ thống', path: '/settings', icon: Settings, adminOnly: true },
      { name: 'Nhật ký hoạt động', path: '/audit-logs', icon: History, adminOnly: true },
    ]
  }
];

type SidebarProps = { isOpen?: boolean; setIsOpen?: (open: boolean) => void };

export default function Sidebar({ isOpen = false, setIsOpen = () => {} }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, user, signOut } = useAuth();
  
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';
  const isChairmanViewer = ['ADMIN', 'MANAGER', 'KETOAN', 'FINANCE'].includes(role?.toUpperCase());
  
  const [userProfile, setUserProfile] = useState({ name: 'Đang tải...', roleLabel: '' });
  const displayProfile = isMockDataEnabled
    ? {
        name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'demo',
        roleLabel: role === 'ADMIN' ? 'Quản trị viên (Mock)' : 'Bếp chính SABL (Mock)'
      }
    : userProfile;

  const [openGroups, setOpenGroups] = useState<{ [key: number]: boolean }>({
    0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: true
  });

  useEffect(() => {
    if (isMockDataEnabled) return undefined;

    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        let roleLabel = 'Nhân viên';
        if (role === 'ADMIN') roleLabel = 'Quản trị viên';
        else if (role === 'CASHIER') roleLabel = 'Thu ngân';
        else if (role === 'FINANCE') roleLabel = 'Kế toán';
        else if (role === 'VIEWER') roleLabel = 'Người xem';

        const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'admin';
        setUserProfile({ name: displayName, roleLabel });
      }
    };
    fetchUser();
  }, [role, user]);

  useEffect(() => {
    MENU_GROUPS.forEach((group, index) => {
      const hasActiveChild = group.items.some(item => item.path === location.pathname);
      if (hasActiveChild) {
        setOpenGroups(prev => ({ ...prev, [index]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (index: number) => {
    setOpenGroups(prev => ({ ...prev, [index]: !prev[index] }));
  };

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
    {isOpen && <button type="button" aria-label="Đóng menu điều hướng" onClick={() => setIsOpen(false)} className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[min(19rem,88vw)] shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-300 shadow-2xl transition-transform duration-200 md:static md:z-auto md:w-72 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[4.5rem] shrink-0 items-center border-b border-white/10 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 shadow-lg shadow-blue-950/50">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">HNM KITCHENOS</h1>
            <p className="text-[10px] font-medium text-slate-400">Vận hành bếp & dịch vụ</p>
          </div>
        </div>
      </div>

      <nav aria-label="Điều hướng chính" className="custom-scrollbar flex-1 space-y-1 overflow-y-auto p-3">
        {MENU_GROUPS.map((group, groupIndex) => {
          const visibleItems = group.items.filter(item =>
            !item.adminOnly
            || isAdmin
            || (isChairmanViewer && item.path === '/dashboard-chairman')
            || (isChairmanViewer && item.path === '/daily-meal-report')
            || (role === 'FINANCE' && ['/finance', '/debt', '/payroll', '/hospital-invoices', '/payroll-kpi', '/daily-meal-report', '/kitchen-cost-report'].includes(item.path))
            || (item.path === '/dishes' && ['CHEF', 'QA'].includes(role?.toUpperCase()))
            || (item.path === '/dishes-bom' && ['CHEF', 'QA'].includes(role?.toUpperCase()))
          );
          if (visibleItems.length === 0) return null;

          const isOpen = openGroups[groupIndex];

          return (
            <div key={groupIndex} className="mb-1">
              <button 
                onClick={() => toggleGroup(groupIndex)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <span>{group.group}</span>
                {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              
              <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-[70vh] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2">
                  {visibleItems.map((item, itemIndex) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    
                    return (
                      <React.Fragment key={itemIndex}>
                        <NavLink
                          to={item.path}
                          onClick={() => setIsOpen(false)}
                          className={`group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-[13px] font-medium transition-all ${
                            isActive 
                              ? 'border-blue-400/20 bg-blue-500/15 text-blue-200 shadow-inner shadow-blue-950/20' 
                              : 'text-slate-400 hover:border-white/5 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-200'}`} />
                          {item.name}
                        </NavLink>
                        {/* 🟢 ĐƯỜNG KẺ PHÂN CÁCH */}
                        {item.divider && (
                          <div className="h-px bg-slate-800 my-2 mx-3" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-white/10 bg-slate-950 p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-blue-300/20 bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white">
            <User className="w-5 h-5" />
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="text-sm font-bold text-white truncate capitalize">{displayProfile.name}</div>
            <div className="text-[10px] text-blue-400 font-semibold truncate uppercase">{displayProfile.roleLabel}</div>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:border-rose-300/20 hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="w-4 h-4" /> Đăng xuất
        </button>
      </div>

    </aside>
    </>
  );
}