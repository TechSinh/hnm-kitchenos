// src/components/ProtectedRoute.jsx
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert } from 'lucide-react';

/**
 * @param {{ allowedRoles?: string[] | null }} props
 */
export default function ProtectedRoute({ allowedRoles = null }) {
  const { session, role: userRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium text-sm">Đang kiểm tra quyền truy cập...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  // Chuẩn hóa cả 2 mảng về chữ HOA để so sánh chính xác
  const normalizedUserRole = userRole?.toUpperCase() || '';
  const normalizedAllowedRoles = allowedRoles?.map((r) => r.toUpperCase()) || null;

  if (normalizedAllowedRoles && !normalizedAllowedRoles.includes(normalizedUserRole)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <ShieldAlert className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Truy cập bị từ chối!</h2>
        <p className="text-slate-500 mb-6">Tài khoản của bạn ({userRole}) không có quyền truy cập trang này.</p>
        <button
          onClick={() => (window.location.href = '/')}
          className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition"
        >
          Về trang chủ
        </button>
      </div>
    );
  }

  return <Outlet />;
}