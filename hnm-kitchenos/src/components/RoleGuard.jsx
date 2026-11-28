import { useAuth } from '../contexts/AuthContext';

export function RoleGuard({ allowedRoles, children }) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Nếu role hiện tại không nằm trong danh sách được phép
  if (!allowedRoles.includes(role)) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-gray-50 rounded-lg border border-gray-200 p-8 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-2xl font-bold text-red-600 mb-2">Truy cập bị từ chối</h2>
        <p className="text-gray-600 max-w-md">
          Tài khoản của bạn (<strong>{role}</strong>) không có quyền xem trang này. 
          Vui lòng liên hệ Quản trị viên để được cấp quyền.
        </p>
      </div>
    );
  }

  // Nếu có quyền, hiển thị nội dung bên trong
  return <>{children}</>;
}