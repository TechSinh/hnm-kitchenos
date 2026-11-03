import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase'; // Đảm bảo đường dẫn này đúng với dự án của bạn

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Hàm lấy danh sách nhân viên
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Hàm cập nhật quyền
  const handleRoleChange = async (userId, newRole) => {
    if (!window.confirm(`Bạn có chắc chắn muốn đổi quyền của nhân viên này thành ${newRole}?`)) {
      return;
    }

    try {
      setUpdatingId(userId);
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('user_id', userId);

      if (error) throw error;
      
      // Cập nhật lại state để giao diện thay đổi ngay lập tức
      setUsers(users.map(u => u.user_id === userId ? { ...u, role: newRole } : u));
      alert('✅ Cập nhật quyền thành công!');
    } catch (err) {
      alert('❌ Lỗi cập nhật: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Đang tải danh sách nhân viên...</div>;
  if (error) return <div className="p-8 text-center text-red-500">Lỗi: {error}</div>;

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Quản lý Phân quyền</h2>
          <p className="text-sm text-gray-500 mt-1">Thay đổi quyền truy cập hệ thống cho từng nhân viên.</p>
        </div>
        <button 
          onClick={fetchUsers} 
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-medium transition-colors"
        >
          🔄 Làm mới
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm">
              <th className="p-3 font-semibold">Mã NV (ID)</th>
              <th className="p-3 font-semibold">Tên đăng nhập</th>
              <th className="p-3 font-semibold">Chi nhánh</th>
              <th className="p-3 font-semibold">Phân quyền hiện tại</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.user_id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                <td className="p-3 text-xs text-gray-400 font-mono" title={u.user_id}>
                  {u.user_id.substring(0, 8)}...
                </td>
                <td className="p-3 font-medium text-gray-800">
                  {u.full_name || 'Chưa cập nhật'}
                </td>
                <td className="p-3 text-sm text-gray-500 font-mono">
                  {u.branch_id ? u.branch_id.substring(0, 8) + '...' : 'N/A'}
                </td>
                <td className="p-3">
                  <select
                    value={u.role || 'VIEWER'}
                    onChange={(e) => handleRoleChange(u.user_id, e.target.value)}
                    disabled={updatingId === u.user_id}
                    className={`border rounded p-1.5 text-sm font-medium w-full max-w-[200px] outline-none transition-colors
                      ${u.role === 'ADMIN' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                      ${u.role === 'MANAGER' ? 'bg-purple-50 text-purple-700 border-purple-200' : ''}
                      ${u.role === 'ACCOUNTANT' ? 'bg-blue-50 text-blue-700 border-blue-200' : ''}
                      ${u.role === 'VIEWER' ? 'bg-gray-50 text-gray-700 border-gray-200' : ''}
                      ${updatingId === u.user_id ? 'opacity-50 cursor-not-allowed' : 'hover:border-gray-400 cursor-pointer'}
                    `}
                  >
                    <option value="ADMIN">ADMIN (Toàn quyền)</option>
                    <option value="MANAGER">MANAGER (Giám đốc)</option>
                    <option value="ACCOUNTANT">ACCOUNTANT (Kế toán)</option>
                    <option value="VIEWER">VIEWER (Chỉ xem)</option>
                  </select>
                  {updatingId === u.user_id && (
                    <span className="text-xs text-blue-500 mt-1 block">Đang lưu...</span>
                  )}
                </td>
              </tr>
            ))}
            
            {users.length === 0 && (
              <tr>
                <td colSpan="4" className="p-8 text-center text-gray-500">
                  Không tìm thấy nhân viên nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}