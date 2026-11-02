import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ allowedRoles }) {
  const { session, userRole, loading } = useAuth();

  // 1. Nếu đang trong quá trình kiểm tra đăng nhập, hiển thị màn hình chờ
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

  // 2. Nếu chưa đăng nhập, đá về trang /login
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  
  // 3. Nếu đã đăng nhập nhưng không đủ quyền (Role), đá về trang chủ
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/" replace />; 
  }

  // 4. Hợp lệ, cho phép hiển thị trang con
  return <Outlet />;
}