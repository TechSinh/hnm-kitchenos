import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { syncStaffToProfiles } from '../../lib/staffDirectory';
import { useAuth } from '../../contexts/AuthContext';
import { usePermission } from '../../hooks/usePermission'; // 🟢 IMPORT HOOK PHÂN QUYỀN
import { toast } from 'sonner';
import { 
  Plus, Edit, Trash2, Search, Users, X, 
  CheckCircle, Clock, CreditCard, ChevronDown, User, RefreshCw,
  UserCircle, Wallet, Calculator, Loader2
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { TableSkeleton } from '../../components/ui/Skeleton';

// 🟢 COMPONENT CHỌN NGÀY THÁNG NĂM (Tách riêng để tránh re-render)
const DateInput = ({ value, onChange }) => {
  const parts = value ? value.split('-') : ['', '', ''];
  const year = parts[0] || '';
  const month = parts[1] || '';
  const day = parts[2] || '';

  const handlePartChange = (part, val) => {
    let newYear = year || '2000'; 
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

  const selectCls = "w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none bg-white cursor-pointer hover:border-blue-400 transition";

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
  const { loading: authLoading } = useAuth();
  const { check } = usePermission(); // 🟢 Gọi Hook phân quyền
  const queryClient = useQueryClient();

  // 🟢 Lấy quyền chi tiết cho module STAFF
  const canWrite = check('STAFF', 'write');
  const canDelete = check('STAFF', 'delete');

  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]); 

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState({});
  const [formTab, setFormTab] = useState('PROFILE'); 

  // ==========================================
  // 🟢 1. REACT QUERY: LẤY DỮ LIỆU
  // ==========================================
  const { data: staffData = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ['staff-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff').select('*').order('staff_code', { ascending: true });
      if (error) throw error;
      
      // Đồng bộ ngầm, không chặn UI
      syncStaffToProfiles(data || []).catch(syncError => console.error('Lỗi đồng bộ:', syncError));
      return data || [];
    },
    enabled: !authLoading,
  });

  // ==========================================
  // 🟢 2. REACT QUERY: CÁC HÀNH ĐỘNG (MUTATIONS)
  // ==========================================
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const staff = staffData.find(i => i.id === id);
      const { error } = await supabase.from('staff').delete().eq('id', id);
      if (error) throw error;
      if (staff?.staff_code) {
        await syncStaffToProfiles([{ ...staff, status: 'inactive' }]).catch(console.error);
      }
    },
    onSuccess: () => {
      toast.success('Đã xóa nhân sự!');
      queryClient.invalidateQueries({ queryKey: ['staff-list'] });
      setSelectedIds(prev => prev.filter(id => id !== id)); 
    },
    onError: (err) => toast.error('Lỗi xóa: ' + err.message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids) => {
      const deleted = staffData.filter(s => ids.includes(s.id));
      const { error } = await supabase.from('staff').delete().in('id', ids);
      if (error) throw error;
      await syncStaffToProfiles(deleted.map(s => ({ ...s, status: 'inactive' }))).catch(console.error);
    },
    onSuccess: () => {
      toast.success(`Đã xóa ${selectedIds.length} nhân sự!`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['staff-list'] });
    },
    onError: (err) => toast.error('Lỗi xóa hàng loạt: ' + err.message),
  });

  const markPaidMutation = useMutation({
    mutationFn: async (ids) => {
      const { error } = await supabase.from('staff').update({ payment_status: 'paid' }).in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Đã đánh dấu thanh toán!');
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['staff-list'] });
    },
    onError: (err) => toast.error('Lỗi cập nhật: ' + err.message),
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const { data: saved, error } = editingStaff
        ? await supabase.from('staff').update(payload).eq('id', editingStaff.id).select()
        : await supabase.from('staff').insert([payload]).select();
      if (error) throw error;
      await syncStaffToProfiles(saved || []).catch(console.error);
      return saved;
    },
    onSuccess: () => {
      toast.success(editingStaff ? 'Đã cập nhật hồ sơ!' : 'Đã thêm nhân sự mới!');
      setIsModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['staff-list'] });
    },
    onError: (err) => toast.error('Lỗi lưu dữ liệu: ' + err.message),
  });

  // ==========================================
  // 🟢 3. CÁC HÀM XỬ LÝ LOGIC
  // ==========================================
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

  const handleSelectAll = (e) => e.target.checked ? setSelectedIds(filteredData.map(s => s.id)) : setSelectedIds([]);
  const handleSelectOne = (id) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  const handleExportBankFile = async () => {
    const validStaff = filteredData.filter(s => s.bank_account && s.net_income > 0);
    if (!validStaff.length) return toast.warning('Không có nhân sự nào có STK và Thực lĩnh > 0!');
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
      toast.success('Đã xuất file Excel thành công!');
    } catch (e) { toast.error('Không thể xuất Excel: ' + e.message); }
  };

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

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.full_name || !formData.full_name.trim()) {
      toast.warning('Vui lòng nhập Họ và Tên ở tab "Hồ sơ nhân sự (V4)"!');
      setFormTab('PROFILE');
      return;
    }
    saveMutation.mutate(formData);
  };

  if (authLoading) return <div className="p-10 text-center font-medium text-blue-600">Đang xác thực...</div>;

  return (
    <div className="space-y-6 p-6 max-w-[1700px] mx-auto animate-fadeIn">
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
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
             {isFetching ? <Loader2 size={18} className="animate-spin mr-2" /> : <RefreshCw size={18} className="mr-2" />} Tải Lại
          </Button>
          <Button variant="primary" onClick={handleExportBankFile} className="bg-indigo-600 hover:bg-indigo-700">
            <CreditCard size={18} className="mr-2" /> Xuất File Chuyển Khoản
          </Button>
          {/* 🟢 CHỈ HIỂN THỊ NÚT THÊM NẾU CÓ QUYỀN WRITE */}
          {canWrite && (
            <Button variant="primary" onClick={openCreate}>
              <Plus size={18} className="mr-2" /> Thêm Nhân Sự
            </Button>
          )}
        </div>
      </div>

      {/* FILTER */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"><Search size={18} /></span>
            <input type="text" placeholder="Tìm Mã NV / Tên / Email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition" />
          </div>
          <div className="relative">
            <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="appearance-none rounded-lg border border-slate-300 py-2 pl-4 pr-10 text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none cursor-pointer">
              <option value="all">Tất cả bộ phận</option>
              {getDepartments().map(d => d !== 'all' && <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>
        {/* 🟢 KIỂM TRA QUYỀN WRITE/DELETE CHO HÀNG LOẠT */}
        {selectedIds.length > 0 && (canWrite || canDelete) && (
          <div className="flex items-center gap-2 animate-fadeIn">
            <span className="text-sm font-medium text-slate-500 mr-2">Đã chọn {selectedIds.length}</span>
            {canWrite && (
              <Button variant="success" size="sm" onClick={() => markPaidMutation.mutate(selectedIds)} isLoading={markPaidMutation.isPending}>
                <CheckCircle size={16} className="mr-1"/> Đã Thanh Toán
              </Button>
            )}
            {canDelete && (
              <Button variant="danger" size="sm" onClick={() => { if(window.confirm(`Xóa ${selectedIds.length} nhân sự?`)) bulkDeleteMutation.mutate(selectedIds); }} isLoading={bulkDeleteMutation.isPending}>
                <Trash2 size={16} className="mr-1"/> Xóa
              </Button>
            )}
          </div>
        )}
      </div>

      {/* TABLE DANH SÁCH */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#0f172a] text-white">
              <tr>
                {/* 🟢 ẨN CHECKBOX TỔNG NẾU KHÔNG CÓ QUYỀN */}
                {(canWrite || canDelete) && (
                  <th className="px-4 py-3 w-10 text-center">
                    <input type="checkbox" className="w-4 h-4 cursor-pointer accent-blue-500" checked={filteredData.length > 0 && selectedIds.length === filteredData.length} onChange={handleSelectAll} />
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
              {isLoading ? (
                <tr><td colSpan="10"><TableSkeleton rows={5} /></td></tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan="10" className="p-10 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Users size={48} className="mb-4 opacity-20" />
                      <p className="text-lg font-medium text-slate-600 mb-2">Chưa có dữ liệu nhân sự</p>
                      <p className="text-sm mb-4">Bấm nút bên dưới để thêm nhân sự đầu tiên.</p>
                      {canWrite && <Button variant="primary" onClick={openCreate}>Thêm ngay</Button>}
                    </div>
                  </td>
                </tr>
              ) : filteredData.map(staff => (
                <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                  {/* 🟢 ẨN CHECKBOX DÒNG NẾU KHÔNG CÓ QUYỀN */}
                  {(canWrite || canDelete) && (
                    <td className="px-4 py-3 text-center">
                      <input type="checkbox" className="w-4 h-4 cursor-pointer accent-blue-500" checked={selectedIds.includes(staff.id)} onChange={() => handleSelectOne(staff.id)} />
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
                      {canWrite && (
                        <Button variant="ghost" size="sm" onClick={() => openEdit(staff)} className="text-amber-500 hover:text-amber-600 hover:bg-amber-50" title="Sửa"><Edit size={18} /></Button>
                      )}
                      {/* 🟢 CHỈ HIỂN THỊ NÚT XÓA NẾU CÓ QUYỀN DELETE */}
                      {canDelete && (
                        <Button variant="ghost" size="sm" onClick={() => { if(window.confirm('Xóa nhân sự này?')) deleteMutation.mutate(staff.id); }} className="text-red-500 hover:text-red-700 hover:bg-red-50" title="Xóa" isLoading={deleteMutation.isPending && deleteMutation.variables === staff.id}><Trash2 size={18} /></Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA 2 TAB (Giữ nguyên phần UI) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingStaff ? 'Sửa Nhân Sự' : 'Thêm Nhân Sự Mới'}</h3>
              <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}><X size={20} /></Button>
            </div>

            <div className="flex border-b bg-white">
              <button type="button" onClick={() => setFormTab('PROFILE')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PROFILE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}>
                <UserCircle size={16}/> Hồ sơ nhân sự (V4)
              </button>
              <button type="button" onClick={() => setFormTab('PAYROLL')} className={`px-6 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition ${formTab === 'PAYROLL' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:bg-slate-50'}`}>
                <Wallet size={16}/> Bảng lương & BH
              </button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto flex-1">
              {formTab === 'PROFILE' && (
                <div className="p-6 space-y-4 animate-fadeIn">
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Mã NV (*)" required placeholder="VD: TEST_01" value={formData.staff_code || ''} onChange={e => setFormData({...formData, staff_code: e.target.value})} />
                    <Input label="Họ và tên (*)" required placeholder="VD: Nguyễn Văn Test" value={formData.full_name || ''} onChange={e => setFormData({...formData, full_name: e.target.value})} />
                    <Input label="Email" type="email" placeholder="test@hnm.vn" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} />
                    <Input label="Số điện thoại" placeholder="0912345678" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} />
                    
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Ngày sinh</label>
                      <DateInput value={formData.date_of_birth || ''} onChange={val => setFormData({...formData, date_of_birth: val})} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Ngày vào làm</label>
                      <DateInput value={formData.hire_date || ''} onChange={val => setFormData({...formData, hire_date: val})} />
                    </div>

                    <Input label="Chức vụ" placeholder="Bếp trưởng" value={formData.position || ''} onChange={e => setFormData({...formData, position: e.target.value})} />
                    <Input label="Khoa phòng" placeholder="Bộ phận Bếp" value={formData.department || ''} onChange={e => setFormData({...formData, department: e.target.value})} />
                    <Input label="Mã MTCV" placeholder="BEP_TRUONG" className="font-mono" value={formData.mtcv_code || ''} onChange={e => setFormData({...formData, mtcv_code: e.target.value})} />
                    
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân quyền</label>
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
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái</label>
                      <select value={formData.status || 'active'} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                        <option value="active">Đang làm việc</option>
                        <option value="inactive">Đã nghỉ</option>
                        <option value="probation">Thử việc</option>
                      </select>
                    </div>
                    <Input label="Ngân hàng" placeholder="Techcombank" value={formData.bank_name || ''} onChange={e => setFormData({...formData, bank_name: e.target.value})} />
                    <Input label="Chủ tài khoản" placeholder="VD: NGUYEN VAN TEST" className="uppercase" value={formData.bank_owner_name || ''} onChange={e => setFormData({...formData, bank_owner_name: e.target.value})} />
                    <Input label="Số tài khoản" placeholder="1900987654321" className="font-mono" value={formData.bank_account || ''} onChange={e => setFormData({...formData, bank_account: e.target.value})} />
                  </div>
                </div>
              )}

              {formTab === 'PAYROLL' && (
                <div className="p-6 space-y-5 animate-fadeIn">
                  <div className="bg-blue-50 text-blue-800 text-sm p-3 rounded-lg flex items-center gap-2 mb-4 border border-blue-200">
                    <Calculator size={18} />
                    <span>Hệ thống tự động tính BHXH, BHYT, BHTN khi nhập Lương HĐ. Thực lĩnh sẽ tự động cập nhật.</span>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-blue-600 mb-3 border-b pb-1">Thu nhập</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <Input label="Lương HĐ (Gross)" type="number" placeholder="VD: 15000000" className="text-blue-700 font-bold" value={formData.agree_income || ''} onChange={e => handlePayrollChange('agree_income', e.target.value)} />
                      <Input label="Công" type="number" step="0.1" placeholder="VD: 26" value={formData.work_days || ''} onChange={e => handlePayrollChange('work_days', e.target.value)} />
                      <Input label="Giờ OT" type="number" placeholder="VD: 10" className="text-indigo-600" value={formData.ot_hour_1 || ''} onChange={e => handlePayrollChange('ot_hour_1', e.target.value)} />
                      <Input label="Tiền OT" type="number" placeholder="VD: 500000" className="text-indigo-600 font-bold" value={formData.ot_total_amount || ''} onChange={e => handlePayrollChange('ot_total_amount', e.target.value)} />
                      <div className="col-span-2">
                        <Input label="Phụ cấp" type="number" placeholder="VD: 300000" className="text-amber-600 font-bold" value={formData.allowances || ''} onChange={e => handlePayrollChange('allowances', e.target.value)} />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-semibold text-red-600 mb-3 border-b pb-1">Khấu trừ Bảo hiểm & Thuế</h4>
                    <div className="grid grid-cols-4 gap-4">
                      <Input label="BHXH (8%)" type="number" placeholder="Tự động" className="text-red-600 bg-slate-50" value={formData.bhxh_amount || ''} onChange={e => handlePayrollChange('bhxh_amount', e.target.value)} />
                      <Input label="BHYT (1.5%)" type="number" placeholder="Tự động" className="text-red-600 bg-slate-50" value={formData.bhyt_amount || ''} onChange={e => handlePayrollChange('bhyt_amount', e.target.value)} />
                      <Input label="BHTN (1%)" type="number" placeholder="Tự động" className="text-red-600 bg-slate-50" value={formData.bhtn_amount || ''} onChange={e => handlePayrollChange('bhtn_amount', e.target.value)} />
                      <Input label="Thuế TNCN" type="number" placeholder="VD: 0" className="text-red-600" value={formData.tax_amount || ''} onChange={e => handlePayrollChange('tax_amount', e.target.value)} />
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <label className="block text-sm font-bold text-emerald-700 mb-2">THỰC LĨNH (Net)</label>
                    <input type="number" readOnly placeholder="Hệ thống tự động tính..." value={formData.net_income || ''} className="w-full border-2 border-emerald-500 rounded-xl p-4 text-3xl font-bold text-emerald-600 bg-emerald-50 outline-none cursor-not-allowed" />
                  </div>
                  
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái thanh toán</label>
                    <select value={formData.payment_status || 'pending'} onChange={e => setFormData({...formData, payment_status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                      <option value="pending">Chờ chuyển khoản</option>
                      <option value="paid">Đã chuyển khoản</option>
                      <option value="cash">Trả tiền mặt</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="p-4 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
                <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>Hủy bỏ</Button>
                <Button variant="primary" type="submit" isLoading={saveMutation.isPending}>Lưu Dữ Liệu</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}