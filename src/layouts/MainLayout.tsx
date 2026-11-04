import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';
import { Menu } from 'lucide-react'; // 🟢 Import icon Menu

export default function MainLayout() {
  const { role } = useAuth();
  
  // 🟢 State quản lý việc đóng/mở Sidebar trên mobile
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const handleGlobalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isAdmin) return;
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
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Truyền State vào Sidebar */}
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Header Mobile (Chứa nút Hamburger) */}
        <div className="md:hidden flex items-center justify-between bg-[#0f172a] text-white p-3 shrink-0">
          <div className="flex items-center gap-2 font-bold">
            <div className="w-6 h-6 bg-green-500 rounded flex items-center justify-center text-xs">🍳</div>
            HNM KITCHENOS
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="p-1.5 bg-slate-800 rounded-lg text-slate-300 hover:text-white"
          >
            <Menu size={24} />
          </button>
        </div>

        {/* Topbar dành cho Desktop */}
        <div className="hidden md:block">
          <Topbar />
        </div>
        
        <div className="flex-1 flex flex-col min-h-0 relative" onClickCapture={handleGlobalClick}>
          {!isAdmin && (
            <div className="bg-amber-100 border-b border-amber-300 text-amber-800 px-4 py-2 text-xs font-medium flex items-center justify-between shrink-0">
              <span>⚠️ Bạn đang đăng nhập bằng tài khoản <strong>VIEWER (Chế độ chỉ xem)</strong>.</span>
            </div>
          )}

          <main className="flex-1 p-3 md:p-6 overflow-y-auto">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}