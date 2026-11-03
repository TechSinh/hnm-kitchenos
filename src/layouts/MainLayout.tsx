import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import ErrorBoundary from '../components/ErrorBoundary';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

export default function MainLayout() {
  const { role } = useAuth();
  
  // Kiểm tra quyền Admin (chấp nhận cả chữ hoa/thường)
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  // Hàm chặn toàn cục sự kiện click trên các nút/thao tác ghi nhận khi tài khoản là Viewer
  const handleGlobalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isAdmin) return; // Nếu là Admin thì cho phép thao tác tự do

    // Tìm xem người dùng có đang bấm vào nút (button), thẻ input, hoặc thẻ select/form hành động không
    const target = e.target as HTMLElement;
    const interactiveElement = target.closest('button, input, select, textarea, [role="button"]');

    if (interactiveElement) {
      // Cho phép các nút chuyển trang, nút đóng modal, hoặc nút xem tab bình thường
      const text = interactiveElement.textContent?.toLowerCase() || '';
      const ariaLabel = interactiveElement.getAttribute('aria-label')?.toLowerCase() || '';
      
      // Nếu là các nút có hành động thay đổi dữ liệu (Thêm, Sửa, Xóa, Lưu, Phát, Gửi, Hủy,...)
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
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        
        {/* Bọc khu vực hiển thị nội dung bằng lớp bắt sự kiện toàn cục */}
        <div 
          className="flex-1 flex flex-col min-h-0 relative"
          onClickCapture={handleGlobalClick}
        >
          {/* Cảnh báo nhỏ nổi lên nếu đang ở chế độ Viewer */}
          {!isAdmin && (
            <div className="bg-amber-100 border-b border-amber-300 text-amber-800 px-4 py-2 text-xs font-medium flex items-center justify-between shrink-0">
              <span>⚠️ Bạn đang đăng nhập bằng tài khoản <strong>VIEWER (Chế độ chỉ xem)</strong>. Bạn có thể tra cứu toàn bộ menu và số liệu nhưng không thể thực hiện các thao tác thay đổi dữ liệu.</span>
            </div>
          )}

          <main className="flex-1 p-6 overflow-y-auto">
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
}