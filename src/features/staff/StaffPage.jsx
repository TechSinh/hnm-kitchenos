import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, UserPlus, Search, Filter, Shield, Phone, 
  Edit, Trash2, X, Save, Hash, Calendar, CheckCircle2, 
  XCircle, AlertCircle, Clock, Banknote, Eye, RefreshCw, Briefcase
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const ROLES = {
  admin: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  manager: { label: 'Quản lý chung', color: 'bg-orange-100 text-orange-700' },
  chef: { label: 'Bếp trưởng', color: 'bg-amber-100 text-amber-700' },
  cashier: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  warehouse: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
  accountant: { label: 'Kế toán', color: 'bg-purple-100 text-purple-700' },
};

const DEPARTMENTS = [
  'Ban Giám Đốc', 'Bộ phận Bếp', 'Tổ Rửa', 'Bộ phận Kho', 'Quầy Thu Ngân', 'Tổ Vệ Sinh', 'Phòng Kế Toán'
];

const JOB_ROLES = [
  { title: 'Quản trị viên', dept: 'Ban Giám Đốc', role: 'admin' },
  { title: 'Giám đốc', dept: 'Ban Giám Đốc', role: 'manager' },
  { title: 'Quản lý chung', dept: 'Ban Giám Đốc', role: 'manager' },
  { title: 'Bếp trưởng', dept: 'Bộ phận Bếp', role: 'chef' },
  { title: 'Đầu bếp', dept: 'Bộ phận Bếp', role: 'chef' },
  { title: 'Phụ bếp', dept: 'Bộ phận Bếp', role: 'chef' },
  { title: 'Tổ trưởng tổ rửa', dept: 'Tổ Rửa', role: 'chef' },
  { title: 'Nhân viên rửa', dept: 'Tổ Rửa', role: 'chef' },
  { title: 'Thủ kho', dept: 'Bộ phận Kho', role: 'warehouse' },
  { title: 'Nhân viên kho', dept: 'Bộ phận Kho', role: 'warehouse' },
  { title: 'Thu ngân', dept: 'Quầy Thu Ngân', role: 'cashier' },
  { title: 'Nhân viên vệ sinh', dept: 'Tổ Vệ Sinh', role: 'chef' },
  { title: 'Kế toán', dept: 'Phòng Kế Toán', role: 'accountant' },
];

const EMPTY_FORM = {
  employee_code: '', full_name: '', phone: '',
  department: 'Bộ phận Bếp', job_title: 'Đầu bếp',
  role_code: 'chef', status: 'Active',
  join_date: new Date().toISOString().split('T')[0],
  base_salary: 6000000, notes: ''
};

