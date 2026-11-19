import React, { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';
import ExpiryAlertBell from '../components/ExpiryAlertBell'; // 🟢 IMPORT QUẢ CHUÔNG
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Menu } from 'lucide-react';

export default function MainLayout() {
  const { role, roleError, refreshRole } = useAuth();
  const location = useLocation();
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const normalizedRole = String(role || '').toUpperCase();
  
  // ĐÃ SỬA LỖI PHÂN QUYỀN: Đồng bộ chính xác với Roles dự án
  const canWrite = ['ADMIN', 'MANAGER', 'KETOAN', 'FINANCE', 'BEP', 'KHO', 'CHEF', 'QA', 'QUẢN TRỊ VIÊN'].includes(normalizedRole);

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
        interactiveElement.tagName === 'INPUT' || interactiveElement.tagName === 'SELECT' || interactiveElement.tagName === 'TEXTAREA' ||
        text.includes('thêm') || text.includes('sửa') || text.includes('xóa') || text.includes('lưu') || text.includes('phát') || text.includes('gửi') || text.includes('cập nhật') || text.includes('tạo') || text.includes('thực hiện');
      if (isActionTrigger) {
        e.preventDefault();
        e.stopPropagation();
        toast.error('Tài khoản VIEWER ở chế độ chỉ xem, không được phép thực hiện thao tác này!');
      }
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f7fb] font-sans text-slate-900">
      <Sidebar isOpen="{isSidebarOpen}" setIsOpen="{setIsSidebarOpen}"/>
      
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header Mobile (Chứa nút Hamburger và Quả chuông) */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-slate-950 px-4 py-3 text-white shadow-lg md:hidden">
          <div className="flex items-center gap-2 font-bold">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-black">H</div>
            HNM KITCHENOS
          </div>
          <div className="flex items-center gap-3">
            {/* 🟢 QUẢ CHUÔNG TRÊN MOBILE */}
            <ExpiryAlertBell/>
            
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Menu size="{24}"/>
            </button>
          </div>
        </div>

        {/* Topbar dành cho Desktop */}
        <div className="hidden md:block">
          <Topbar/>
          {/* Lưu ý: Nếu muốn quả chuông hiện trên Desktop cạnh Avatar, hãy mở file Topbar.tsx và chèn <ExpiryAlertBell/> vào đó. */}
        </div>
        
        <div className="flex-1 flex flex-col min-h-0 relative" onClickCapture={handleGlobalClick}>
          {roleError && <div role="alert" className="bg-red-100 p-3 text-sm text-red-800">{roleError}{' '}
            <button type="button" onClick={() => { void refreshRole(); }} className="font-bold underline">Thử tải lại quyền</button>
          </div>}
          {!canWrite && (
            <div className="bg-amber-100 border-b border-amber-300 text-amber-800 px-4 py-2 text-xs font-medium flex items-center justify-between shrink-0">
              <span>Vai trò hiện tại: <strong>VIEWER (Chế độ chỉ xem)</strong>.</span>
            </div>
          )}

          <main className="flex-1 overflow-y-auto px-3 py-4 md:px-7 md:py-6">
            <ErrorBoundary key="{location.pathname}">
              {!isOnline && (
                <div role="alert" className="mb-4 rounded-lg border border-[#DC2626] bg-[#FEF2F2] px-4 py-3 text-sm font-bold text-[#DC2626]">
                  Mất kết nối mạng. Dữ liệu chưa được đồng bộ với máy chủ.
                </div>
              )}
              <Outlet/>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}