// src/features/staff-management/pages/StaffPage.jsx
import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit,
  Trash2,
  Search,
  Users,
  X,
  CheckCircle,
  Download,
  ChevronDown,
  User,
  RefreshCw,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { isAdminRole } from '../../../lib/roles';
import { supabase } from '../../../lib/supabase';
import { toast } from 'sonner';
import { useStaff } from '../hooks/useStaff';
import { confirmAction } from '../../../components/ui/ConfirmDialog';

const oneYearLaterIso = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
};

const CONTRACT_OPTIONS = [
  { value: 'FULL_TIME', label: 'Toàn thời gian (FULL_TIME)' },
  { value: 'PART_TIME', label: 'Bán thời gian (PART_TIME)' },
  { value: 'PROBATION', label: 'Thử việc (PROBATION)' },
  { value: 'SEASONAL', label: 'Thời vụ (SEASONAL)' },
];

const EMPTY_FORM = () => ({
  employee_id: '',
  full_name: '',
  department_id: 'BEP_B1',
  position_title: 'Nhân viên bếp',
  contract_type: 'FULL_TIME',
  health_cert_expiry_date: oneYearLaterIso(),
  food_safety_cert_expiry_date: oneYearLaterIso(),
  status: 'ACTIVE',
  is_standalone_approved: true,
});

const formatDateVi = (dateStr) => {
  if (!dateStr) return '---';
  const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('vi-VN');
};

