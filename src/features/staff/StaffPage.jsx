// src/features/staff/StaffPage.jsx
import { useState, useMemo, useEffect } from 'react';
import { 
  Plus, Edit, Trash2, Search, Users, X, 
  CheckCircle, Clock, CreditCard, ChevronDown, User, RefreshCw,
  UserCircle, Wallet, Calculator, Loader2, ShieldAlert, Fingerprint
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency, calculatePayroll } from '../../utils/payroll';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const DateInput = ({ value, onChange }) => {
  const parts = value ? value.split('-') : ['', '', ''];
  const year = parts[0] || '', month = parts[1] || '', day = parts[2] || '';

  const handlePartChange = (part, val) => {
    let newYear = year || '2000', newMonth = month || '01', newDay = day || '01';
    if (part === 'year') newYear = val;
    if (part === 'month') newMonth = val;
    if (part === 'day') newDay = val;
    onChange(`${newYear}-${newMonth}-${newDay}`);
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 70 }, (_, i) => (currentYear + 5 - i).toString());
  const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const days = Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0'));
  const selectCls = "w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none bg-white";

  return (
    <div className="flex gap-2">
      <select value={day} onChange={e => handlePartChange('day', e.target.value)} className={selectCls + " w-1/4"}><option value="">Ngày</option>{days.map(d => <option key={d} value={d}>{d}</option>)}</select>
      <select value={month} onChange={e => handlePartChange('month', e.target.value)} className={selectCls + " w-1/3"}><option value="">Tháng</option>{months.map(m => <option key={m} value={m}>{m}</option>)}</select>
      <select value={year} onChange={e => handlePartChange('year', e.target.value)} className={selectCls + " w-1/2"}><option value="">Năm</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
    </div>
  );
};