export default function StaffPage() {
  const navigate = useNavigate();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewProfile, setViewProfile] = useState(null); // State cho Modal Xem chi tiết

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_staff_profiles')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setStaffList(data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  // ==========================================
  // XỬ LÝ FORM
  // ==========================================
  const handleJobTitleChange = (e) => {
    const title = e.target.value;
    const matched = JOB_ROLES.find(j => j.title === title);
    setForm(prev => ({
      ...prev,
      job_title: title,
      department: matched ? matched.dept : prev.department,
      role_code: matched ? matched.role : prev.role_code
    }));
  };

  const handleSave = async () => {
    if (!form.employee_code || !form.full_name) {
      return toast.error('Vui lòng nhập Mã NV và Họ tên!');
    }
    
    setSaving(true);
    try {
      const payload = { ...form, base_salary: Number(form.base_salary) || 0 };

      if (editingId) {
        const { error } = await supabase.from('hnm_staff_profiles').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Cập nhật thành công!');
      } else {
        payload.id = crypto.randomUUID();
        const { error } = await supabase.from('hnm_staff_profiles').insert([payload]);
        if (error) {
          if (error.code === '23505' || error.message.includes('duplicate key')) {
            throw new Error(`Mã nhân viên "${form.employee_code}" đã tồn tại!`);
          }
          throw error;
        }
        toast.success('Thêm nhân sự thành công!');
      }
      setShowModal(false);
      fetchStaff();
    } catch (err) {
      toast.error(err.message || "Lỗi khi lưu.");
    } finally {
      setSaving(false);
    }
  };

  // Xóa mềm: Chuyển trạng thái sang Inactive thay vì xóa vĩnh viễn
  const handleSoftDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { error } = await supabase
        .from('hnm_staff_profiles')
        .update({ status: 'Inactive' })
        .eq('id', deleteTarget.id);
      
      if (error) throw error;
      toast.success(`Đã chuyển trạng thái "${deleteTarget.full_name}" thành Đã nghỉ việc.`);
      setDeleteTarget(null);
      fetchStaff();
    } catch (err) {
      toast.error("Lỗi cập nhật: " + err.message);
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await supabase.from('hnm_staff_profiles').update({ status: newStatus }).eq('id', user.id);
      setStaffList(prev => prev.map(s => s.id === user.id ? { ...s, status: newStatus } : s));
    } catch (err) {
      toast.error('Lỗi cập nhật trạng thái');
    }
  };

  // ==========================================
  // TÍNH TOÁN & LỌC
  // ==========================================
  const stats = useMemo(() => {
    return {
      total: staffList.length,
      active: staffList.filter(s => s.status === 'Active').length,
      inactive: staffList.filter(s => s.status !== 'Active').length,
      totalSalary: staffList.filter(s => s.status === 'Active').reduce((sum, s) => sum + Number(s.base_salary || 0), 0)
    };
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    return staffList.filter(s => {
      const matchSearch = 
        s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.employee_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.phone?.includes(searchTerm);
      const matchDept = filterDept === 'ALL' || s.department === filterDept;
      return matchSearch && matchDept;
    });
  }, [staffList, searchTerm, filterDept]);

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER & LINKS */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Danh sách nhân viên, phân quyền và mức lương cơ bản</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/schedule')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Calendar className="w-4 h-4 text-indigo-600" /> Lịch trực
          </button>
          <button onClick={() => navigate('/attendance')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Clock className="w-4 h-4 text-emerald-600" /> Chấm công
          </button>
          <button onClick={() => navigate('/payroll')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Banknote className="w-4 h-4 text-amber-600" /> Tính lương
          </button>
          
          <button 
            onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} 
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors ml-0 xl:ml-2"
          >
            <UserPlus className="w-4 h-4" /> Thêm Nhân sự
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">TỔNG NHÂN SỰ</div>
          <div className="text-2xl font-bold text-blue-600">{stats.total} <span className="text-sm font-normal text-slate-500">người</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">ĐANG LÀM VIỆC</div>
          <div className="text-2xl font-bold text-emerald-600">{stats.active} <span className="text-sm font-normal text-slate-500">người</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-rose-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">ĐÃ NGHỈ VIỆC</div>
          <div className="text-2xl font-bold text-rose-600">{stats.inactive} <span className="text-sm font-normal text-slate-500">người</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">QUỸ LƯƠNG CƠ BẢN</div>
          <div className="text-2xl font-bold text-amber-600">{formatVND(stats.totalSalary)}</div>
        </div>
      </div>

      {/* FILTERS */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo Tên, Mã NV, SĐT..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="relative w-full md:w-64">
          <Filter className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white appearance-none font-medium"
          >
            <option value="ALL">Tất cả bộ phận</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold">Mã NV</th>
                <th className="px-6 py-4 font-semibold">Họ và Tên</th>
                <th className="px-6 py-4 font-semibold">Bộ phận / Chức danh</th>
                <th className="px-6 py-4 font-semibold text-right">Lương CB</th>
                <th className="px-6 py-4 font-semibold">Phân quyền</th>
                <th className="px-6 py-4 font-semibold text-center">Trạng thái</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredStaff.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Không tìm thấy nhân sự nào.</td></tr>
              ) : (
                filteredStaff.map((staff) => {
                  const roleInfo = ROLES[staff.role_code] || { label: staff.role_code, color: 'bg-slate-100 text-slate-700' };
                  return (
                    <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-blue-600 font-bold">{staff.employee_code}</td>
                      <td className="px-6 py-4">
                        <div 
                          className="font-bold text-slate-800 cursor-pointer hover:text-blue-600 hover:underline"
                          onClick={() => setViewProfile(staff)}
                        >
                          {staff.full_name}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <Phone className="w-3 h-3"/> {staff.phone || 'Chưa cập nhật'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-700">{staff.job_title}</div>
                        <div className="text-xs text-slate-500">{staff.department}</div>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-700">
                        {formatVND(staff.base_salary || 0)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${roleInfo.color}`}>
                          <Shield className="w-3.5 h-3.5" /> {roleInfo.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          onClick={() => toggleStatus(staff)} 
                          className={`text-xs px-2.5 py-1 rounded-full font-bold transition-colors ${staff.status === 'Active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'}`}
                        >
                          {staff.status === 'Active' ? '● Đang làm' : '○ Đã nghỉ'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => setViewProfile(staff)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                            title="Xem hồ sơ"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => { setForm({...staff, base_salary: staff.base_salary || 6000000}); setEditingId(staff.id); setShowModal(true); }} 
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                            title="Sửa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setDeleteTarget(staff)} 
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" 
                            title="Cho nghỉ việc"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA NHÂN SỰ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Hồ Sơ Nhân Sự' : 'Thêm Nhân Sự Mới'}
              </h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5"/>
              </button>
            </div>
            
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã Nhân Viên <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <Hash className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input type="text" className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" value={form.employee_code} onChange={e => setForm({...form, employee_code: e.target.value})} placeholder="VD: NV001" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên <span className="text-red-500">*</span></label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày vào làm</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input type="date" className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" value={form.join_date} onChange={e => setForm({...form, join_date: e.target.value})} />
                  </div>
                </div>
                
                <div className="md:col-span-2 border-t pt-4 mt-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Chức danh / Vị trí <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <select className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold bg-white transition-all" value={form.job_title} onChange={handleJobTitleChange}>
                      {JOB_ROLES.map(j => <option key={j.title} value={j.title}>{j.title}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Bộ phận</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-slate-100 text-slate-600 font-medium cursor-not-allowed" value={form.department} disabled>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Quyền hệ thống</label>
                  <div className="relative">
                    <Shield className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                    <input type="text" className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg bg-slate-100 text-slate-600 font-bold cursor-not-allowed outline-none" value={ROLES[form.role_code]?.label || form.role_code} disabled />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Lương Cơ Bản (VNĐ)</label>
                  <input 
                    type="number" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-600" 
                    value={form.base_salary} 
                    onChange={e => setForm({...form, base_salary: e.target.value})} 
                    placeholder="VD: 6000000" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="Active">Đang làm việc</option>
                    <option value="Inactive">Đã nghỉ việc</option>
                  </select>
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                  <textarea className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none transition-all" rows="2" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Thông tin thêm..."></textarea>
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button onClick={() => setShowModal(false)} disabled={saving} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-100 transition-colors">Hủy bỏ</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} 
                {saving ? 'Đang lưu...' : 'Lưu Hồ Sơ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT HỒ SƠ */}
      {viewProfile && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-6 flex flex-col items-center justify-center text-white relative">
              <button onClick={() => setViewProfile(null)} className="absolute top-4 right-4 hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
              <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-2xl font-bold mb-3 shadow-lg">
                {viewProfile.full_name.charAt(0)}
              </div>
              <h2 className="text-xl font-bold">{viewProfile.full_name}</h2>
              <p className="text-sm text-slate-300 font-mono">{viewProfile.employee_code}</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Bộ phận</div>
                  <div className="font-bold text-slate-800">{viewProfile.department}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Chức danh</div>
                  <div className="font-bold text-slate-800">{viewProfile.job_title}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Số điện thoại</div>
                  <div className="font-medium text-slate-700">{viewProfile.phone || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Ngày vào làm</div>
                  <div className="font-medium text-slate-700">{new Date(viewProfile.join_date).toLocaleDateString('vi-VN')}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Lương cơ bản</div>
                  <div className="font-black text-lg text-emerald-600">{formatVND(viewProfile.base_salary || 0)}</div>
                </div>
              </div>

              {viewProfile.notes && (
                <div className="pt-4 border-t">
                  <div className="text-xs text-slate-500 font-semibold uppercase mb-1">Ghi chú</div>
                  <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">{viewProfile.notes}</div>
                </div>
              )}
              
              <button onClick={() => setViewProfile(null)} className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors mt-2">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA MỀM */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Cho nhân viên nghỉ việc?</h3>
            <p className="text-sm text-slate-600 mb-6">
              Bạn có chắc muốn chuyển trạng thái <strong>{deleteTarget.full_name}</strong> sang "Đã nghỉ"? 
              <br/><span className="text-xs text-slate-500 mt-2 block">(Dữ liệu chấm công và lương cũ vẫn sẽ được giữ lại)</span>
            </p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">Hủy</button>
              <button onClick={handleSoftDelete} className="px-4 py-2 bg-amber-600 text-white rounded-lg font-bold hover:bg-amber-700 transition-colors">Xác nhận nghỉ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}