import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabaseClient';
import { useIsAdmin } from '@/features/auth/useIsAdmin';

export default function StaffList() {
  const navigate = useNavigate();
  const { isAdmin, loading: authLoading } = useIsAdmin();
  
  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteId, setDeleteId] = useState(null); // State cho Modal xoá
  const [isDeleting, setIsDeleting] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // 1. Fetch dữ liệu
  // ─────────────────────────────────────────────────────────────
  const fetchStaff = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('staff')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Lỗi tải danh sách nhân sự:', error);
    } else {
      setStaffData(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  // ─────────────────────────────────────────────────────────────
  // 2. Tính toán Stats (Tổng, Đang làm, Quỹ lương)
  // ─────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const total = staffData.length;
    const active = staffData.filter((s) => s.status === 'active').length;
    const totalSalary = staffData
      .filter((s) => s.status === 'active')
      .reduce((sum, s) => sum + (Number(s.base_salary) || 0), 0);
    return { total, active, totalSalary };
  }, [staffData]);

  // ─────────────────────────────────────────────────────────────
  // 3. Filter (Tìm kiếm)
  // ─────────────────────────────────────────────────────────────
  const filteredData = useMemo(() => {
    if (!searchTerm) return staffData;
    const lowerSearch = searchTerm.toLowerCase();
    return staffData.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(lowerSearch) ||
        s.staff_code?.toLowerCase().includes(lowerSearch) ||
        s.position?.toLowerCase().includes(lowerSearch)
    );
  }, [staffData, searchTerm]);

  // ─────────────────────────────────────────────────────────────
  // 4. Xử lý Xoá
  // ─────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteId || !isAdmin) return;
    setIsDeleting(true);
    const { error } = await supabase.from('staff').delete().eq('id', deleteId);
    
    if (error) {
      alert('Lỗi khi xoá: ' + error.message);
    } else {
      setStaffData((prev) => prev.filter((s) => s.id !== deleteId));
      setDeleteId(null);
    }
    setIsDeleting(false);
  };

  // ─────────────────────────────────────────────────────────────
  // 5. Format tiền tệ
  // ─────────────────────────────────────────────────────────────
  const formatCurrency = (amount) => {
    if (!amount) return '0 đ';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* ─────────────────────────────────────────────────────────────
          HEADER: Title + Nút Thêm + Nút Import
      ───────────────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <span className="text-blue-600">👥</span> Quản lý Nhân sự
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Hồ sơ nhân viên, tài liệu, chứng chỉ và lịch sử biến động
          </p>
        </div>

        <div className="flex gap-3">
          {/* Nút Import - Chỉ Admin thấy */}
          {isAdmin && (
            <button
              onClick={() => navigate('/staff/import')}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Import Excel
            </button>
          )}

          {/* Nút Thêm Nhân Sự */}
          <button
            onClick={() => navigate('/staff/new')}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Thêm Nhân Sự
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STATS CARDS
      ───────────────────────────────────────────────────────────── */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Tổng nhân sự</p>
          <p className="mt-2 text-2xl font-bold text-blue-600">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Đang làm việc</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Quỹ lương (CB)</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{formatCurrency(stats.totalSalary)}</p>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SEARCH BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="mb-4 flex items-center justify-between">
        <div className="relative w-full max-w-sm">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
          <input
            type="text"
            placeholder="Tìm theo Mã NV, Tên, Chức danh..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          DATA TABLE
      ───────────────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#0f172a] text-white">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Mã NV / Họ Tên</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Chức danh</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Lương CB</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Hạn VSATTP</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Trạng thái</th>
                <th className="whitespace-nowrap px-4 py-3 text-center font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">
                    Không tìm thấy nhân sự nào.
                  </td>
                </tr>
              ) : (
                filteredData.map((staff) => (
                  <tr key={staff.id} className="transition hover:bg-slate-50">
                    {/* Cột 1: Mã NV + Họ Tên */}
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{staff.full_name}</p>
                      <p className="text-xs uppercase text-slate-500">{staff.staff_code}</p>
                    </td>

                    {/* Cột 2: Chức danh */}
                    <td className="px-4 py-3 text-slate-600">{staff.position || '—'}</td>

                    {/* Cột 3: Lương CB */}
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {formatCurrency(staff.base_salary)}
                    </td>

                    {/* Cột 4: Hạn VSATTP */}
                    <td className="px-4 py-3 text-sm">
                      {staff.food_safety_cert_expiry ? (
                        <span className="text-slate-700">{staff.food_safety_cert_expiry}</span>
                      ) : (
                        <span className="italic text-slate-400">Chưa cập nhật</span>
                      )}
                    </td>

                    {/* Cột 5: Trạng thái */}
                    <td className="px-4 py-3">
                      {staff.status === 'active' && (
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          Đang làm
                        </span>
                      )}
                      {staff.status === 'inactive' && (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                          Đã nghỉ
                        </span>
                      )}
                      {staff.status === 'on_leave' && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Nghỉ phép
                        </span>
                      )}
                    </td>

                    {/* Cột 6: Thao tác (Chỉ Admin mới thấy icon Sửa/Xoá, ai cũng thấy icon Xem) */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-3">
                        {/* Xem chi tiết (Mọi role đều xem được) */}
                        <button
                          onClick={() => navigate(`/staff/${staff.id}`)}
                          className="text-blue-500 hover:text-blue-700"
                          title="Xem chi tiết"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>

                        {isAdmin && (
                          <>
                            {/* Sửa */}
                            <button
                              onClick={() => navigate(`/staff/${staff.id}/edit`)}
                              className="text-amber-500 hover:text-amber-700"
                              title="Sửa hồ sơ"
                            >
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            {/* Xoá */}
                            <button
                              onClick={() => setDeleteId(staff.id)}
                              className="text-red-500 hover:text-red-700"
                              title="Xoá nhân sự"
                            >
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MODAL XÁC NHẬN XOÁ
      ───────────────────────────────────────────────────────────── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-800">Xác nhận xoá</h3>
            <p className="mt-2 text-sm text-slate-600">
              Bạn có chắc chắn muốn xoá nhân sự này? Hành động này không thể hoàn tác.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteId(null)}
                disabled={isDeleting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Huỷ
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? 'Đang xoá...' : 'Xác nhận xoá'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}