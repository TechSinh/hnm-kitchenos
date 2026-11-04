import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, ShoppingCart, Utensils, ChefHat, ClipboardList, 
  Package, Truck, Users, Banknote, FileText, ShieldAlert, 
  Settings, ChevronDown, ChevronRight, Calculator, Calendar, Clock,
  Briefcase, TrendingUp, FileSpreadsheet, LogOut, AlertCircle, 
  ShoppingBag, PackagePlus, User
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

// CẤU TRÚC MENU
const MENU_GROUPS = [
  {
    group: 'TỔNG QUAN',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard, adminOnly: false },
    ]
  },
  {
    group: 'I. BÁN HÀNG & CẤP PHÁT',
    items: [
      { name: 'POS Căng tin', path: '/pos-mart', icon: ShoppingCart, adminOnly: false },
      { name: 'Hàng hóa Siêu thị', path: '/products', icon: ShoppingBag, adminOnly: true },
      { name: 'Cấp phát Suất ăn', path: '/meal-distribution', icon: Utensils, adminOnly: false },
      { name: 'POS Remote / Bếp', path: '/pos-remote', icon: ChefHat, adminOnly: false },
    ]
  },
  {
    group: 'II. DANH MỤC BẾP & ĐỊNH MỨC',
    items: [
      { name: 'Món ăn & Công thức', path: '/dishes', icon: Utensils, adminOnly: true },
      { name: 'Định mức Hao hụt', path: '/yield-rate', icon: FileSpreadsheet, adminOnly: true },
    ]
  },
  {
    group: 'III. QUẢN TRỊ BẾP & LỆNH NẤU',
    items: [
      { name: 'Lệnh nấu (B1 Routing)', path: '/b1-routing', icon: ChefHat, adminOnly: false },
      { name: 'Bệnh nhân (Dinh dưỡng)', path: '/patients', icon: ClipboardList, adminOnly: false },
      { name: 'Suất ăn Bệnh lý', path: '/clinical-meals', icon: Utensils, adminOnly: false },
      { name: 'Hao hụt / Waste', path: '/waste', icon: ShieldAlert, adminOnly: false },
    ]
  },
  {
    group: 'IV. QUẢN TRỊ KHO TOÀN DIỆN',
    items: [
      { name: 'Nhập/Xuất Kho Siêu thị', path: '/warehouse', icon: PackagePlus, adminOnly: true },
      { name: 'Tổng quan Kho (Bếp)', path: '/inventory', icon: Package, adminOnly: false },
      { name: 'Nhập kho (Bếp)', path: '/import', icon: Truck, adminOnly: false },
      { name: 'Xuất kho (Bếp)', path: '/export', icon: Truck, adminOnly: false },
      { name: 'Kiểm kê (Stocktake)', path: '/stocktake', icon: ClipboardList, adminOnly: false },
      { name: 'Cảnh báo Hết hạn', path: '/expiry', icon: AlertCircle, adminOnly: false },
    ]
  },
  {
    group: 'V. THU MUA & NHÀ CUNG CẤP',
    items: [
      { name: 'Nhà cung cấp', path: '/suppliers', icon: Users, adminOnly: false },
      { name: 'Đơn mua hàng (PO)', path: '/po', icon: FileText, adminOnly: false },
      { name: 'Lịch sử Giá', path: '/pricing', icon: TrendingUp, adminOnly: false },
      { name: 'Hợp đồng', path: '/contracts', icon: FileText, adminOnly: false },
    ]
  },
  {
    group: 'VI. TÀI CHÍNH & NHÂN SỰ',
    items: [
      { name: 'Báo cáo Tài chính', path: '/finance', icon: Banknote, adminOnly: true },
      { name: 'Đối soát Công nợ', path: '/debt', icon: Banknote, adminOnly: true },
      { name: 'Đề xuất & Phê duyệt', path: '/approvals', icon: FileText, adminOnly: true },
      { name: 'Lịch trực', path: '/schedule', icon: Calendar, adminOnly: false },
      { name: 'Chấm công', path: '/attendance', icon: Clock, adminOnly: false },
      { name: 'Tính lương', path: '/payroll', icon: Calculator, adminOnly: true },
      { name: 'Quản lý Nhân sự', path: '/staff', icon: Users, adminOnly: true },
      { name: 'Tuyển dụng', path: '/recruitment', icon: Briefcase, adminOnly: true },
    ]
  },
  {
    group: 'VII. QA & TÀI LIỆU',
    items: [
      { name: 'Kiểm tra & Kỷ luật', path: '/qa-inspection', icon: ShieldAlert, adminOnly: false },
      { name: 'Kiểm thực 3 bước', path: '/qa-three-step', icon: ClipboardList, adminOnly: false },
      { name: 'Giám sát CCP', path: '/qa-ccp', icon: ShieldAlert, adminOnly: false },
      { name: 'Khảo sát Hài lòng', path: '/qa-survey', icon: FileText, adminOnly: false },
      { name: 'Công văn (Văn thư)', path: '/correspondences', icon: FileText, adminOnly: false },
      { name: 'Quản lý Tài liệu', path: '/documents', icon: FileText, adminOnly: false },
    ]
  },
  {
    group: 'VIII. HỆ THỐNG & TỔ CHỨC',
    items: [
      { name: 'Cài đặt Hệ thống', path: '/settings', icon: Settings, adminOnly: true },
    ]
  }
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  
  // State User & Admin
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState({ name: 'Đang tải...', roleLabel: '' });

  // Mặc định mở tất cả các nhóm menu
  const [openGroups, setOpenGroups] = useState<{ [key: number]: boolean }>({
    0: true, 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true
  });

  // ==========================================
  // 1. KIỂM TRA QUYỀN ADMIN & LẤY THÔNG TIN USER
  // ==========================================
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Lấy Role
        const { data: roleData } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
        const role = roleData?.role;
        setIsAdmin(role === 'ADMIN');
        
        // Map Role ra tiếng Việt
        let roleLabel = 'Nhân viên';
        if (role === 'ADMIN') roleLabel = 'Quản trị viên';
        else if (role === 'CASHIER') roleLabel = 'Thu ngân';
        else if (role === 'VIEWER') roleLabel = 'Người xem';

        // Lấy Tên hiển thị từ email (hoặc bảng profiles nếu có)
        const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'admin';

        setUserProfile({ name: displayName, roleLabel });
      }
    };
    fetchUser();
  }, []);

  // ==========================================
  // 2. TỰ ĐỘNG MỞ NHÓM MENU CHỨA TRANG HIỆN TẠI
  // ==========================================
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
    await supabase.auth.signOut();
    navigate('/login');
    toast.success('Đã đăng xuất!');
  };

  return (
    <div className="w-64 bg-[#0f172a] text-slate-300 h-screen flex flex-col border-r border-slate-800 shadow-2xl">
      
      {/* LOGO KHU VỰC */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <ChefHat className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">HNM KITCHENOS</h1>
            <p className="text-[10px] text-slate-400 font-medium">Hệ thống ERP Bếp ăn</p>
          </div>
        </div>
      </div>

      {/* DANH SÁCH MENU */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
        {MENU_GROUPS.map((group, groupIndex) => {
          const visibleItems = group.items.filter(item => !item.adminOnly || isAdmin);
          if (visibleItems.length === 0) return null;

          const isOpen = openGroups[groupIndex];

          return (
            <div key={groupIndex} className="mb-1">
              <button 
                onClick={() => toggleGroup(groupIndex)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-slate-400 hover:text-white uppercase tracking-wider transition-colors"
              >
                <span>{group.group}</span>
                {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
              
              <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pb-2">
                  {visibleItems.map((item, itemIndex) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    
                    return (
                      <NavLink
                        key={itemIndex}
                        to={item.path}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          isActive 
                            ? 'bg-blue-600/10 text-blue-400 border-l-2 border-blue-500' 
                            : 'hover:bg-slate-800/50 hover:text-white border-l-2 border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                        {item.name}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 🟢 FOOTER: THÔNG TIN USER & ĐĂNG XUẤT */}
      <div className="p-4 border-t border-slate-800 shrink-0 bg-[#0b1120]">
        <div className="flex items-center gap-3 mb-4">
          {/* Avatar */}
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg border-2 border-slate-600 shrink-0">
            <User className="w-5 h-5" />
          </div>
          {/* Tên & Role */}
          <div className="flex-1 overflow-hidden">
            <div className="text-sm font-bold text-white truncate capitalize">{userProfile.name}</div>
            <div className="text-[10px] text-blue-400 font-semibold truncate uppercase">{userProfile.roleLabel}</div>
          </div>
        </div>
        
        {/* Nút Đăng xuất */}
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm font-semibold hover:bg-red-600 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" /> Đăng xuất
        </button>
      </div>

    </div>
  );
}