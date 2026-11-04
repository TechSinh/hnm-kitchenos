import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown, ChevronRight,
  LayoutDashboard, Store, Utensils, Users,
  FolderTree, ChefHat, Package, Truck,
  PieChart, Settings, LogOut, ShieldCheck,
  Boxes, FileText, DollarSign, Calendar,
  ClipboardCheck, HeartPulse, Trash2, TrendingDown,
  UserCog, Wallet, Cog, PackageOpen, ClipboardList,
  Thermometer, Calculator
} from 'lucide-react';

type SectionId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export default function Sidebar() {
  const { role, signOut, user } = useAuth();
  const location = useLocation();

  const [openSections, setOpenSections] = useState<Record<SectionId, boolean>>({
    1: true, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false,
  });

  const toggleSection = (id: SectionId) =>
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất?')) signOut();
  };

  const getSubLinkClass = (path: string) => {
    const isActive = location.pathname === path;
    return `flex items-center gap-2 pl-8 pr-3 py-2 rounded-md transition-colors text-sm ${
      isActive
        ? 'bg-green-900/40 text-green-400 font-medium border-l-2 border-green-500'
        : 'text-gray-400 hover:text-white hover:bg-slate-800'
    }`;
  };

  const canSee = (allowed: string[]) => allowed.includes(role as string);

  const SectionHeader = ({
    id, title, icon: Icon,
  }: { id: SectionId; title: string; icon: any }) => (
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

  return (
    <div className="w-64 bg-[#0f172a] text-white min-h-screen flex flex-col border-r border-slate-800">
      <div className="p-4 text-lg font-bold border-b border-slate-800 flex items-center gap-2">
        <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">🍳</div>
        HNM KITCHENOS
      </div>

      <nav className="flex-1 overflow-y-auto py-2 space-y-1">
        {/* ============ I. BÁN HÀNG & ĐIỂM BÁN ============ */}
        <div>
          <SectionHeader id={1} title="I. Bán hàng & Cấp phát" icon={Store} />
          {openSections[1] && (
            <div className="space-y-1 mt-1">
              <Link to="/" className={getSubLinkClass('/')}>
                <LayoutDashboard size={16} /> Bảng điều khiển
              </Link>
              <Link to="/meal-distribution" className={getSubLinkClass('/meal-distribution')}>
                <Utensils size={16} /> Cấp phát Suất ăn
              </Link>
              <Link to="/pos-canteen" className={getSubLinkClass('/pos-canteen')}>
                <Utensils size={16} /> POS Căng tin (Bán lẻ)
              </Link>
              <Link to="/pos-remote" className={getSubLinkClass('/pos-remote')}>
                <Users size={16} /> POS Remote / Kitchen Hub
              </Link>
            </div>
          )}
        </div>

        {/* ============ II. DANH MỤC & ĐỊNH MỨC ============ */}
        <div>
          <SectionHeader id={2} title="II. Danh mục & Định mức" icon={FolderTree} />
          {openSections[2] && (
            <div className="space-y-1 mt-1">
              <Link to="/products" className={getSubLinkClass('/products')}>
                <Boxes size={16} /> Sản phẩm
              </Link>
              <Link to="/dishes" className={getSubLinkClass('/dishes')}>
                <ChefHat size={16} /> Món ăn (BOM)
              </Link>
              <Link to="/drinks" className={getSubLinkClass('/drinks')}>
                <Utensils size={16} /> Đồ uống (Recipe)
              </Link>
              <Link to="/menu-plan" className={getSubLinkClass('/menu-plan')}>
                <FileText size={16} /> Menu tối ưu
              </Link>
            </div>
          )}
        </div>

        {/* ============ III. QUẢN TRỊ BẾP & LỆNH NẤU ============ */}
        <div>
          <SectionHeader id={3} title="III. Quản trị Bếp & Lệnh nấu" icon={ChefHat} />
          {openSections[3] && (
            <div className="space-y-1 mt-1">
              <Link to="/b1-routing" className={getSubLinkClass('/b1-routing')}>
                <ChefHat size={16} /> Lệnh nấu (B1)
              </Link>
              <Link to="/patients" className={getSubLinkClass('/patients')}>
                <HeartPulse size={16} /> Bệnh nhân
              </Link>
              <Link to="/clinical-meals" className={getSubLinkClass('/clinical-meals')}>
                <ClipboardCheck size={16} /> Suất ăn lâm sàng
              </Link>
              <Link to="/waste" className={getSubLinkClass('/waste')}>
                <Trash2 size={16} /> Hao hụt
              </Link>
            </div>
          )}
        </div>

        {/* ============ IV. QUẢN TRỊ KHO ============ */}
        <div>
          <SectionHeader id={4} title="IV. Quản trị Kho toàn diện" icon={Package} />
          {openSections[4] && (
            <div className="space-y-1 mt-1">
              <Link to="/inventory" className={getSubLinkClass('/inventory')}>
                <Package size={16} /> Tồn kho
              </Link>
              <Link to="/import" className={getSubLinkClass('/import')}>
                <TrendingDown size={16} /> Nhập kho
              </Link>
              <Link to="/export" className={getSubLinkClass('/export')}>
                <TrendingDown size={16} /> Xuất kho
              </Link>
              <Link to="/stocktake" className={getSubLinkClass('/stocktake')}>
                <ClipboardCheck size={16} /> Kiểm kê
              </Link>
              <Link to="/expiry" className={getSubLinkClass('/expiry')}>
                <ShieldCheck size={16} /> Cảnh báo hạn
              </Link>
              <Link to="/kitchen-wip" className={getSubLinkClass('/kitchen-wip')}>
                <PackageOpen size={16} /> Kho Bếp (WIP)
              </Link>
              <Link to="/yield-rate" className={getSubLinkClass('/yield-rate')}>
                <Calculator size={16} /> Hao hụt sơ chế (Yield)
              </Link>
            </div>
          )}
        </div>

        {/* ============ V. THU MUA & NCC ============ */}
        <div>
          <SectionHeader id={5} title="V. Thu mua & Nhà cung cấp" icon={Truck} />
          {openSections[5] && (
            <div className="space-y-1 mt-1">
              <Link to="/suppliers" className={getSubLinkClass('/suppliers')}>
                <Truck size={16} /> Nhà cung cấp
              </Link>
              <Link to="/po" className={getSubLinkClass('/po')}>
                <FileText size={16} /> Đơn mua hàng (PO)
              </Link>
              <Link to="/pricing" className={getSubLinkClass('/pricing')}>
                <DollarSign size={16} /> Lịch sử giá
              </Link>
            </div>
          )}
        </div>

        {/* ============ VI. TÀI CHÍNH & NHÂN SỰ ============ */}
        <div>
          <SectionHeader id={6} title="VI. Tài chính & Nhân sự" icon={PieChart} />
          {openSections[6] && (
            <div className="space-y-1 mt-1">
              <Link to="/finance" className={getSubLinkClass('/finance')}>
                <PieChart size={16} /> Báo cáo tài chính
              </Link>
              <Link to="/debt" className={getSubLinkClass('/debt')}>
                <Wallet size={16} /> Công nợ
              </Link>
              <Link to="/schedule" className={getSubLinkClass('/schedule')}>
                <Calendar size={16} /> Lịch làm việc
              </Link>
              <Link to="/attendance" className={getSubLinkClass('/attendance')}>
                <ClipboardCheck size={16} /> Chấm công
              </Link>
              <Link to="/payroll" className={getSubLinkClass('/payroll')}>
                <DollarSign size={16} /> Lương
              </Link>
              <Link to="/staff" className={getSubLinkClass('/staff')}>
                <UserCog size={16} /> Nhân viên
              </Link>
            </div>
          )}
        </div>

        {/* ============ VII. HỆ THỐNG & TỔ CHỨC ============ */}
        <div>
          <SectionHeader id={7} title="VII. Hệ thống & Tổ chức" icon={Settings} />
          {openSections[7] && (
            <div className="space-y-1 mt-1">
              <Link to="/qa-inspection" className={getSubLinkClass('/qa-inspection')}>
                <ShieldCheck size={16} /> Kiểm tra & Xử phạt
              </Link>
              <Link to="/qa-three-step" className={getSubLinkClass('/qa-three-step')}>
                <ClipboardList size={16} /> Sổ kiểm thực 3 bước
              </Link>
              <Link to="/qa-ccp" className={getSubLinkClass('/qa-ccp')}>
                <Thermometer size={16} /> Kiểm soát Nhiệt độ (CCP)
              </Link>
              <Link to="/documents" className={getSubLinkClass('/documents')}>
                <FileText size={16} /> Tài liệu & AI kiểm duyệt
              </Link>
              {canSee(['ADMIN']) && (
                <Link to="/settings" className={getSubLinkClass('/settings')}>
                  <Cog size={16} /> Cài đặt hệ thống
                </Link>
              )}
            </div>
          )}
        </div>
      </nav>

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
              <p className="text-[10px] font-bold text-green-400 uppercase tracking-wider">
                {role}
              </p>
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