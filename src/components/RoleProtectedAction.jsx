import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

export default function RoleProtectedAction({ children, fallback = null, disabledOnly = false }) {
  const { role } = useAuth();
  
  // Kiểm tra quyền Admin (chấp nhận cả chữ hoa/thường)
  const normalizedRole = String(role || '').toUpperCase();
  const canWrite = ['ADMIN', 'CHEF', 'CASHIER', 'WAREHOUSE', 'QA', 'QUẢN TRỊ VIÊN'].includes(normalizedRole);

  if (!canWrite) {
    if (disabledOnly) {
      // Trả về component con nhưng được bọc lớp chặn sự kiện và làm mờ
      return (
        <div 
          onClick={(e) => {
            e.stopPropagation();
            toast.error('Tài khoản VIEWER chỉ có quyền xem, không được phép thao tác!');
          }} 
          className="opacity-50 cursor-not-allowed inline-block relative"
          title="Tài khoản Viewer không có quyền thực hiện thao tác này"
        >
          <div className="absolute inset-0 z-10 cursor-not-allowed" />
          {children}
        </div>
      );
    }
    return fallback; // Mặc định ẩn hoàn toàn nếu không phải Admin
  }

  return <>{children}</>;
}