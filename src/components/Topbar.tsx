import { useEffect, useState } from 'react';
import { Activity, Wifi, WifiOff } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isMockDataEnabled } from '../lib/supabase';
import ExpiryAlertBell from './ExpiryAlertBell'; // 🟢 IMPORT QUẢ CHUÔNG

const pageTitles: Record<string, string> = {
  '/': 'Bảng điều khiển',
  '/pos-remote': 'Trung tâm POS & Bếp vệ tinh',
  '/pos-mart': 'POS siêu thị T1',
  '/canteen-shift': 'Ca căng tin & đối soát',
  '/stocktake': 'Kiểm kê theo lô',
  '/contracts': 'Hợp đồng & phụ lục',
  '/payroll': 'Bảng lương',
  '/finance': 'Tài chính',
};

const roleNames: Record<string, string> = {
  ADMIN: 'Quản trị hệ thống',
  FINANCE: 'Tài chính / Kế toán',
  WAREHOUSE: 'Phụ trách kho',
  CHEF: 'Bếp / Sản xuất',
  CASHIER: 'Thu ngân',
  QA: 'QA / An toàn thực phẩm',
  VIEWER: 'Chỉ xem',
  'QUẢN TRỊ VIÊN': 'Quản trị hệ thống',
};

export default function Topbar() {
  const { pathname } = useLocation();
  const { user, role } = useAuth();
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const onlineHandler = () => setOnline(true);
    const offlineHandler = () => setOnline(false);
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);
    return () => {
      window.removeEventListener('online', onlineHandler);
      window.removeEventListener('offline', offlineHandler);
    };
  }, []);

  const normalizedRole = String(role || '').toUpperCase();
  const roleLabel = roleNames[normalizedRole] || 'Chưa xác định vai trò';
  const displayName = user?.user_metadata?.full_name || user?.email || 'Tài khoản';
  const title = pageTitles[pathname] || 'HNM KitchenOS';

  return <header className="relative z-20 flex h-[4.5rem] shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/90 px-6 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl">
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">HNM KitchenOS · Vận hành nội bộ</p>
      <h1 className="truncate text-sm font-bold text-slate-900">{title}</h1>
    </div>
    <div className="flex items-center gap-3 md:gap-5">
      {isMockDataEnabled && <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase text-amber-800">Mô phỏng</span>}
      
      <div className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold sm:flex ${online ? 'border-emerald-100 bg-emerald-50 text-emerald-700' : 'border-rose-100 bg-rose-50 text-rose-700'}`}>
        {online ? <Wifi size={14} /> : <WifiOff size={14} />}
        {online ? 'Có mạng' : 'Ngoại tuyến'}
      </div>

      {/* 🟢 CHÈN QUẢ CHUÔNG VÀO ĐÂY */}
      <ExpiryAlertBell />

      <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 md:pl-5">
        <div className="hidden text-right sm:block">
          <p className="max-w-48 truncate text-xs font-bold text-slate-800">{displayName}</p>
          <p className="text-[10px] font-semibold text-slate-500">{roleLabel}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
          <Activity size={17} />
        </div>
      </div>
    </div>
  </header>;
}