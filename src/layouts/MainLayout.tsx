import React, { useEffect, useState, Suspense } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar, { ROLE_LABELS } from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';
import ExpiryAlertBell from '../components/ExpiryAlertBell';
import { useAuth } from '../contexts/AuthContext';
import { canWriteRole, normalizeRole } from '../lib/roles';
import { MENU_BY_PATH } from '../config/menuConfig';
import { toast } from 'sonner';
import { Menu, AlertTriangle, RefreshCw, LogOut } from 'lucide-react';

// Fallback nhỏ — không giết toàn app
function SectionFallback({ label }: { label: string }) {
  return (
    <div className="m-2 flex items-center gap-2 rounded-lg border border-rose-200 bg-status-danger-bg px-3 py-2 text-xs text-status-danger">
      <AlertTriangle size={14} className="shrink-0" />
      <span className="font-medium">{label} không tải được</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="ml-auto inline-flex min-h-11 items-center gap-1 px-2 font-bold underline"
      >
        <RefreshCw size={12} /> Tải lại
      </button>
    </div>
  );
}

export default function MainLayout() {
  const { role, roleError, refreshRole, user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const canWrite = canWriteRole(role);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Kết nối mạng đã được khôi phục');
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.error('Mất kết nối mạng. Không thể đồng bộ dữ liệu với máy chủ');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleGlobalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (canWrite) return;
    const target = e.target as HTMLElement;
    const interactiveElement = target.closest('button, input, select, textarea, [role="button"]');
    if (interactiveElement) {
      const text = interactiveElement.textContent?.toLowerCase() || '';
      const isActionTrigger =
        interactiveElement.tagName === 'INPUT' ||
        interactiveElement.tagName === 'SELECT' ||
        interactiveElement.tagName === 'TEXTAREA' ||
        text.includes('thêm') ||
        text.includes('sửa') ||
        text.includes('xóa') ||
        text.includes('lưu') ||
        text.includes('phát') ||
        text.includes('gửi') ||
        text.includes('cập nhật') ||
        text.includes('tạo') ||
        text.includes('thực hiện');
      if (isActionTrigger) {
        e.preventDefault();
        e.stopPropagation();
        toast.error('Tài khoản VIEWER ở chế độ chỉ xem, không được phép thực hiện thao tác này!');
      }
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-app font-sans text-ink-primary">
      {/* 🛡️ Sidebar: nếu crash, phần còn lại vẫn sống */}
      <ErrorBoundary
        fallback={
          <div className="hidden w-72 shrink-0 border-r border-nav-border bg-nav-bg p-3 md:block">
            <SectionFallback label="Menu điều hướng" />
          </div>
        }
      >
        <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      </ErrorBoundary>

      <div className="flex-1 flex flex-col min-w-0">
        {/* 🛡️ Header Mobile */}
        <ErrorBoundary
          fallback={<SectionFallback label="Thanh tiêu đề" />}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-nav-bg px-4 py-3 text-white shadow-lg md:hidden">
            <div className="flex min-w-0 items-center gap-2 font-bold">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-400 text-xs font-black">
                H
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-sm">{user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Tài khoản'}</div>
                <div className="truncate text-xs font-medium text-slate-400">{ROLE_LABELS[normalizeRole(role)] || 'Nhân viên'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ExpiryAlertBell />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await signOut();
                    navigate('/login');
                    toast.success('Đã đăng xuất!');
                  } catch {
                    toast.error('Không thể đăng xuất. Vui lòng thử lại.');
                  }
                }}
                aria-label="Đăng xuất"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-rose-500/20 hover:text-rose-200"
              >
                <LogOut size={20} />
              </button>
              <button
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Mở menu điều hướng"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Menu size={24} />
              </button>
            </div>
          </div>
        </ErrorBoundary>

        {MENU_BY_PATH[location.pathname] && (<div data-testid="mobile-page-title" className="shrink-0 truncate border-b border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 md:hidden">{MENU_BY_PATH[location.pathname].name}</div>)}

        {/* 🛡️ Topbar Desktop */}
        <ErrorBoundary fallback={<SectionFallback label="Thanh trên" />}>
          <div className="hidden md:block">
            <Topbar />
          </div>
        </ErrorBoundary>

        <div className="flex-1 flex flex-col min-h-0 relative" onClickCapture={handleGlobalClick}>
          {/* Banner lỗi phân quyền — luôn hiện */}
          {roleError && (
            <div role="alert" className="bg-status-danger-bg p-3 text-sm text-status-danger">
              {roleError}{' '}
              <button
                type="button"
                onClick={() => { void refreshRole(); }}
                className="inline-flex min-h-11 items-center font-bold underline"
              >
                Thử tải lại quyền
              </button>
            </div>
          )}

          {/* Banner VIEWER — luôn hiện */}
          {!canWrite && (
            <div className="bg-amber-100 border-b border-amber-300 text-amber-800 px-4 py-2 text-xs font-medium flex items-center justify-between shrink-0">
              <span>
                Vai trò hiện tại: <strong>VIEWER (Chế độ chỉ xem)</strong>.
              </span>
            </div>
          )}

          {/* 🆕 Banner offline — MOVE RA NGOÀI boundary để luôn hiện kể cả khi route crash */}
          {!isOnline && (
            <div
              role="alert"
              className="mx-3 mt-3 rounded-lg border border-status-danger bg-status-danger-bg px-4 py-3 text-sm font-bold text-status-danger"
            >
              Mất kết nối mạng. Dữ liệu chưa được đồng bộ với máy chủ.
            </div>
          )}

          <main className="flex-1 overflow-y-auto px-3 py-4 md:px-7 md:py-6">
            {/* Suspense bọc Outlet để giữ sidebar/topbar sống khi chunk load */}
            <ErrorBoundary key={location.pathname}>
              <Suspense fallback={<div className="p-6 text-center text-slate-500">Đang tải phân hệ...</div>}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}