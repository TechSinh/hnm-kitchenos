import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext'; // Dùng AuthContext có sẵn của dự án

export default function AdminRoute({ children }) {
  // Lấy role và loading từ AuthContext của bạn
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

  // Kiểm tra quyền Admin (chấp nhận cả chữ hoa/thường và tiếng Việt)
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  if (!isAdmin) {
    return <Navigate to="/staff" replace />;
  }

  return <>{children}</>;
}