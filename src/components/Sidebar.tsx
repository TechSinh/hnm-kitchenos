import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  ChevronDown, ChevronRight, LogOut, LayoutDashboard,
  // I. Bán hàng
  Store, Utensils, Monitor, ShoppingCart,
  // II. Danh mục
  FolderTree, Package, ChefHat, Coffee, Sparkles,
  // III. Bếp B1
  HeartPulse, Stethoscope, Trash2,
  // IV. Kho
  ArrowDownToLine, ArrowUpFromLine, ClipboardList, AlertTriangle,
  // V. Thu mua
  Truck, Building2, TrendingUp,
  // VI. Tài chính & Nhân sự
  PieChart, Wallet, Receipt, Calendar, Clock, Banknote, Users,
  // VII. QA & Hệ thống
  Settings, ShieldCheck, FolderOpen,
} from 'lucide-react';

export default function Sidebar() {
  const { role, signOut, user } = useAuth();
  const location = useLocation();

  // Mở sẵn mục I và IV (thao tác nhiều nhất)
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({
    1: true, 2: false, 3: false, 4: true, 5: false, 6: false, 7: false,
  });

  const toggleSection = (id: number) =>
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất?')) {
      signOut();
    }
  };

  const getSubLinkClass = (path: string) => {
    const isActive = location.pathname === path;
    return `flex items-center gap-2 pl-8 pr-3 py-2 rounded-md transition-colors text-sm ${
      isActive
        ? 'bg-green-900/40 text-green-400 font-medium border-l-2 border-green-500'
        : 'text-gray-400 hover:text-white hover:bg-slate-800'
    }`;
  };

  const SectionHeader = ({
    id, title, icon: Icon,
  }: { id: number; title: string; icon: typeof Store }) => (
    <button
      onClick={() => toggleSection(id)}
      className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-bold text-gray-400 uppercase tracking-wider hover:text-white transition-colors"
    >
      <div className="flex items-center gap-2">
        <Icon size={14} />
        <span>{title}</span>
      </div>
      {openSections[id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
    </button>
  );

  const SubLink = ({
    to, icon: Icon, children,
  }: { to: string; icon?: typeof Store; children: React.ReactNode }) => (
    <Link to={to} className={getSubLinkClass(to)}>
      {Icon && <Icon size={16} />} {children}
    </Link>
  );

  return (
    <div className="w-64 bg-[#0f172a] text-white min-h-screen flex flex-col border-r border-slate-800">
      {/* Logo */}
      <div className="p-4 text-lg font-bold border-b border-slate-800 flex items-center gap-2">
        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">🍳</div>
        HNM KITCHENOS
      </div>

      {/* Menu 7 Phase — khớp 100% với App.tsx */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-1">

        {/* ============ I. BÁN HÀNG & ĐIỂM BÁN ============ */}
        <div>
          <SectionHeader id={1} title="I. Bán hàng & Điểm bán" icon={Store} />
          {openSections[1] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/"            icon={LayoutDashboard}>Bảng điều khiển</SubLink>
              <SubLink to="/pos-mart"    icon={Store}>POS Siêu thị</SubLink>
              <SubLink to="/pos-canteen" icon={Utensils}>POS Căng tin</SubLink>
              <SubLink to="/pos-remote"  icon={Monitor}>POS Từ xa</SubLink>
              <SubLink to="/pos-sync-hub" icon={ShoppingCart}>POS Đồng bộ</SubLink>
            </div>
          )}
        </div>

        {/* ============ II. DANH MỤC & ĐỊNH MỨC ============ */}
        <div>
          <SectionHeader id={2} title="II. Danh mục & Định mức" icon={FolderTree} />
          {openSections[2] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/products"  icon={Package}>Sản phẩm</SubLink>
              <SubLink to="/dishes"    icon={ChefHat}>Món ăn</SubLink>
              <SubLink to="/drinks"    icon={Coffee}>Đồ uống</SubLink>
              <SubLink to="/menu-plan" icon={Sparkles}>Tối ưu thực đơn</SubLink>
            </div>
          )}
        </div>

        {/* ============ III. BẾP B1 & DINH DƯỠNG ============ */}
        <div>
          <SectionHeader id={3} title="III. Bếp B1 & Dinh dưỡng" icon={ChefHat} />
          {openSections[3] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/b1-routing"     icon={ChefHat}>Lệnh nấu</SubLink>
              <SubLink to="/patients"       icon={HeartPulse}>Bệnh nhân</SubLink>
              <SubLink to="/clinical-meals" icon={Stethoscope}>Suất ăn lâm sàng</SubLink>
              <SubLink to="/waste"          icon={Trash2}>Hao hụt</SubLink>
            </div>
          )}
        </div>

        {/* ============ IV. QUẢN TRỊ KHO ============ */}
        <div>
          <SectionHeader id={4} title="IV. Quản trị Kho" icon={Package} />
          {openSections[4] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/inventory" icon={Package}>Tồn kho</SubLink>
              <SubLink to="/import"    icon={ArrowDownToLine}>Nhập kho</SubLink>
              <SubLink to="/export"    icon={ArrowUpFromLine}>Xuất kho</SubLink>
              <SubLink to="/stocktake" icon={ClipboardList}>Kiểm kê</SubLink>
              <SubLink to="/expiry"    icon={AlertTriangle}>Cảnh báo hạn dùng</SubLink>
            </div>
          )}
        </div>

        {/* ============ V. THU MUA & NCC ============ */}
        <div>
          <SectionHeader id={5} title="V. Thu mua & NCC" icon={Truck} />
          {openSections[5] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/suppliers" icon={Building2}>Nhà cung cấp</SubLink>
              <SubLink to="/po"        icon={ShoppingCart}>Đơn mua hàng (PO)</SubLink>
              <SubLink to="/pricing"   icon={TrendingUp}>Lịch sử giá</SubLink>
            </div>
          )}
        </div>

        {/* ============ VI. TÀI CHÍNH & NHÂN SỰ ============ */}
        <div>
          <SectionHeader id={6} title="VI. Tài chính & Nhân sự" icon={PieChart} />
          {openSections[6] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/finance"    icon={Wallet}>Báo cáo P&L</SubLink>
              <SubLink to="/debt"       icon={Receipt}>Công nợ</SubLink>
              <SubLink to="/schedule"   icon={Calendar}>Lịch làm việc</SubLink>
              <SubLink to="/attendance" icon={Clock}>Chấm công</SubLink>
              <SubLink to="/payroll"    icon={Banknote}>Bảng lương</SubLink>
              <SubLink to="/staff"      icon={Users}>Nhân viên</SubLink>
            </div>
          )}
        </div>

        {/* ============ VII. QA & HỆ THỐNG ============ */}
        <div>
          <SectionHeader id={7} title="VII. QA & Hệ thống" icon={Settings} />
          {openSections[7] && (
            <div className="space-y-1 mt-1">
              <SubLink to="/qa-inspection" icon={ShieldCheck}>Kiểm tra & Vi phạm</SubLink>
              <SubLink to="/documents"     icon={FolderOpen}>Tài liệu & AI</SubLink>
              <SubLink to="/settings"      icon={Settings}>Cài đặt hệ thống</SubLink>
            </div>
          )}
        </div>

      </nav>

      {/* Footer: user + logout */}
      <div className="p-3 border-t border-slate-800 bg-[#0b1120]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center font-bold text-sm text-white">
              {user?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold truncate max-w-[90px]" title={user?.email}>
                {user?.email?.split('@')[0]}
              </p>
              <p className="text-[10px] font-bold text-green-400 uppercase tracking-wider">{role}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 text-red-400 hover:text-white hover:bg-red-500 rounded-lg transition-all"
            title="Đăng xuất"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}