export default function StaffPage() {
  const { role, loading: authLoading } = useAuth();
  const isAdmin = isAdminRole(role);

  const { staffList: staffData, isLoading: loading, refetch: fetchStaff } = useStaff();

  const [departments, setDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('hnm_departments')
      .select('department_code, department_name')
      .order('department_name')
      .then(({ data }) => {
        if (data) setDepartments(data);
      });
  }, []);

  const deptOptions = useMemo(() => {
    const fromStaff = (staffData || []).map((s) => s.department_id).filter(Boolean);
    const fromDb = (departments || []).map((d) => d.department_code).filter(Boolean);
    return Array.from(new Set([...fromStaff, ...fromDb])).sort();
  }, [staffData, departments]);

  const filteredData = useMemo(() => {
    let result = staffData || [];
    if (filterDept !== 'all') {
      result = result.filter((s) => s.department_id === filterDept);
    }
    if (filterStatus !== 'all') {
      result = result.filter((s) => String(s.status || 'ACTIVE').toUpperCase() === filterStatus);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      result = result.filter(
        (s) =>
          String(s.full_name || '').toLowerCase().includes(q) ||
          String(s.employee_id || '').toLowerCase().includes(q) ||
          String(s.position_title || '').toLowerCase().includes(q) ||
          String(s.department_id || '').toLowerCase().includes(q)
      );
    }
    return [...result].sort((a, b) =>
      String(a.employee_id || '').localeCompare(String(b.employee_id || ''), 'vi')
    );
  }, [staffData, searchTerm, filterDept, filterStatus]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const total = staffData.length;
    const active = staffData.filter((s) => String(s.status || '').toUpperCase() === 'ACTIVE').length;
    const certExpired = staffData.filter(
      (s) =>
        (s.health_cert_expiry_date && s.health_cert_expiry_date < today) ||
        (s.food_safety_cert_expiry_date && s.food_safety_cert_expiry_date < today)
    ).length;
    const standaloneApproved = staffData.filter((s) => Boolean(s.is_standalone_approved)).length;
    return { total, active, certExpired, standaloneApproved };
  }, [staffData]);

  const handleExportExcel = async () => {
    if (!filteredData.length) return toast.warning('Không có dữ liệu nhân sự để xuất Excel!');
    try {
      const XLSX = await import('xlsx');
      const rows = filteredData.map((s, idx) => ({
        STT: idx + 1,
        'Mã NV': s.employee_id,
        'Họ và Tên': s.full_name,
        'Bộ phận': s.department_id,
        'Chức danh': s.position_title,
        'Loại HĐ': s.contract_type,
        'Hạn KSK': formatDateVi(s.health_cert_expiry_date),
        'Hạn ATTP': formatDateVi(s.food_safety_cert_expiry_date),
        'Đạt ĐT.01 độc lập': s.is_standalone_approved ? 'Đạt' : 'Chưa đạt',
        'Trạng thái': s.status === 'ACTIVE' ? 'Đang làm việc' : 'Đã nghỉ',
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'NhanSu');
      XLSX.writeFile(wb, `Danh_Sach_Nhan_Su_HNM_${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success('Đã xuất file Excel danh sách nhân sự!');
    } catch (err) {
      toast.error('Lỗi xuất Excel: ' + err.message);
    }
  };

  const openCreate = () => {
    setEditingStaff(null);
    setFormData(EMPTY_FORM());
    setIsModalOpen(true);
  };

  const openEdit = (staff) => {
    setEditingStaff(staff);
    setFormData({
      employee_id: staff.employee_id || '',
      full_name: staff.full_name || '',
      department_id: staff.department_id || 'BEP_B1',
      position_title: staff.position_title || '',
      contract_type: staff.contract_type || 'FULL_TIME',
      health_cert_expiry_date: staff.health_cert_expiry_date || oneYearLaterIso(),
      food_safety_cert_expiry_date: staff.food_safety_cert_expiry_date || oneYearLaterIso(),
      status: staff.status || 'ACTIVE',
      is_standalone_approved: Boolean(staff.is_standalone_approved),
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền cập nhật hồ sơ nhân sự!');

    const cleanId = String(formData.employee_id || '').trim().toUpperCase();
    const cleanName = String(formData.full_name || '').trim();
    const cleanDept = String(formData.department_id || '').trim();
    const cleanPos = String(formData.position_title || '').trim();

    if (!cleanId || !cleanName || !cleanDept || !cleanPos) {
      return toast.warning('Vui lòng nhập đủ Mã NV, Họ tên, Bộ phận và Chức danh!');
    }
    if (!formData.health_cert_expiry_date || !formData.food_safety_cert_expiry_date) {
      return toast.warning('Bắt buộc nhập ngày hết hạn Khám sức khỏe và Chứng chỉ ATTP!');
    }

    setSaving(true);
    try {
      const payload = {
        employee_id: cleanId,
        full_name: cleanName,
        department_id: cleanDept,
        position_title: cleanPos,
        contract_type: formData.contract_type || 'FULL_TIME',
        health_cert_expiry_date: formData.health_cert_expiry_date,
        food_safety_cert_expiry_date: formData.food_safety_cert_expiry_date,
        status: formData.status || 'ACTIVE',
        is_standalone_approved: Boolean(formData.is_standalone_approved),
      };

      if (editingStaff) {
        const { employee_id: _ignored, ...updateFields } = payload;
        const { error } = await supabase
          .from('hnm_employees')
          .update(updateFields)
          .eq('employee_id', editingStaff.employee_id);
        if (error) throw error;
        toast.success(`Đã cập nhật hồ sơ ${cleanName}!`);
      } else {
        const { error } = await supabase.from('hnm_employees').insert([payload]);
        if (error) throw error;
        toast.success(`Đã thêm nhân sự mới ${cleanName} (${cleanId})!`);
      }

      setIsModalOpen(false);
      await fetchStaff();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteStaff = async (employeeId, fullName) => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền xóa nhân sự!');
    if (!(await confirmAction(`Bạn có chắc muốn xóa nhân sự "${fullName}" (${employeeId})?`))) return;
    try {
      const { error } = await supabase
        .from('hnm_employees')
        .delete()
        .eq('employee_id', employeeId);
      if (error) throw error;
      toast.success(`Đã xóa nhân sự ${fullName}!`);
      await fetchStaff();
    } catch (err) {
      toast.error('Lỗi xóa: ' + err.message);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="p-10 text-center flex flex-col items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
        <p className="text-slate-500 font-medium">Đang tải dữ liệu nhân sự...</p>
      </div>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-[1700px] mx-auto">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <Users className="text-blue-600" size={28} /> Quản lý Nhân sự (HNM)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Nguồn dữ liệu nhân sự chuẩn cho Phân ca, OT, Ma trận kỹ năng, KPI 70/30 và Quỹ thưởng TL.04
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => fetchStaff()}
            className="max-md:min-h-11 flex items-center gap-2 rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300 transition"
          >
            <RefreshCw size={16} /> Tải lại
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="max-md:min-h-11 flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
          >
            <Download size={16} /> Xuất Excel
          </button>
          {isAdmin && (
            <>
              <Link
                to="/staff/import"
                className="max-md:min-h-11 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Upload size={16} /> Nhập Excel
              </Link>
              <Link
                to="/staff/sync"
                className="max-md:min-h-11 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <RefreshCw size={16} /> Đồng bộ dữ liệu
              </Link>
              <button
                type="button"
                onClick={openCreate}
                className="max-md:min-h-11 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
              >
                <Plus size={18} /> Thêm Nhân Sự
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 THẺ KPI NHÂN SỰ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Tổng nhân sự</p>
          <p className="text-2xl font-black text-blue-600 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-emerald-700">Đang làm việc</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{stats.active}</p>
        </div>
        <div className="bg-white rounded-xl border border-sky-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-sky-700">Đạt duyệt ĐT.01 độc lập</p>
          <p className="text-2xl font-black text-sky-700 mt-1">{stats.standaloneApproved}</p>
        </div>
        <div className="bg-white rounded-xl border border-rose-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-rose-700">Hết hạn KSK / ATTP</p>
          <p className="text-2xl font-black text-rose-700 mt-1">{stats.certExpired}</p>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Tìm Mã NV, Họ tên, Chức danh, Bộ phận..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="relative">
          <select aria-label="Chọn giá trị lọc"
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="appearance-none rounded-lg border border-slate-300 py-2 pl-3 pr-9 text-sm bg-white focus:border-blue-500 outline-none"
          >
            <option value="all">Tất cả bộ phận</option>
            {deptOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
        </div>

        <select aria-label="Chọn giá trị lọc"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-slate-300 py-2 px-3 text-sm bg-white focus:border-blue-500 outline-none"
        >
          <option value="all">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang làm việc</option>
          <option value="INACTIVE">Đã nghỉ</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#0f172a] text-white">
              <tr>
                <th className="px-4 py-3">Mã NV / Họ Tên</th>
                <th className="px-4 py-3">Bộ phận &amp; Chức danh</th>
                <th className="px-4 py-3 text-center">Loại HĐ</th>
                <th className="px-4 py-3 text-center">Hạn KSK / ATTP</th>
                <th className="px-4 py-3 text-center">Duyệt ĐT.01</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
                {isAdmin && <th className="px-4 py-3 text-center">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="p-10 text-center text-slate-500 font-medium">
                    Chưa có dữ liệu nhân sự trong bảng hnm_employees.
                  </td>
                </tr>
              ) : (
                filteredData.map((staff) => {
                  const isKskExpired =
                    staff.health_cert_expiry_date && staff.health_cert_expiry_date < todayStr;
                  const isAttpExpired =
                    staff.food_safety_cert_expiry_date &&
                    staff.food_safety_cert_expiry_date < todayStr;
                  const isActive = String(staff.status || '').toUpperCase() === 'ACTIVE';

                  return (
                    <tr key={staff.employee_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                            {staff.full_name?.charAt(0) || <User size={16} />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{staff.full_name}</p>
                            <p className="text-xs font-mono text-blue-700 font-bold">
                              {staff.employee_id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-700">{staff.position_title}</p>
                        <p className="text-xs text-slate-500">{staff.department_id}</p>
                      </td>

                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-xs font-semibold">
                          {staff.contract_type}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-center text-xs">
                        <div className={isKskExpired ? 'text-rose-600 font-bold' : 'text-slate-700'}>
                          KSK: {formatDateVi(staff.health_cert_expiry_date)}
                        </div>
                        <div
                          className={`mt-0.5 ${isAttpExpired ? 'text-rose-600 font-bold' : 'text-slate-600'}`}
                        >
                          ATTP: {formatDateVi(staff.food_safety_cert_expiry_date)}
                        </div>
                        {(isKskExpired || isAttpExpired) && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                            <ShieldAlert size={11} /> Chặn phân ca
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center">
                        {staff.is_standalone_approved ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700">
                            <ShieldCheck size={13} /> Đạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                            Chưa duyệt
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-center">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                            <CheckCircle size={12} /> Đang làm
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                            Đã nghỉ
                          </span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(staff)}
                              className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-amber-600 hover:bg-amber-100 rounded transition"
                              title="Sửa hồ sơ"
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteStaff(staff.employee_id, staff.full_name)}
                              className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-red-600 hover:bg-red-100 rounded transition"
                              title="Xóa nhân sự"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM / SỬA NHÂN SỰ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-center p-4 border-b bg-slate-900 text-white">
              <h3 className="text-lg font-bold">
                {editingStaff ? `Sửa nhân sự · ${editingStaff.employee_id}` : 'Thêm nhân sự mới'}
              </h3>
              <p className="text-xs text-slate-300">
                {editingStaff ? 'Mã nhân viên không đổi khi sửa. Kiểm tra kỹ trước khi lưu.' : 'Điền thông tin đợt đầu, có thể sửa sau.'}
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-300 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Mã NV (employee_id) *
                  </label>
                  <input aria-label="Mã NV (employee_id)"
                    required
                    disabled={Boolean(editingStaff)}
                    placeholder="VD: HNM-001"
                    value={formData.employee_id}
                    onChange={(e) =>
                      setFormData({ ...formData, employee_id: e.target.value.toUpperCase() })
                    }
                    className="w-full border rounded-lg p-2.5 text-sm font-mono font-bold disabled:bg-slate-100 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Họ và tên *
                  </label>
                  <input aria-label="Họ và tên"
                    required
                    placeholder="VD: Nguyễn Văn A"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Bộ phận (department_id) *
                  </label>
                  <input aria-label="Bộ phận (department_id)"
                    required
                    list="hnm-dept-datalist"
                    placeholder="VD: BEP_B1, KHO, POS_T2..."
                    value={formData.department_id}
                    onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <datalist id="hnm-dept-datalist">
                    {deptOptions.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Chức danh (position_title) *
                  </label>
                  <input aria-label="Chức danh (position_title)"
                    required
                    placeholder="VD: Bếp chính, Phụ bếp, Thu ngân..."
                    value={formData.position_title}
                    onChange={(e) => setFormData({ ...formData, position_title: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Loại hợp đồng *
                  </label>
                  <select aria-label="Loại hợp đồng"
                    value={formData.contract_type}
                    onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {CONTRACT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Trạng thái
                  </label>
                  <select aria-label="Trạng thái"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full border rounded-lg p-2.5 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ACTIVE">Đang làm việc (ACTIVE)</option>
                    <option value="INACTIVE">Đã nghỉ (INACTIVE)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Hạn Khám sức khỏe (KSK) *
                  </label>
                  <input aria-label="Hạn Khám sức khỏe (KSK)"
                    type="date"
                    required
                    value={formData.health_cert_expiry_date}
                    onChange={(e) =>
                      setFormData({ ...formData, health_cert_expiry_date: e.target.value })
                    }
                    className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Hạn chứng chỉ ATTP *
                  </label>
                  <input aria-label="Hạn chứng chỉ ATTP"
                    type="date"
                    required
                    value={formData.food_safety_cert_expiry_date}
                    onChange={(e) =>
                      setFormData({ ...formData, food_safety_cert_expiry_date: e.target.value })
                    }
                    className="w-full border rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2 pt-1">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.is_standalone_approved)}
                      onChange={(e) =>
                        setFormData({ ...formData, is_standalone_approved: e.target.checked })
                      }
                      className="w-4 h-4 accent-emerald-600"
                    />
                    <span className="text-sm font-bold text-emerald-900">
                      Đã duyệt đào tạo ĐT.01 (Đủ điều kiện làm việc độc lập &amp; xếp ca)
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="max-md:min-h-11 px-5 py-2 border rounded-lg hover:bg-slate-50 font-medium text-sm"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="max-md:min-h-11 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? 'Đang lưu...' : 'Lưu Hồ sơ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}