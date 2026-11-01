import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function StaffManager() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStaff();
  }, []);

  async function fetchStaff() {
    setLoading(true);
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('role_code', { ascending: true });
    if (data) setStaffList(data);
    setLoading(false);
  }

  // Tính tổng quỹ lương thực tế mỗi tháng
  const totalSalary = staffList.reduce((sum, staff) => sum + Number(staff.actual_salary), 0);

  // Hàm đổi màu theo từng phòng ban
  const getDeptColor = (dept: string) => {
    switch (dept) {
      case 'MANAGEMENT': return 'bg-purple-100 text-purple-700';
      case 'COOKING': return 'bg-orange-100 text-orange-700';
      case 'SERVING': return 'bg-blue-100 text-blue-700';
      case 'CLEANING': return 'bg-slate-200 text-slate-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-6xl space-y-6">
        
        {/* THẺ TỔNG QUAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng số nhân sự</p>
            <p className="text-4xl font-black text-slate-800">{staffList.length} <span className="text-lg text-slate-400 font-normal">người</span></p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Tổng quỹ lương / tháng</p>
            <p className="text-3xl font-bold text-emerald-600">{totalSalary.toLocaleString('vi-VN')} đ</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <p className="text-sm text-slate-500 font-medium mb-1">Đang làm việc</p>
            <p className="text-4xl font-black text-blue-600">
              {staffList.filter(s => s.status === 'ACTIVE').length} <span className="text-lg text-slate-400 font-normal">/ {staffList.length}</span>
            </p>
          </div>
        </div>

        {/* BẢNG DANH SÁCH NHÂN SỰ */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-800 text-white flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold">👥 Hồ sơ Nhân sự</h1>
              <p className="text-slate-300 text-sm mt-1">Phân quyền theo 9 vị trí vận hành bếp</p>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">Đang tải danh sách...</div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-600 text-sm border-b">
                <tr>
                  <th className="p-4">Họ và tên</th>
                  <th className="p-4">Chức danh (Role)</th>
                  <th className="p-4">Bộ phận</th>
                  <th className="p-4 text-right">Lương cơ bản</th>
                  <th className="p-4 text-right">Lương thực tế</th>
                  <th className="p-4 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((staff) => (
                  <tr key={staff.user_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 font-bold text-slate-800">{staff.full_name}</td>
                    <td className="p-4 text-sm font-mono text-slate-500">{staff.role_code}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${getDeptColor(staff.department_group)}`}>
                        {staff.department_group}
                      </span>
                    </td>
                    <td className="p-4 text-right text-slate-600">{Number(staff.base_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(staff.actual_salary).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center">
                      {staff.status === 'ACTIVE' ? (
                        <span className="text-emerald-600 text-sm font-semibold">● Đang làm</span>
                      ) : (
                        <span className="text-red-500 text-sm font-semibold">● Nghỉ phép</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}