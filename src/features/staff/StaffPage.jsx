import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, UserPlus, Search, Filter, Shield, Phone, Edit, Trash2, X, Save, Hash, Calendar, 
  Eye, RefreshCw, Briefcase, Sparkles, UploadCloud, FileText, Printer, AlertTriangle, 
  History, Wallet, ShieldAlert, CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code';
import { format, differenceInDays, parseISO } from 'date-fns';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// Các hằng số (Roles, Departments, Dictionary) giữ nguyên như cũ
const ROLES = {
  admin: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  manager: { label: 'Quản lý chung', color: 'bg-orange-100 text-orange-700' },
  chef: { label: 'Bếp trưởng', color: 'bg-amber-100 text-amber-700' },
  cashier: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  warehouse: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
  accountant: { label: 'Kế toán', color: 'bg-purple-100 text-purple-700' },
  viewer: { label: 'Nhân viên', color: 'bg-slate-100 text-slate-700' },
};

const DEPARTMENTS = [
  'Ban Giám Đốc', 'Bộ phận Bếp', 'Tổ Rửa', 'Bộ phận Kho', 'Quầy Thu Ngân', 'Tổ Vệ Sinh', 'Phòng Kế Toán', 'Tổ Vận Chuyển', 'Tổ Chia Suất', 'Phòng IT'
];

// (Rút gọn JOB_DICTIONARY để code gọn hơn, bạn có thể copy lại mảng 51 vị trí từ lần trước vào đây)
const JOB_DICTIONARY = {
  'Bếp trưởng': { dept: 'Bộ phận Bếp', role: 'chef' }, 'Thu Ngân': { dept: 'Quầy Thu Ngân', role: 'cashier' }, 'Tổng Quản lý': { dept: 'Ban Giám Đốc', role: 'manager' },
};

const EMPTY_FORM = {
  employee_code: '', full_name: '', phone: '', department: 'Bộ phận Bếp', job_title: '',
  role_code: 'chef', status: 'Active', join_date: new Date().toISOString().split('T')[0],
  base_salary: 6000000, notes: '', bank_account: '', bank_name: '', 
  emergency_contact_name: '', emergency_contact_phone: '', vsattp_expiry_date: '', health_check_expiry_date: ''
};

