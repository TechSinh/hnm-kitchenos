import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, RefreshCw, ShoppingCart, Utensils, 
  Syringe, ChefHat, Store, ShieldAlert, FolderOpen,
  Package, Coffee, CalendarDays, Activity, 
  Box, ArrowDownToLine, ArrowRightLeft, ClipboardCheck, AlertTriangle, Tag, FileText,
  Users, PieChart, CreditCard, Wallet, UserCog, Clock, Settings,
  ChevronDown, ChevronRight, ChevronLeft, LogOut, User
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const menuGroups = [
  {
    groupTitle: 'I. BÁN HÀNG & ĐIỂM BÁN',
    items: [
      // Đã thêm 'viewer' vào Bảng điều khiển
      { id: 'dashboard', title: 'Bảng điều khiển', icon: <LayoutDashboard size={18} />, path: '/', roles: ['admin', 'manager', 'viewer'] },
      { id: 'pos-sync', title: 'Trung tâm Đồng bộ POS', icon: <RefreshCw size={18} />, path: '/pos-sync-hub', roles: ['admin', 'manager'] },
      { id: 'pos-mart', title: 'POS Siêu thị (T1 & T4)', icon: <ShoppingCart size={18} />, path: '/pos-mart', roles: ['admin', 'cashier'] },
      { id: 'pos-canteen', title: 'POS Ẩm thực Tầng 2', icon: <Utensils size={18} />, path: '/pos-canteen', roles: ['admin', 'cashier'] },
    ]
  },
  {
    groupTitle: 'II. DANH MỤC & ĐỊNH MỨC',
    items: [
      { id: 'products', title: 'Hàng hóa Siêu thị', icon: <Package size={18} />, path: '/products', roles: ['admin', 'warehouse', 'manager'] },
      { id: 'dishes', title: 'Món ăn & BOM', icon: <ChefHat size={18} />, path: '/dishes', roles: ['admin', 'chef', 'manager'] },
      { id: 'drinks', title: 'Đồ uống & Pha chế', icon: <Coffee size={18} />, path: '/drinks', roles: ['admin', 'chef', 'cashier'] },
      { id: 'menu-plan', title: 'Kế hoạch Thực đơn', icon: <CalendarDays size={18} />, path: '/menu-plan', roles: ['admin', 'chef'] },
    ]
  },
  {
    groupTitle: 'III. BẾP B1 & DINH DƯỠNG',
    items: [
      { id: 'b1-routing', title: 'Chỉ huy Sản xuất B1', icon: <ChefHat size={18} />, path: '/b1-routing', roles: ['admin', 'chef', 'manager'] },
      { id: 'patients', title: 'Quản lý Bệnh nhân', icon: <Users size={18} />, path: '/patients', roles: ['admin', 'manager', 'chef'] },
      { id: 'clinical-meals', title: 'Suất ăn Bệnh lý', icon: <Syringe size={18} />, path: '/clinical-meals', roles: ['admin', 'chef', 'manager'] },
      { id: 'waste', title: 'Giám sát Hao hụt', icon: <Activity size={18} />, path: '/waste', roles: ['admin', 'chef', 'manager'] },
    ]
  },
  {
    groupTitle: 'IV. QUẢN TRỊ KHO TOÀN DIỆN',
    items: [
      // Đã thêm 'viewer' để khách có thể xem tồn kho
      { id: 'inventory', title: 'Tổng quan Tồn kho', icon: <Box size={18} />, path: '/inventory', roles: ['admin', 'warehouse', 'viewer'] },
      { id: 'import', title: 'Nhập Kho & NCC', icon: <ArrowDownToLine size={18} />, path: '/import', roles: ['admin', 'warehouse'] },
      { id: 'export', title: 'Xuất Kho & Điều chuyển', icon: <ArrowRightLeft size={18} />, path: '/export', roles: ['admin', 'warehouse'] },
      { id: 'stocktake', title: 'Kiểm Kê Kho', icon: <ClipboardCheck size={18} />, path: '/stocktake', roles: ['admin', 'warehouse'] },
      { id: 'expiry', title: 'Cảnh báo Hạn dùng', icon: <AlertTriangle size={18} />, path: '/expiry', roles: ['admin', 'warehouse'] },
      { id: 'pricing', title: 'Bảng Báo giá', icon: <Tag size={18} />, path: '/pricing', roles: ['admin', 'accountant'] },
      { id: 'po', title: 'Đơn mua hàng (PO)', icon: <FileText size={18} />, path: '/po', roles: ['admin', 'accountant'] },
    ]
  },
  {
    groupTitle: 'V. TÀI CHÍNH & NHÂN SỰ',
    items: [
      // Đã thêm 'viewer' vào Tài chính để xem báo cáo P&L
      { id: 'finance', title: 'Tài chính & P&L', icon: <PieChart size={18} />, path: '/finance', roles: ['admin', 'manager', 'accountant', 'viewer'] },
      { id: 'debt', title: 'Đối soát Công nợ', icon: <CreditCard size={18} />, path: '/debt', roles: ['admin', 'manager', 'accountant'] },
      { id: 'schedule', title: 'Xếp lịch trực', icon: <CalendarDays size={18} />, path: '/schedule', roles: ['admin', 'manager'] },
      { id: 'attendance', title: 'Máy Chấm Công', icon: <Clock size={18} />, path: '/attendance', roles: ['admin', 'manager'] },
      { id: 'payroll', title: 'Bảng công & Lương', icon: <Wallet size={18} />, path: '/payroll', roles: ['admin', 'accountant'] },
      { id: 'staff', title: 'Quản lý Nhân sự', icon: <UserCog size={18} />, path: '/staff', roles: ['admin', 'manager'] },
    ]
  },
  {
    groupTitle: 'VI. KIỂM TRA & TÀI LIỆU',
    items: [
      { id: 'qa-inspection', title: 'Nhật ký Xử phạt', icon: <ShieldAlert size={18} />, path: '/qa-inspection', roles: ['admin', 'manager'] },
      // Đã thêm 'viewer' vào Kho tài liệu
      { id: 'documents', title: 'Kho Tài liệu', icon: <FolderOpen size={18} />, path: '/documents', roles: ['admin', 'manager', 'chef', 'viewer'] },
      { id: 'settings', title: 'Cài đặt Hệ thống', icon: <Settings size={18} />, path: '/settings', roles: ['admin'] },
    ]
  }
];

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({});
  const location = useLocation();
  const { userRole, logout } = useAuth();
  
  // Lấy quyền hiện tại, nếu chưa load xong thì mặc định là viewer (để ẩn hết menu)
  const currentRole = userRole || 'viewer'; 

  useEffect(() => {
    menuGroups.forEach(group => {
      if (group.items.some(item => item.path === location.pathname)) {
        setOpenGroups(prev => ({ ...prev, [group.groupTitle]: true }));
      }
    });
  }, [location.pathname]);

  const toggleGroup = (groupTitle) => {
    if (isCollapsed) { setIsCollapsed(false); setOpenGroups(prev => ({ ...prev, [groupTitle]: true })); return; }
    setOpenGroups(prev => ({ ...prev, [groupTitle]: !prev[groupTitle] }));
  };

  return (
    <aside className={`bg-slate-900 text-slate-300 flex flex-col transition-all duration-300 min-h-screen border-r border-slate-800 relative z-40 shadow-xl ${isCollapsed ? 'w-20' : 'w-72'}`}>
      <div className={`h-16 flex items-center border-b border-slate-800 shrink-0 sticky top-0 bg-slate-900 z-10 ${isCollapsed ? 'justify-center' : 'justify-between px-4'}`}>
        {!isCollapsed && (<div className="flex items-center gap-2"><div className="bg-emerald-500 p-1.5 rounded-lg text-white"><ChefHat size={20} /></div><span className="font-bold text-white text-lg tracking-wide">HNM KITCHENOS</span></div>)}
        <button onClick={() => setIsCollapsed(!isCollapsed)} className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">{isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}</button>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar py-4">
        {menuGroups.map((group, gIdx) => {
          const isOpen = openGroups[group.groupTitle];
          // Lọc menu dựa trên quyền của tài khoản đang đăng nhập
          const visibleItems = group.items.filter(item => item.roles.includes(currentRole));
          
          if (visibleItems.length === 0) return null;
          return (
            <div key={gIdx} className="mb-2">
              {!isCollapsed ? (<button onClick={() => toggleGroup(group.groupTitle)} className="w-full flex items-center justify-between px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-slate-300 transition-colors"><span className="text-left">{group.groupTitle}</span><ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} /></button>) : (<div className="w-full h-px bg-slate-800 my-4"></div>)}
              <div className={`overflow-hidden transition-all duration-300 ${(!isOpen && !isCollapsed) ? 'max-h-0' : 'max-h-[1000px]'}`}>
                {visibleItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <div key={item.id} className="relative group">
                      <Link to={item.path || '#'} className={`flex items-center gap-3 py-2.5 transition-all duration-150 ${isCollapsed ? 'justify-center px-0 mx-2 rounded-lg' : 'px-6 border-l-4'} ${isActive ? (isCollapsed ? 'bg-emerald-600 text-white' : 'bg-emerald-500/10 border-emerald-500 text-emerald-400') : (isCollapsed ? 'hover:bg-slate-800 hover:text-white text-slate-400' : 'border-transparent hover:bg-slate-800/50 hover:text-white text-slate-400')}`}>
                        <div className={`${isActive && !isCollapsed ? 'text-emerald-400' : ''}`}>{item.icon}</div>
                        {!isCollapsed && (<div className="flex-1 flex items-center justify-between"><span className="text-sm font-medium">{item.title}</span></div>)}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800 shrink-0">
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
          {!isCollapsed && (<div className="flex items-center gap-2 overflow-hidden"><div className="bg-slate-700 p-1.5 rounded-full text-slate-300 shrink-0"><User size={16} /></div><div className="truncate"><p className="text-xs font-bold text-white truncate uppercase">{currentRole}</p><p className="text-[10px] text-slate-400">Đang trực</p></div></div>)}
          <button onClick={logout} title="Đăng xuất" className={`p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors ${isCollapsed ? 'mx-auto' : ''}`}><LogOut size={18} /></button>
        </div>
      </div>
    </aside>
  );
}