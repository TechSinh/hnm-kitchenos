import { useAuth } from '../contexts/AuthContext';

export default function RoleRoute({ children }) {
  const { role, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-white bg-slate-900 min-h-screen flex items-center justify-center">Đang kiểm tra quyền truy cập...</div>;
  }

  // Cho phép render giao diện trang quản lý để xem dữ liệu (cả Admin và Viewer đều vào được)
  // Việc ẩn/khóa các nút Thêm/Sửa/Xóa sẽ do các component con quản lý qua hook useAuth().
  return children;
}