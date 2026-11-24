import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

export default function ReadonlyGuard({ children }) {
  const { role } = useAuth();
  
  // Kiểm tra quyền Admin
  const normalizedRole = String(role || '').toUpperCase();
  const canWrite = ['ADMIN', 'CHEF', 'CASHIER', 'WAREHOUSE', 'QA', 'QUẢN TRỊ VIÊN'].includes(normalizedRole);

  if (!canWrite) {
    // Nếu là Viewer, hiển thị giao diện mờ và chặn sự kiện click, báo lỗi nhẹ nhàng
    return (
      <div 
        onClick={(e) => {
          e.stopPropagation();
          toast.error('Tài khoản VIEWER ở chế độ chỉ xem, không được phép thao tác!');
        }}
        className="opacity-50 cursor-not-allowed inline-block relative group"
        title="Chế độ chỉ xem (Viewer)"
      >
        <div className="absolute inset-0 z-10 cursor-not-allowed" />
        {children}
      </div>
    );
  }

  return <>{children}</>;
}