export default function StaffPage() {
  const { role, loading: authLoading } = useAuth();
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [staffData, setStaffData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]); 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState({});
  const [formTab, setFormTab] = useState('PROFILE'); 

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('employees')
        .select(`
          *,
          contracts (base_salary, is_active)
        `)
        .order('employee_code', { ascending: true });

      if (error) throw error;
      
      const formattedData = (data || []).map(emp => {
        const activeContract = emp.contracts?.find(c => c.is_active);
        return {
          ...emp,
          staff_code: emp.employee_code,
          agree_income: activeContract?.base_salary || 0,
          net_income: activeContract?.base_salary || 0,
          department: emp.department_id || 'Chưa xếp', 
          position: emp.role
        };
      });
      
      setStaffData(formattedData);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const getSortNumber = (code) => {
    if (!code) return 999999;
    const match = String(code).match(/\d+/);
    return match ? parseInt(match[0], 10) : 999999;
  };

  const getDepartments = () => ['all', ...new Set(staffData.map(s => s.department).filter(Boolean))];
  
  const handleSelectAll = (e) => e.target.checked ? setSelectedIds(filteredData.map(s => s.id)) : setSelectedIds([]);
  const handleSelectOne = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const filteredData = useMemo(() => {
    let result = staffData;
    if (filterDept !== 'all') result = result.filter(s => s.department === filterDept);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(s => s.full_name?.toLowerCase().includes(q) || s.staff_code?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q));
    }
    return [...result].sort((a, b) => getSortNumber(a.staff_code) - getSortNumber(b.staff_code));
  }, [staffData, searchTerm, filterDept]);

  const totalPayroll = useMemo(() => filteredData.reduce((s, x) => s + (Number(x.net_income) || 0), 0), [filteredData]);

  const handleExportBankFile = async () => {
    const validStaff = filteredData.filter(s => s.bank_account && s.net_income > 0);
    if (!validStaff.length) return alert('Không có nhân sự nào có STK và Thực lĩnh > 0!');
    const exportData = validStaff.map((s, i) => ({
      'STT': i + 1, 'Mã NV': s.staff_code, 'Tên người nhận': s.full_name, 'Số tài khoản': s.bank_account, 'Số tiền (VND)': s.net_income
    }));
    try {
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ChuyenKhoan');
      XLSX.writeFile(wb, `Danh_Sach_Chuyen_Khoan_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) { alert('Lỗi xuất Excel: ' + e.message); }
  };

  const openCreate = () => {
    setEditingStaff(null);
    setFormData({ 
      status: 'ACTIVE', role: 'STAFF',
      agree_income: 0, work_days: 0, ot_hour_1: 0, ot_total_amount: 0, allowances: 0,
      bhxh_amount: 0, bhyt_amount: 0, bhtn_amount: 0, tax_amount: 0, net_income: 0
    });
    setFormTab('PROFILE');
    setIsModalOpen(true);
  };
  
  const openEdit = (staff) => {
    setEditingStaff(staff);
    setFormData({ ...staff });
    setFormTab('PROFILE');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    try {
      // 1. Lưu vào bảng employees
      const empPayload = {
        employee_code: formData.staff_code,
        full_name: formData.full_name,
        role: formData.role,
        status: formData.status,
        face_id_ref: formData.face_id_ref,
        health_cert_expiry: formData.health_cert_expiry || null,
        attp_cert_expiry: formData.attp_cert_expiry || null,
      };

      let empId = editingStaff?.id;

      if (editingStaff) {
        const { error } = await supabase.from('employees').update(empPayload).eq('id', empId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('employees').insert([empPayload]).select('id').single();
        if (error) throw error;
        empId = data.id;
      }

      // 2. Lưu hợp đồng (Lương cứng) - 🟢 ĐÃ SỬA LỖI TẠI ĐÂY
      if (formData.agree_income > 0) {
        // Bước 2.1: Vô hiệu hóa các hợp đồng cũ của nhân viên này
        await supabase.from('contracts').update({ is_active: false }).eq('employee_id', empId);
        
        // Bước 2.2: Tạo hợp đồng mới
        const { error: contractErr } = await supabase.from('contracts').insert({
          employee_id: empId,
          type: 'DEFINITE',
          base_salary: formData.agree_income,
          start_date: new Date().toISOString().split('T')[0],
          is_active: true
        });
        if (contractErr) throw contractErr;
      }

      toast.success("Đã lưu hồ sơ nhân sự!");
      setIsModalOpen(false);
      fetchStaff();
    } catch (err) {
      toast.error("Lỗi lưu dữ liệu: " + err.message);
    }
  };

  const deleteStaff = async (id) => {
    if (!window.confirm("Bạn có chắc muốn xóa nhân sự này?")) return;
    try {
      const { error } = await supabase.from('employees').delete().eq('id', id);
      if (error) throw error;
      toast.success("Đã xóa nhân sự!");
      fetchStaff();
    } catch (err) { toast.error("Lỗi xóa: " + err.message); }
  };

  if (authLoading || loading) {
    return (
      <div className="p-10 text-center flex flex-col items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
        <p className="text-slate-500 font-medium">Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-[1700px] mx-auto">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <Users className="text-blue-600" size={28} /> Quản lý Nhân sự & Bảng lương
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tổng quỹ lương: <span className="font-bold text-emerald-600">{formatCurrency(totalPayroll)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={fetchStaff} className="flex items-center gap-2 rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300 transition"><RefreshCw size={18} /> Tải Lại</button>
          <button onClick={handleExportBankFile} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition"><CreditCard size={18} /> Xuất File CK</button>
          <button onClick={openCreate} disabled={!isAdmin} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition"><Plus size={18} /> Thêm Nhân Sự</button>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"><Search size={18} /></span>
            <input type="text" placeholder="Tìm Mã NV / Tên / Email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500" />
          </div>
          <div className="relative">
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="appearance-none rounded-lg border border-slate-300 py-2 pl-4 pr-10 text-sm bg-white focus:border-blue-500 outline-none">
              <option value="all">Tất cả bộ phận</option>
              {getDepartments().map(d => d !== 'all' && <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#0f172a] text-white">
              <tr>
                <th className="px-4 py-3">Họ Tên / Mã NV</th>
                <th className="px-4 py-3">Bộ phận</th>
                <th className="px-4 py-3 text-center">Sức khỏe / ATTP</th>
                <th className="px-4 py-3 text-right">Lương HĐ</th>
                <th className="px-4 py-3 text-center">FaceID</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
                <th className="px-4 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr><td colSpan="7" className="p-10 text-center text-slate-500 font-medium">Chưa có dữ liệu nhân sự.</td></tr>
              ) : filteredData.map(staff => {
                const isKskExpired = staff.health_cert_expiry && new Date(staff.health_cert_expiry) < new Date();
                const isAttpExpired = staff.attp_cert_expiry && new Date(staff.attp_cert_expiry) < new Date();
                
                return (
                  <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                          {staff.full_name?.charAt(0) || <User size={16} />}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{staff.full_name || 'Chưa có tên'}</p>
                          <p className="text-xs text-slate-500 uppercase">{staff.staff_code || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{staff.department || '—'}</td>
                    
                    {/* Cột cảnh báo chứng chỉ */}
                    <td className="px-4 py-3 text-center">
                      {isKskExpired || isAttpExpired ? (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700" title="Chứng chỉ đã hết hạn! Không được xếp ca.">
                          <ShieldAlert size={12}/> Hết hạn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700">
                          <CheckCircle size={12}/> Hợp lệ
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatCurrency(staff.agree_income)}</td>
                    <td className="px-4 py-3 text-center text-slate-500 font-mono text-xs">{staff.face_id_ref || '—'}</td>
                    
                    <td className="px-4 py-3 text-center">
                      {staff.status === 'ACTIVE' && <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">Đang làm</span>}
                      {staff.status === 'INACTIVE' && <span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">Đã nghỉ</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => openEdit(staff)} className="p-1.5 text-amber-500 hover:bg-amber-100 rounded transition"><Edit size={18} /></button>
                        <button onClick={() => deleteStaff(staff.id)} className="p-1.5 text-red-500 hover:bg-red-100 rounded transition"><Trash2 size={18} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-5xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingStaff ? 'Sửa Nhân Sự' : 'Thêm Nhân Sự Mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-red-500 transition"><X size={20} /></button>
            </div>

            <div className="flex border-b bg-white">
              <button type="button" onClick={() => setFormTab('PROFILE')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PROFILE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}><UserCircle size={16}/> Hồ sơ nhân sự</button>
              <button type="button" onClick={() => setFormTab('PAYROLL')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PAYROLL' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500'}`}><Wallet size={16}/> Bảng lương & BH</button>
            </div>

            <form onSubmit={handleFormSubmit} className="overflow-y-auto flex-1">
              {formTab === 'PROFILE' && (
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Mã NV (*)</label><input required placeholder="VD: TEST_01" value={formData.staff_code || ''} onChange={e => setFormData({...formData, staff_code: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Họ và tên (*)</label><input required placeholder="VD: Nguyễn Văn Test" value={formData.full_name || ''} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Chức vụ</label><input placeholder="Bếp trưởng" value={formData.position || ''} onChange={e => setFormData({...formData, position: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Khoa phòng</label><input placeholder="Bộ phận Bếp" value={formData.department || ''} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    
                    <div><label className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1"><Fingerprint size={12}/> Mã FaceID (Máy chấm công)</label><input placeholder="VD: 1001" value={formData.face_id_ref || ''} onChange={e => setFormData({...formData, face_id_ref: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Phân quyền</label>
                      <select value={formData.role || 'STAFF'} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                        <option value="STAFF">Nhân viên</option>
                        <option value="MANAGER">Quản lý</option>
                        <option value="ADMIN">Quản trị viên</option>
                        <option value="CHEF">Bếp</option>
                        <option value="QA">QA/QC</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Hạn Khám sức khỏe (KSK)</label>
                      <DateInput value={formData.health_cert_expiry || ''} onChange={val => setFormData({...formData, health_cert_expiry: val})} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Hạn chứng chỉ ATTP</label>
                      <DateInput value={formData.attp_cert_expiry || ''} onChange={val => setFormData({...formData, attp_cert_expiry: val})} />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
                      <select value={formData.status || 'ACTIVE'} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                        <option value="ACTIVE">Đang làm việc</option>
                        <option value="INACTIVE">Đã nghỉ</option>
                        <option value="PROBATION">Thử việc</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {formTab === 'PAYROLL' && (
                <div className="p-6 space-y-5">
                  <div className="bg-blue-50 text-blue-800 text-sm p-3 rounded-lg flex items-center gap-2 mb-4 border border-blue-200">
                    <Calculator size={18} />
                    <span>Hệ thống tự động tính BHXH, BHYT, BHTN khi nhập Lương HĐ. Thực lĩnh sẽ tự động cập nhật.</span>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-blue-600 mb-3 border-b pb-1">Thu nhập cơ bản (Từ Hợp đồng)</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Lương HĐ (Gross)</label>
                        <input type="number" placeholder="VD: 15000000" value={formData.agree_income || ''} onChange={e => setFormData(prev => calculatePayroll(prev, 'agree_income', e.target.value))} className="w-full border rounded-lg p-2 text-sm text-blue-700 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Phụ cấp</label>
                        <input type="number" placeholder="VD: 300000" value={formData.allowances || ''} onChange={e => setFormData(prev => calculatePayroll(prev, 'allowances', e.target.value))} className="w-full border rounded-lg p-2 text-sm text-amber-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-semibold text-red-600 mb-3 border-b pb-1">Khấu trừ Bảo hiểm & Thuế (Tự động)</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHXH (8%)</label>
                        <input type="number" value={formData.bhxh_amount || ''} readOnly className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHYT (1.5%)</label>
                        <input type="number" value={formData.bhyt_amount || ''} readOnly className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHTN (1%)</label>
                        <input type="number" value={formData.bhtn_amount || ''} readOnly className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Thuế TNCN</label>
                        <input type="number" value={formData.tax_amount || ''} readOnly className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 outline-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <label className="block text-sm font-bold text-emerald-700 mb-1">THỰC LĨNH (Net) <span className="text-xs font-normal text-emerald-600">(Tự động tính)</span></label>
                    <input type="number" readOnly value={formData.net_income || ''} className="w-full border-2 border-emerald-500 rounded-lg p-3 text-2xl font-bold text-emerald-600 bg-emerald-50 outline-none cursor-not-allowed" />
                  </div>
                </div>
              )}

              <div className="p-4 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 border rounded-lg hover:bg-slate-50 font-medium transition">Hủy bỏ</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition">Lưu Dữ Liệu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}