// src/components/AdminRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; 

export default function AdminRoute({ children }) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
          <p className="text-sm text-slate-500">Đang kiểm tra quyền truy cập...</p>
        </div>
      </div>
    );
  }

  // ✅ FIX: Chuẩn hóa chữ HOA
  const upperRole = role?.toUpperCase();
  const isAdmin = upperRole === 'ADMIN' || upperRole === 'QUẢN TRỊ VIÊN';

  if (!isAdmin) {
    // Đổi redirect về trang chủ thay vì /staff (để tránh vòng lặp nếu /staff cũng bị chặn)
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}