export default function StaffPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [staffList, setStaffList] = useState([]);
  const [jobRolesList, setJobRolesList] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false); // 🟢 State kiểm tra quyền Admin
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  
  // Modal States
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  
  // Profile Detail States
  const [viewProfile, setViewProfile] = useState(null);
  const [profileTab, setProfileTab] = useState('info'); // 'info' | 'docs' | 'history'
  const [profileDocs, setProfileDocs] = useState([]);
  const [profileLogs, setProfileLogs] = useState([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docType, setDocType] = useState('CCCD');

  // ==========================================
  // FETCH DATA & CHECK ADMIN
  // ==========================================
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Kiểm tra quyền
      const { data: roleData } = await supabase.from('user_roles').select('role').eq('id', (await supabase.auth.getUser()).data.user?.id).single();
      setIsAdmin(roleData?.role === 'ADMIN');

      // 2. Lấy nhân viên & bậc lương
      const { data: staffData, error: staffErr } = await supabase.from('hnm_staff_profiles').select('*').order('created_at', { ascending: false });
      if (staffErr) throw staffErr;
      setStaffList(staffData || []);

      const { data: scalesData } = await supabase.from('hnm_salary_scales').select('job_title, base_salary');
      setJobRolesList(scalesData || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ==========================================
  // XỬ LÝ FORM (CHỈ ADMIN)
  // ==========================================
  const handleSave = async () => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền thực hiện!');
    if (!form.employee_code || !form.full_name) return toast.error('Vui lòng nhập Mã NV và Họ tên!');
    
    setSaving(true);
    try {
      const payload = { ...form, base_salary: Number(form.base_salary) || 0 };
      
      // Ghi log nếu là cập nhật
      if (editingId) {
        const oldStaff = staffList.find(s => s.id === editingId);
        if (oldStaff.base_salary !== payload.base_salary) {
          await supabase.from('hnm_staff_audit_logs').insert([{
            staff_id: editingId, action_type: 'SALARY_CHANGE',
            description: `Cập nhật lương từ ${oldStaff.base_salary} thành ${payload.base_salary}`
          }]);
        }
        await supabase.from('hnm_staff_profiles').update(payload).eq('id', editingId);
      } else {
        payload.id = crypto.randomUUID();
        await supabase.from('hnm_staff_profiles').insert([payload]);
      }
      
      toast.success('Lưu hồ sơ thành công!');
      setShowFormModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền thực hiện!');
    try {
      await supabase.from('hnm_staff_profiles').update({ status: 'Inactive' }).eq('id', deleteTarget.id);
      toast.success(`Đã chuyển "${deleteTarget.full_name}" sang trạng thái nghỉ việc.`);
      setDeleteTarget(null);
      fetchData();
    } catch (err) { toast.error(err.message); }
  };

  // ==========================================
  // XỬ LÝ HỒ SƠ CHI TIẾT (DOCS & LOGS)
  // ==========================================
  const openProfile = async (staff) => {
    setViewProfile(staff);
    setProfileTab('info');
    
    // Fetch Docs
    const { data: docs } = await supabase.from('hnm_staff_documents').select('*').eq('staff_id', staff.id).order('uploaded_at', { ascending: false });
    setProfileDocs(docs || []);

    // Fetch Logs
    const { data: logs } = await supabase.from('hnm_staff_audit_logs').select('*').eq('staff_id', staff.id).order('created_at', { ascending: false });
    setProfileLogs(logs || []);
  };

  const handleUploadDoc = async (e) => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền upload!');
    const file = e.target.files[0];
    if (!file) return;

    setUploadingDoc(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${viewProfile.id}_${docType}_${Date.now()}.${fileExt}`;
      
      // Upload lên Storage
      const { error: uploadErr } = await supabase.storage.from('staff_documents').upload(fileName, file);
      if (uploadErr) throw uploadErr;

      // Lấy link
      const { data: urlData } = supabase.storage.from('staff_documents').getPublicUrl(fileName);

      // Lưu vào Database
      await supabase.from('hnm_staff_documents').insert([{
        staff_id: viewProfile.id, doc_name: file.name, doc_type: docType, file_url: urlData.publicUrl
      }]);

      toast.success("Upload tài liệu thành công!");
      openProfile(viewProfile); // Reload lại list
    } catch (err) {
      toast.error("Lỗi upload: " + err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  // ==========================================
  // KIỂM TRA HẠN CHỨNG CHỈ
  // ==========================================
  const checkExpiry = (dateStr) => {
    if (!dateStr) return null;
    const days = differenceInDays(parseISO(dateStr), new Date());
    if (days < 0) return { label: 'Đã hết hạn', color: 'text-rose-600 bg-rose-100 border-rose-200' };
    if (days <= 30) return { label: `Còn ${days} ngày`, color: 'text-amber-600 bg-amber-100 border-amber-200' };
    return { label: 'Còn hạn', color: 'text-emerald-600 bg-emerald-100 border-emerald-200' };
  };

  const stats = useMemo(() => ({
    total: staffList.length,
    active: staffList.filter(s => s.status === 'Active').length,
    totalSalary: staffList.filter(s => s.status === 'Active').reduce((sum, s) => sum + Number(s.base_salary || 0), 0)
  }), [staffList]);

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Hồ sơ nhân viên, tài liệu, chứng chỉ và lịch sử biến động</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowFormModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
              <UserPlus className="w-4 h-4" /> Thêm Nhân sự
            </button>
          )}
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500"><div className="text-sm font-semibold text-slate-500 mb-1">TỔNG NHÂN SỰ</div><div className="text-2xl font-bold text-blue-600">{stats.total}</div></div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500"><div className="text-sm font-semibold text-slate-500 mb-1">ĐANG LÀM VIỆC</div><div className="text-2xl font-bold text-emerald-600">{stats.active}</div></div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500"><div className="text-sm font-semibold text-slate-500 mb-1">QUỸ LƯƠNG</div><div className="text-2xl font-bold text-amber-600">{formatVND(stats.totalSalary)}</div></div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold">Mã NV / Họ Tên</th>
                <th className="px-6 py-4 font-semibold">Chức danh</th>
                <th className="px-6 py-4 font-semibold text-right">Lương CB</th>
                <th className="px-6 py-4 font-semibold text-center">Hạn VSATTP</th>
                <th className="px-6 py-4 font-semibold text-center">Trạng thái</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staffList.map((staff) => {
                const expiry = checkExpiry(staff.vsattp_expiry_date);
                return (
                  <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-slate-800">{staff.full_name}</div>
                      <div className="text-xs text-slate-500 font-mono">{staff.employee_code}</div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700">{staff.job_title}</td>
                    <td className="px-6 py-4 text-right font-medium">{formatVND(staff.base_salary || 0)}</td>
                    <td className="px-6 py-4 text-center">
                      {expiry ? (
                        <span className={`px-2 py-1 rounded text-xs font-bold border ${expiry.color}`}>{expiry.label}</span>
                      ) : <span className="text-slate-400 italic text-xs">Chưa cập nhật</span>}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${staff.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {staff.status === 'Active' ? 'Đang làm' : 'Đã nghỉ'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openProfile(staff)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg" title="Xem hồ sơ"><Eye className="w-4 h-4" /></button>
                        {isAdmin && (
                          <>
                            <button onClick={() => { setForm({...staff}); setEditingId(staff.id); setShowFormModal(true); }} className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg" title="Sửa"><Edit className="w-4 h-4" /></button>
                            <button onClick={() => setDeleteTarget(staff)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Cho nghỉ"><Trash2 className="w-4 h-4" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA (FULL FIELDS) */}
      {showFormModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg">{editingId ? 'Sửa Hồ Sơ' : 'Thêm Nhân Sự Mới'}</h3>
              <button onClick={() => setShowFormModal(false)}><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Thông tin cơ bản */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="block text-xs font-bold mb-1">Mã NV *</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.employee_code} onChange={e => setForm({...form, employee_code: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">Họ Tên *</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">Số điện thoại</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                <div><label className="block text-xs font-bold mb-1">Chức danh</label>
                  <select className="w-full px-3 py-2 border rounded-lg" value={form.job_title} onChange={e => setForm({...form, job_title: e.target.value})}>
                    {jobRolesList.map(j => <option key={j.job_title} value={j.job_title}>{j.job_title}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs font-bold mb-1">Lương CB</label><input type="number" className="w-full px-3 py-2 border rounded-lg" value={form.base_salary} onChange={e => setForm({...form, base_salary: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">Trạng thái</label>
                  <select className="w-full px-3 py-2 border rounded-lg" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="Active">Đang làm</option><option value="Inactive">Đã nghỉ</option>
                  </select>
                </div>
              </div>

              {/* Ngân hàng & Liên hệ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                <div><label className="block text-xs font-bold mb-1">Số tài khoản</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.bank_account || ''} onChange={e => setForm({...form, bank_account: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">Ngân hàng</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.bank_name || ''} onChange={e => setForm({...form, bank_name: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">Người liên hệ khẩn cấp</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.emergency_contact_name || ''} onChange={e => setForm({...form, emergency_contact_name: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1">SĐT khẩn cấp</label><input type="text" className="w-full px-3 py-2 border rounded-lg" value={form.emergency_contact_phone || ''} onChange={e => setForm({...form, emergency_contact_phone: e.target.value})} /></div>
              </div>

              {/* Chứng chỉ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4 bg-amber-50 p-4 rounded-lg border border-amber-200">
                <div><label className="block text-xs font-bold mb-1 text-amber-800">Ngày hết hạn VSATTP</label><input type="date" className="w-full px-3 py-2 border border-amber-300 rounded-lg" value={form.vsattp_expiry_date || ''} onChange={e => setForm({...form, vsattp_expiry_date: e.target.value})} /></div>
                <div><label className="block text-xs font-bold mb-1 text-amber-800">Ngày hết hạn Khám sức khỏe</label><input type="date" className="w-full px-3 py-2 border border-amber-300 rounded-lg" value={form.health_check_expiry_date || ''} onChange={e => setForm({...form, health_check_expiry_date: e.target.value})} /></div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowFormModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">{saving ? 'Đang lưu...' : 'Lưu Hồ Sơ'}</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT HỒ SƠ (TABS: INFO / DOCS / HISTORY) */}
      {viewProfile && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header Modal */}
            <div className="bg-slate-800 px-6 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-blue-400"/> Hồ Sơ Nhân Sự</h3>
              <button onClick={() => setViewProfile(null)}><X className="w-5 h-5"/></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50">
              <button onClick={() => setProfileTab('info')} className={`px-6 py-3 font-semibold text-sm ${profileTab === 'info' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>Thông tin</button>
              <button onClick={() => setProfileTab('docs')} className={`px-6 py-3 font-semibold text-sm ${profileTab === 'docs' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>Tài liệu đính kèm</button>
              <button onClick={() => setProfileTab('history')} className={`px-6 py-3 font-semibold text-sm ${profileTab === 'history' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500'}`}>Lịch sử biến động</button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: INFO & QR */}
              {profileTab === 'info' && (
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="flex-1 space-y-3 text-sm">
                    <h2 className="text-2xl font-bold text-slate-800">{viewProfile.full_name} <span className="text-sm font-normal text-slate-500 font-mono">({viewProfile.employee_code})</span></h2>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="text-slate-500">Chức danh:</span> <span className="font-semibold">{viewProfile.job_title}</span></div>
                      <div><span className="text-slate-500">Bộ phận:</span> <span className="font-semibold">{viewProfile.department}</span></div>
                      <div><span className="text-slate-500">SĐT:</span> <span className="font-semibold">{viewProfile.phone}</span></div>
                      <div><span className="text-slate-500">Ngân hàng:</span> <span className="font-semibold">{viewProfile.bank_name} - {viewProfile.bank_account}</span></div>
                      <div className="col-span-2"><span className="text-slate-500">Liên hệ khẩn cấp:</span> <span className="font-semibold text-rose-600">{viewProfile.emergency_contact_name} ({viewProfile.emergency_contact_phone})</span></div>
                    </div>
                  </div>
                  
                  {/* QR CODE CARD */}
                  <div className="w-48 bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col items-center text-center">
                    <QRCode value={viewProfile.employee_code} size={120} />
                    <div className="mt-2 font-bold text-slate-800 text-xs mt-3">{viewProfile.full_name}</div>
                    <div className="text-[10px] text-slate-500">Quét mã để chấm công</div>
                    <button onClick={() => window.print()} className="mt-3 w-full py-1.5 bg-slate-800 text-white rounded text-xs font-bold flex items-center justify-center gap-1"><Printer className="w-3 h-3"/> In Thẻ</button>
                  </div>
                </div>
              )}

              {/* TAB 2: DOCUMENTS */}
              {profileTab === 'docs' && (
                <div className="space-y-4">
                  {isAdmin && (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-4">
                      <select className="px-3 py-2 border rounded-lg bg-white" value={docType} onChange={e => setDocType(e.target.value)}>
                        <option value="CCCD">Căn cước công dân</option>
                        <option value="VSATTP">Chứng chỉ VSATTP</option>
                        <option value="HOP_DONG">Hợp đồng lao động</option>
                        <option value="KHAC">Tài liệu khác</option>
                      </select>
                      <input type="file" ref={fileInputRef} onChange={handleUploadDoc} className="hidden" />
                      <button onClick={() => fileInputRef.current?.click()} disabled={uploadingDoc} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold flex items-center gap-2">
                        {uploadingDoc ? <RefreshCw className="w-4 h-4 animate-spin"/> : <UploadCloud className="w-4 h-4"/>} Tải file lên
                      </button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {profileDocs.length === 0 ? <p className="text-slate-500 italic">Chưa có tài liệu nào.</p> : profileDocs.map(doc => (
                      <a key={doc.id} href={doc.file_url} target="_blank" rel="noreferrer" className="p-3 bg-white border border-slate-200 rounded-lg flex items-center gap-3 hover:shadow-md transition">
                        <FileText className="w-8 h-8 text-blue-500" />
                        <div className="flex-1 overflow-hidden">
                          <div className="font-bold text-sm text-slate-800 truncate">{doc.doc_name}</div>
                          <div className="text-xs text-slate-500">{doc.doc_type} • {format(parseISO(doc.uploaded_at), 'dd/MM/yyyy')}</div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: HISTORY */}
              {profileTab === 'history' && (
                <div className="space-y-4">
                  {profileLogs.length === 0 ? <p className="text-slate-500 italic">Chưa có lịch sử biến động.</p> : (
                    <div className="relative border-l-2 border-slate-200 ml-3 space-y-6">
                      {profileLogs.map(log => (
                        <div key={log.id} className="relative pl-6">
                          <div className="absolute -left-[9px] top-1 w-4 h-4 bg-blue-500 rounded-full border-4 border-white"></div>
                          <div className="text-xs text-slate-500 mb-1">{format(parseISO(log.created_at), 'dd/MM/yyyy HH:mm')}</div>
                          <div className="font-semibold text-slate-800">{log.description}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA MỀM */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 text-center max-w-sm w-full">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg mb-2">Cho nhân viên nghỉ việc?</h3>
            <p className="text-sm text-slate-600 mb-6">Chuyển trạng thái <strong>{deleteTarget.full_name}</strong> sang "Đã nghỉ"? (Dữ liệu cũ được giữ nguyên)</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleDelete} className="flex-1 py-2 bg-amber-600 text-white rounded-lg font-bold">Xác nhận</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}