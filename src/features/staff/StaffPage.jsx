import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../../lib/supabase'; 
import { syncStaffToProfiles } from '../../lib/staffDirectory';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Plus, Edit, Trash2, Search, Users, X, 
  CheckCircle, Clock, CreditCard, ChevronDown, User, RefreshCw,
  UserCircle, Wallet, Calculator, Loader2
} from 'lucide-react';

// 🟢 COMPONENT CHỌN NGÀY THÁNG NĂM (Giải quyết lỗi khó chọn năm)
const DateInput = ({ value, onChange }) => {
  const parts = value ? value.split('-') : ['', '', ''];
  const year = parts[0] || '';
  const month = parts[1] || '';
  const day = parts[2] || '';

  const handlePartChange = (part, val) => {
    let newYear = year || '2000'; // Mặc định năm 2000 nếu chưa chọn
    let newMonth = month || '01';
    let newDay = day || '01';
    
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
      <select value={day} onChange={e => handlePartChange('day', e.target.value)} className={selectCls + " w-1/4"}>
        <option value="">Ngày</option>
        {days.map(d => <option key={d} value={d}>{d}</option>)}
      </select>
      <select value={month} onChange={e => handlePartChange('month', e.target.value)} className={selectCls + " w-1/3"}>
        <option value="">Tháng</option>
        {months.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <select value={year} onChange={e => handlePartChange('year', e.target.value)} className={selectCls + " w-1/2"}>
        <option value="">Năm</option>
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
    </div>
  );
};

export default function StaffPage() {
  // 🟢 Đã xóa useNavigate vì không dùng tới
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
        .from('staff').select('*').order('staff_code', { ascending: true });
        
      if (error) throw error;
      setStaffData(data || []);
      syncStaffToProfiles(data || []).catch(syncError => console.error('Lỗi đồng bộ:', syncError));
    } catch (error) {
      alert('Không thể tải danh sách nhân sự: ' + error.message);
    } finally {
      setSelectedIds([]); 
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const formatCurrency = (amount) => {
    if (!amount || isNaN(amount)) return '—';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getSortNumber = (code) => {
    if (!code) return 999999;
    const match = String(code).match(/\d+/);
    return match ? parseInt(match[0], 10) : 999999;
  };

  const getDepartments = () => ['all', ...new Set(staffData.map(s => s.department || s.position).filter(Boolean))];

  const handleSelectAll = (e) => e.target.checked ? setSelectedIds(filteredData.map(s => s.id)) : setSelectedIds([]);
  const handleSelectOne = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa nhân sự này?')) return;
    const staff = staffData.find(i => i.id === id);
    const { error } = await supabase.from('staff').delete().eq('id', id);
    if (error) return alert('Lỗi: ' + error.message);
    if (staff?.staff_code) {
      try { await syncStaffToProfiles([{ ...staff, status: 'inactive' }]); } 
      catch (err) { console.error('Lỗi cập nhật trạng thái:', err); }
    }
    fetchStaff();
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Xóa ${selectedIds.length} nhân sự?`)) return;
    const deleted = staffData.filter(s => selectedIds.includes(s.id));
    const { error } = await supabase.from('staff').delete().in('id', selectedIds);
    if (error) return alert('Lỗi: ' + error.message);
    try { await syncStaffToProfiles(deleted.map(s => ({ ...s, status: 'inactive' }))); } 
    catch (err) { console.error('Lỗi cập nhật trạng thái:', err); }
    fetchStaff();
  };

  const handleBulkMarkPaid = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Đánh dấu ĐÃ THANH TOÁN cho ${selectedIds.length} nhân sự?`)) return;
    const { error } = await supabase.from('staff').update({ payment_status: 'paid' }).in('id', selectedIds);
    if (error) alert('Lỗi: ' + error.message);
    else { alert('Đã cập nhật!'); fetchStaff(); }
  };

  const handleExportBankFile = async () => {
    const validStaff = filteredData.filter(s => s.bank_account && s.net_income > 0);
    if (!validStaff.length) return alert('Không có nhân sự nào có STK và Thực lĩnh > 0!');
    const exportData = validStaff.map((s, i) => ({
      'STT': i + 1, 'Mã NV': s.staff_code, 'Tên người nhận': s.full_name,
      'Chủ tài khoản': s.bank_owner_name || '', 'Số tài khoản': s.bank_account,
      'Ngân hàng': s.bank_name || 'Vietcombank', 'Số tiền (VND)': s.net_income,
      'Nội dung chuyển': `Thanh toan luong ${s.staff_code}`
    }));
    try {
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ChuyenKhoan');
      XLSX.writeFile(wb, `Danh_Sach_Chuyen_Khoan_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (e) { window.alert('Không thể xuất Excel: ' + e.message); }
  };

  const filteredData = useMemo(() => {
    let result = staffData;
    if (filterDept !== 'all') result = result.filter(s => (s.department || s.position) === filterDept);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(s =>
        s.full_name?.toLowerCase().includes(q) ||
        s.staff_code?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
      );
    }
    return [...result].sort((a, b) => getSortNumber(a.staff_code) - getSortNumber(b.staff_code));
  }, [staffData, searchTerm, filterDept]);

  const totalPayroll = useMemo(() => filteredData.reduce((s, x) => s + (Number(x.net_income) || 0), 0), [filteredData]);

  const openCreate = () => {
    setEditingStaff(null);
    setFormData({ 
      status: 'active', payment_status: 'pending', role: 'STAFF',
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

  const handlePayrollChange = (field, value) => {
    let newData = { ...formData, [field]: value };
    if (field === 'agree_income') {
      const base = Number(value) || 0;
      newData.bhxh_amount = Math.round(base * 0.08); 
      newData.bhyt_amount = Math.round(base * 0.015); 
      newData.bhtn_amount = Math.round(base * 0.01); 
    }
    const income = Number(newData.agree_income) || 0;
    const otAmount = Number(newData.ot_total_amount) || 0;
    const allowance = Number(newData.allowances) || 0;
    const bhxh = Number(newData.bhxh_amount) || 0;
    const bhyt = Number(newData.bhyt_amount) || 0;
    const bhtn = Number(newData.bhtn_amount) || 0;
    const tax = Number(newData.tax_amount) || 0;
    const net = income + otAmount + allowance - (bhxh + bhyt + bhtn + tax);
    newData.net_income = net > 0 ? net : 0;
    setFormData(newData);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!formData.full_name || !formData.full_name.trim()) {
      alert('Vui lòng nhập Họ và Tên ở tab "Hồ sơ nhân sự (V4)" trước khi lưu!');
      setFormTab('PROFILE');
      return;
    }

    const payload = { ...formData };
    
    const { data: saved, error } = editingStaff
      ? await supabase.from('staff').update(payload).eq('id', editingStaff.id).select()
      : await supabase.from('staff').insert([payload]).select();
      
    if (error) return alert('Lỗi lưu dữ liệu: ' + error.message);
    
    try { await syncStaffToProfiles(Array.isArray(saved) ? saved : [saved]); } 
    catch (err) { console.error('Lỗi đồng bộ hồ sơ nhân sự:', err); }
    
    setIsModalOpen(false);
    fetchStaff();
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
          <button onClick={fetchStaff} className="flex items-center gap-2 rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300 transition">
             <RefreshCw size={18} /> Tải Lại
          </button>
          <button onClick={handleExportBankFile} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition">
            <CreditCard size={18} /> Xuất File Chuyển Khoản
          </button>
          <button onClick={openCreate} disabled={!isAdmin} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition">
            <Plus size={18} /> Thêm Nhân Sự
          </button>
        </div>
      </div>

      {/* FILTER */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"><Search size={18} /></span>
            <input type="text" placeholder="Tìm Mã NV / Tên..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500" />
          </div>
          <div className="relative">
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="appearance-none rounded-lg border border-slate-300 py-2 pl-4 pr-10 text-sm bg-white focus:border-blue-500 outline-none">
              <option value="all">Tất cả bộ phận</option>
              {getDepartments().map(d => d !== 'all' && <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
        {selectedIds.length > 0 && isAdmin && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 mr-2">Đã chọn {selectedIds.length}</span>
            <button onClick={handleBulkMarkPaid} className="flex items-center gap-1.5 rounded-lg bg-green-100 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-200 transition"><CheckCircle size={16}/> Đã Thanh Toán</button>
            <button onClick={handleBulkDelete} className="flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-200 transition"><Trash2 size={16}/> Xóa</button>
          </div>
        )}
      </div>

      {/* TABLE DANH SÁCH */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#0f172a] text-white">
              <tr>
                {isAdmin && (
                  <th className="px-4 py-3 w-10 text-center">
                    <input type="checkbox" className="w-4 h-4 cursor-pointer" checked={filteredData.length > 0 && selectedIds.length === filteredData.length} onChange={handleSelectAll} />
                  </th>
                )}
                <th className="px-4 py-3">Họ Tên / Mã NV</th>
                <th className="px-4 py-3">Bộ phận</th>
                <th className="px-4 py-3">MTCV</th>
                <th className="px-4 py-3 text-right">Lương HĐ</th>
                <th className="px-4 py-3 text-right text-emerald-400 font-bold bg-slate-800 min-w-[160px]">Thực lĩnh</th>
                <th className="px-4 py-3">Số TK</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
                <th className="px-4 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length === 0 ? (
                <tr><td colSpan="10" className="p-10 text-center text-slate-500 font-medium">Chưa có dữ liệu nhân sự.</td></tr>
              ) : filteredData.map(staff => (
                <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                  {isAdmin && (
                    <td className="px-4 py-3 text-center">
                      <input type="checkbox" className="w-4 h-4 cursor-pointer" checked={selectedIds.includes(staff.id)} onChange={() => handleSelectOne(staff.id)} />
                    </td>
                  )}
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
                  <td className="px-4 py-3 text-slate-600">{staff.department || staff.position || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{staff.mtcv_code || '—'}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(staff.agree_income)}</td>
                  
                  <td className="px-4 py-3 text-right font-bold text-emerald-600 text-base bg-emerald-50/50">
                    {formatCurrency(staff.net_income)}
                  </td>
                  
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{staff.bank_account || '—'}</td>
                  <td className="px-4 py-3 text-center">
                    {staff.payment_status === 'paid' && <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"><CheckCircle size={12}/> Đã chuyển</span>}
                    {staff.payment_status === 'pending' && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700"><Clock size={12}/> Chờ chuyển</span>}
                    {staff.payment_status === 'cash' && <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">Tiền mặt</span>}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => openEdit(staff)} className="p-1.5 text-amber-500 hover:bg-amber-100 rounded transition" title="Sửa"><Edit size={18} /></button>
                      {isAdmin && (
                        <button onClick={() => handleDelete(staff.id)} className="p-1.5 text-red-500 hover:bg-red-100 rounded transition" title="Xóa"><Trash2 size={18} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA 2 TAB */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-5xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingStaff ? 'Sửa Nhân Sự' : 'Thêm Nhân Sự Mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-red-500 transition"><X size={20} /></button>
            </div>

            <div className="flex border-b bg-white">
              <button type="button" onClick={() => setFormTab('PROFILE')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PROFILE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
                <UserCircle size={16}/> Hồ sơ nhân sự (V4)
              </button>
              <button type="button" onClick={() => setFormTab('PAYROLL')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PAYROLL' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500'}`}>
                <Wallet size={16}/> Bảng lương & BH
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto flex-1">
              {formTab === 'PROFILE' && (
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Mã NV (*)</label><input required placeholder="VD: TEST_01" value={formData.staff_code || ''} onChange={e => setFormData({...formData, staff_code: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Họ và tên (*)</label><input required placeholder="VD: Nguyễn Văn Test" value={formData.full_name || ''} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Email</label><input type="email" placeholder="test@hnm.vn" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Số điện thoại</label><input placeholder="0912345678" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Ngày sinh</label>
                      <DateInput value={formData.date_of_birth || ''} onChange={val => setFormData({...formData, date_of_birth: val})} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Ngày vào làm</label>
                      <DateInput value={formData.hire_date || ''} onChange={val => setFormData({...formData, hire_date: val})} />
                    </div>

                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Chức vụ</label><input placeholder="Bếp trưởng" value={formData.position || ''} onChange={e => setFormData({...formData, position: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Khoa phòng</label><input placeholder="Bộ phận Bếp" value={formData.department || ''} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Mã MTCV</label><input placeholder="BEP_TRUONG" value={formData.mtcv_code || ''} onChange={e => setFormData({...formData, mtcv_code: e.target.value})} className="w-full border rounded-lg p-2 text-sm font-mono focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Phân quyền</label>
                      <select value={formData.role || 'STAFF'} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                        <option value="STAFF">Nhân viên</option>
                        <option value="MANAGER">Quản lý</option>
                        <option value="ADMIN">Quản trị viên</option>
                        <option value="KETOAN">Kế toán</option>
                        <option value="BEP">Bếp</option>
                        <option value="KHO">Kho</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
                      <select value={formData.status || 'active'} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                        <option value="active">Đang làm việc</option>
                        <option value="inactive">Đã nghỉ</option>
                        <option value="probation">Thử việc</option>
                      </select>
                    </div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Ngân hàng</label><input placeholder="Techcombank" value={formData.bank_name || ''} onChange={e => setFormData({...formData, bank_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Chủ tài khoản</label><input placeholder="VD: NGUYEN VAN TEST" value={formData.bank_owner_name || ''} onChange={e => setFormData({...formData, bank_owner_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm uppercase focus:ring-2 focus:ring-blue-100 outline-none" /></div>
                    <div><label className="block text-xs font-medium text-slate-600 mb-1">Số tài khoản</label><input placeholder="1900987654321" value={formData.bank_account || ''} onChange={e => setFormData({...formData, bank_account: e.target.value})} className="w-full border rounded-lg p-2 text-sm font-mono focus:ring-2 focus:ring-blue-100 outline-none" /></div>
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
                    <h4 className="text-sm font-semibold text-blue-600 mb-3 border-b pb-1">Thu nhập</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Lương HĐ (Gross)</label>
                        <input type="number" placeholder="VD: 15000000" value={formData.agree_income || ''} onChange={e => handlePayrollChange('agree_income', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-blue-700 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Công</label>
                        <input type="number" step="0.1" placeholder="VD: 26" value={formData.work_days || ''} onChange={e => handlePayrollChange('work_days', e.target.value)} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Giờ OT</label>
                        <input type="number" placeholder="VD: 10" value={formData.ot_hour_1 || ''} onChange={e => handlePayrollChange('ot_hour_1', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-indigo-600 focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Tiền OT</label>
                        <input type="number" placeholder="VD: 500000" value={formData.ot_total_amount || ''} onChange={e => handlePayrollChange('ot_total_amount', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-indigo-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">Phụ cấp</label>
                        <input type="number" placeholder="VD: 300000" value={formData.allowances || ''} onChange={e => handlePayrollChange('allowances', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-amber-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-semibold text-red-600 mb-3 border-b pb-1">Khấu trừ Bảo hiểm & Thuế</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHXH (8%) <span className="text-[10px] text-slate-400 font-normal">(Tự động)</span></label>
                        <input type="number" placeholder="Tự động tính" value={formData.bhxh_amount || ''} onChange={e => handlePayrollChange('bhxh_amount', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 focus:ring-2 focus:ring-red-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHYT (1.5%) <span className="text-[10px] text-slate-400 font-normal">(Tự động)</span></label>
                        <input type="number" placeholder="Tự động tính" value={formData.bhyt_amount || ''} onChange={e => handlePayrollChange('bhyt_amount', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 focus:ring-2 focus:ring-red-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">BHTN (1%) <span className="text-[10px] text-slate-400 font-normal">(Tự động)</span></label>
                        <input type="number" placeholder="Tự động tính" value={formData.bhtn_amount || ''} onChange={e => handlePayrollChange('bhtn_amount', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-red-600 bg-slate-50 focus:ring-2 focus:ring-red-100 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Thuế TNCN</label>
                        <input type="number" placeholder="VD: 0" value={formData.tax_amount || ''} onChange={e => handlePayrollChange('tax_amount', e.target.value)} className="w-full border rounded-lg p-2 text-sm text-red-600 focus:ring-2 focus:ring-red-100 outline-none" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-2">
                    <label className="block text-sm font-bold text-emerald-700 mb-1">THỰC LĨNH (Net) <span className="text-xs font-normal text-emerald-600">(Tự động tính)</span></label>
                    <input type="number" readOnly placeholder="Hệ thống tự động tính..." value={formData.net_income || ''} className="w-full border-2 border-emerald-500 rounded-lg p-3 text-2xl font-bold text-emerald-600 bg-emerald-50 outline-none cursor-not-allowed" />
                  </div>
                  
                  <div className="pt-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái thanh toán</label>
                    <select value={formData.payment_status || 'pending'} onChange={e => setFormData({...formData, payment_status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                      <option value="pending">Chờ chuyển khoản</option>
                      <option value="paid">Đã chuyển khoản</option>
                      <option value="cash">Trả tiền mặt</option>
                    </select>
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