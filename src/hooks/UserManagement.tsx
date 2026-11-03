import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { UserRecord, UserRole } from '@/types/document';

export function UserManagement() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    const { data } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (data) setUsers(data as UserRecord[]);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      const { error } = await supabase.from('users').update({ role: newRole }).eq('user_id', userId);
      if (error) throw error;
      alert('Cập nhật quyền thành công!');
      fetchUsers(); // Tải lại danh sách
    } catch (e) {
      alert('Lỗi: ' + (e as Error).message);
    }
  };

  if (loading) return <div className="p-4">Đang tải danh sách...</div>;

  return (
    <div className="bg-white p-4 rounded-lg shadow border">
      <h2 className="text-lg font-bold mb-4">Quản lý Phân quyền Người dùng</h2>
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="p-2">Email</th>
            <th className="p-2">Tên</th>
            <th className="p-2">Phân quyền</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.user_id} className="border-b hover:bg-gray-50">
              <td className="p-2">{u.email}</td>
              <td className="p-2">{u.full_name}</td>
              <td className="p-2">
                <select
                  value={u.role}
                  onChange={(e) => handleRoleChange(u.user_id, e.target.value as UserRole)}
                  className="border rounded p-1 text-sm bg-white"
                >
                  <option value="ADMIN">Admin (Toàn quyền)</option>
                  <option value="MANAGER">Manager (Giám đốc/KTT)</option>
                  <option value="ACCOUNTANT">Accountant (Kế toán)</option>
                  <option value="VIEWER">Viewer (Chỉ xem)</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}