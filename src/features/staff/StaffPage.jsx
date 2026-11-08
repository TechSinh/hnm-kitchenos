import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase'; 
import { syncStaffToProfiles } from '../../lib/staffDirectory';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Plus, Upload, Eye, Edit, Trash2, Search, Users, X, 
  CheckCircle, Clock, CreditCard, ChevronDown, User, RefreshCw
} from 'lucide-react';

export default function StaffPage() {
  const navigate = useNavigate();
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

  const fetchStaff = async () => {
    setLoading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .abortSignal(controller.signal)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setStaffData(data || []);
      syncStaffToProfiles(data || []).catch(syncError => {
        console.error('Không thể đồng bộ hồ sơ nhân sự:', syncError);
        alert('Không thể đồng bộ hồ sơ nhân sự: ' + syncError.message);
      });
    } catch (error) {
      console.error('Không thể tải danh sách nhân sự:', error);
      alert('Không thể tải danh sách nhân sự: ' + error.message);
    } finally {
      clearTimeout(timeout);
      setSelectedIds([]);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined || isNaN(amount) || amount === 0) return '—';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const formatDays = (val) => {
    if (val === null || val === undefined || val === '') return '—';
    let num = Number(val);
    if (num > 31) num = num / 10; 
    return num % 1 === 0 ? num.toString() : num.toFixed(1);
  };

  // 🟢 HÀM LẤY SỐ TỪ MÃ NV ĐỂ SẮP XẾP (VD: "BM120" -> 120)
  const getSortNumber = (code) => {
    if (!code) return 999999;
    const match = String(code).match(/\d+/);
    return match ? parseInt(match[0], 10) : 999999;
  };

  const getDepartments = () => {
    const depts = staffData.map(s => s.position).filter(Boolean);
    return ['all', ...new Set(depts)];
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedIds(filteredData.map(s => s.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa nhân sự này?')) return;
    const staff = staffData.find((item) => item.id === id);
    const { error } = await supabase.from('staff').delete().eq('id', id);
    if (error) {
      alert('Lỗi: ' + error.message);
      return;
    }
    if (staff?.staff_code) {
      try {
        await syncStaffToProfiles([{ ...staff, status: 'inactive' }]);
      } catch (syncError) {
        console.error('Không thể cập nhật hồ sơ nhân sự đã xóa:', syncError);
      }
    }
    fetchStaff();
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedIds.length} nhân sự đã chọn?`)) return;
    const deletedStaff = staffData.filter((staff) => selectedIds.includes(staff.id));
    const { error } = await supabase.from('staff').delete().in('id', selectedIds);
    if (error) {
      alert('Lỗi: ' + error.message);
      return;
    }
    try {
      await syncStaffToProfiles(deletedStaff.map((staff) => ({ ...staff, status: 'inactive' })));
    } catch (syncError) {
      console.error('Không thể cập nhật hồ sơ nhân sự đã xóa:', syncError);
    }
    fetchStaff();
  };

  const handleBulkMarkPaid = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Đánh dấu ĐÃ THANH TOÁN cho ${selectedIds.length} nhân sự?`)) return;
    
    const { error } = await supabase
      .from('staff')
      .update({ payment_status: 'paid' })
      .in('id', selectedIds);
      
    if (error) alert('Lỗi: ' + error.message);
    else {
      alert('Đã cập nhật trạng thái thanh toán!');
      fetchStaff();
    }
  };

  const handleExportBankFile = async () => {
    const validStaff = filteredData.filter(s => s.bank_account && s.net_income > 0);
    if (validStaff.length === 0) return alert('Không có nhân sự nào có STK và Thực lĩnh > 0!');

    const exportData = validStaff.map((s, index) => ({
      'STT': index + 1,
      'Mã NV': s.staff_code,
      'Tên người nhận': s.full_name,
      'Chủ tài khoản': s.bank_owner_name || '',
      'Số tài khoản': s.bank_account,
      'Ngân hàng': s.bank_name || 'Vietcombank',
      'Số tiền (VND)': s.net_income,
      'Nội dung chuyển': `Thanh toan luong ${s.staff_code}`
    }));

    try {
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ChuyenKhoan');
      XLSX.writeFile(wb, `Danh_Sach_Chuyen_Khoan_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (error) {
      window.alert(`Không thể xuất Excel: ${error.message}`);
    }
  };

  const filteredData = useMemo(() => {
    let result = staffData;
    if (filterDept !== 'all') result = result.filter(s => s.position === filterDept);
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(
        (s) => s.full_name?.toLowerCase().includes(lowerSearch) || s.staff_code?.toLowerCase().includes(lowerSearch)
      );
    }
    
    // 🟢 SẮP XẾP THEO SỐ THỨ TỰ CỦA MÃ NV TĂNG DẦN
    return [...result].sort((a, b) => getSortNumber(a.staff_code) - getSortNumber(b.staff_code));
  }, [staffData, searchTerm, filterDept]);

  const totalPayroll = useMemo(() => {
    return filteredData.reduce((sum, s) => sum + (Number(s.net_income) || 0), 0);
  }, [filteredData]);

  if (authLoading || loading) return <div className="p-10 text-center">Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-6 p-6 max-w-[1700px] mx-auto">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <Users className="text-blue-600" size={28} />
            Bảng Lương & Bảo Hiểm
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tổng quỹ lương: <span className="font-bold text-emerald-600">{formatCurrency(totalPayroll)}</span>
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          {isAdmin && (
            <button
              onClick={() => navigate('/staff/sync')}
              className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-orange-600 transition"
            >
              <RefreshCw size={18} /> Đồng bộ BH & STK
            </button>
          )}

          <button
            onClick={handleExportBankFile}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition"
          >
            <CreditCard size={18} /> Xuất File Chuyển Khoản
          </button>

          {isAdmin && (
            <button
              onClick={() => navigate('/staff/import')}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-600 transition"
            >
              <Upload size={18} /> Import Lương
            </button>
          )}
          
          <button
            onClick={() => {
              setEditingStaff(null);
              setFormData({ status: 'active', payment_status: 'pending' });
              setIsModalOpen(true);
            }}
            disabled={!isAdmin}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition"
          >
            <Plus size={18} /> Thêm Nhân Sự
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"><Search size={18} /></span>
            <input
              type="text"
              placeholder="Tìm Mã NV hoặc Tên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
          
          <div className="relative">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="appearance-none rounded-lg border border-slate-300 py-2 pl-4 pr-10 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white"
            >
              <option value="all">Tất cả bộ phận</option>
              {getDepartments().map(d => d !== 'all' && <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {selectedIds.length > 0 && isAdmin && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500 mr-2">Đã chọn {selectedIds.length}</span>
            <button
              onClick={handleBulkMarkPaid}
              className="flex items-center gap-1.5 rounded-lg bg-green-100 px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-200 transition"
            >
              <CheckCircle size={16} /> Đã Thanh Toán
            </button>
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-200 transition"
            >
              <Trash2 size={16} /> Xóa
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto max-h-[700px]">
          <table className="min-w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[#0f172a] text-white sticky top-0 z-20">
              <tr>
                {isAdmin && (
                  <th className="px-4 py-3 w-10 sticky left-0 bg-[#0f172a] z-30">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 cursor-pointer"
                      checked={filteredData.length > 0 && selectedIds.length === filteredData.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                )}
                <th className="px-4 py-3 sticky left-10 bg-[#0f172a] z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">Họ Tên / Mã NV</th>
                <th className="px-4 py-3">Bộ phận</th>
                <th className="px-4 py-3 text-right">Thu nhập thỏa thuận</th>
                <th className="px-4 py-3 text-right">Công</th>
                <th className="px-4 py-3 text-right text-indigo-300">Giờ làm thêm</th>
                <th className="px-4 py-3 text-right text-indigo-300">Tiền làm thêm</th>
                <th className="px-4 py-3 text-right text-amber-300">Phụ cấp</th>
                <th className="px-4 py-3 text-right text-emerald-400 font-bold bg-slate-800 min-w-[150px]">Thực lĩnh</th>
                <th className="px-4 py-3">Chủ tài khoản</th>
                <th className="px-4 py-3">Số tài khoản</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
                <th className="px-4 py-3 text-right text-red-300">BHXH (8%)</th>
                <th className="px-4 py-3 text-right text-red-300">BHYT (1.5%)</th>
                <th className="px-4 py-3 text-right text-red-300">BHTN (1%)</th>
                <th className="px-4 py-3 text-center sticky right-0 bg-[#0f172a] z-30 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.3)]">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map((staff) => {
                return (
                <tr key={staff.id} className="hover:bg-slate-50 transition-colors">
                  {isAdmin && (
                    <td className="px-4 py-3 sticky left-0 bg-white">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 cursor-pointer"
                        checked={selectedIds.includes(staff.id)}
                        onChange={() => handleSelectOne(staff.id)}
                      />
                    </td>
                  )}
                  
                  <td className="px-4 py-3 sticky left-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                        {staff.full_name?.charAt(0) || <User size={16} />}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{staff.full_name}</p>
                        <p className="text-xs text-slate-500 uppercase">{staff.staff_code}</p>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-4 py-3 text-slate-600">{staff.position || '—'}</td>
                  
                  <td className="px-4 py-3 text-right font-medium text-slate-700">{formatCurrency(staff.agree_income)}</td>
                  
                  <td className="px-4 py-3 text-right text-slate-600 font-medium">{formatDays(staff.work_days)}</td>
                  
                  <td className="px-4 py-3 text-right font-bold text-indigo-600">{staff.ot_hour_1 > 0 ? staff.ot_hour_1 : '—'}</td>
                  <td className="px-4 py-3 text-right font-medium text-indigo-600">{formatCurrency(staff.ot_total_amount)}</td>
                  <td className="px-4 py-3 text-right font-medium text-amber-600">{formatCurrency(staff.allowances)}</td>
                  
                  <td className="px-4 py-3 text-right font-bold text-emerald-600 text-base bg-emerald-50/50">
                    {formatCurrency(staff.net_income)}
                  </td>
                  
                  <td className="px-4 py-3 text-slate-700 font-medium uppercase text-xs">{staff.bank_owner_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{staff.bank_account || '—'}</td>
                  
                  <td className="px-4 py-3 text-center">
                    {staff.payment_status === 'paid' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700"><CheckCircle size={12}/> Đã chuyển</span>
                    )}
                    {staff.payment_status === 'pending' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700"><Clock size={12}/> Chờ chuyển</span>
                    )}
                    {staff.payment_status === 'cash' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">Tiền mặt</span>
                    )}
                  </td>
                  
                  <td className="px-4 py-3 text-right text-red-500 font-medium">{formatCurrency(staff.bhxh_amount)}</td>
                  <td className="px-4 py-3 text-right text-red-500 font-medium">{formatCurrency(staff.bhyt_amount)}</td>
                  <td className="px-4 py-3 text-right text-red-500 font-medium">{formatCurrency(staff.bhtn_amount)}</td>
                  
                  <td className="px-4 py-3 text-center sticky right-0 bg-white shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    <div className="flex justify-center gap-2">
                      <button className="p-1.5 text-blue-500 hover:bg-blue-50 rounded" title="Xem chi tiết"><Eye size={18} /></button>
                      {isAdmin && (
                        <>
                          <button onClick={() => {
                            setEditingStaff(staff);
                            setFormData(staff);
                            setIsModalOpen(true);
                          }} className="p-1.5 text-amber-500 hover:bg-amber-50 rounded" title="Sửa"><Edit size={18} /></button>
                          <button onClick={() => handleDelete(staff.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded" title="Xóa"><Trash2 size={18} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-4xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">{editingStaff ? 'Sửa Hồ Sơ Lương & Bảo Hiểm' : 'Thêm Nhân Sự Mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-red-500"><X size={20} /></button>
            </div>
            
            <form onSubmit={async (e) => {
              e.preventDefault();
              const { data: savedStaff, error } = editingStaff
                ? await supabase.from('staff').update(formData).eq('id', editingStaff.id).select('*')
                : await supabase.from('staff').insert([formData]).select('*');
              
              if (error) alert('Lỗi: ' + error.message);
              else {
                const staffRows = savedStaff || [editingStaff ? { ...editingStaff, ...formData } : formData];
                try {
                  await syncStaffToProfiles(Array.isArray(staffRows) ? staffRows : [staffRows]);
                } catch (syncError) {
                  console.error('Không thể đồng bộ hồ sơ nhân sự:', syncError);
                }
                setIsModalOpen(false);
                fetchStaff();
              }
            }} className="p-4 overflow-y-auto space-y-5 flex-1">
              
              <div>
                <h4 className="text-sm font-semibold text-blue-600 mb-3 border-b pb-1">1. Thông tin cơ bản</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Mã NV (*)</label>
                    <input required value={formData.staff_code || ''} onChange={e => setFormData({...formData, staff_code: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Họ và tên (*)</label>
                    <input required value={formData.full_name || ''} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Bộ phận / Chức danh</label>
                    <input value={formData.position || ''} onChange={e => setFormData({...formData, position: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-indigo-600 mb-3 border-b pb-1">2. Ngân hàng</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tên chủ tài khoản</label>
                    <input value={formData.bank_owner_name || ''} onChange={e => setFormData({...formData, bank_owner_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm uppercase focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Số tài khoản</label>
                    <input value={formData.bank_account || ''} onChange={e => setFormData({...formData, bank_account: e.target.value})} className="w-full border rounded-lg p-2 text-sm font-mono focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-blue-600 mb-3 border-b pb-1">3. Thu nhập</h4>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Thu nhập thỏa thuận</label>
                    <input type="number" value={formData.agree_income || ''} onChange={e => setFormData({...formData, agree_income: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Công</label>
                    <input type="number" step="0.1" value={formData.work_days || ''} onChange={e => setFormData({...formData, work_days: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Giờ làm thêm</label>
                    <input type="number" value={formData.ot_hour_1 || ''} onChange={e => setFormData({...formData, ot_hour_1: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-indigo-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tiền làm thêm</label>
                    <input type="number" value={formData.ot_total_amount || ''} onChange={e => setFormData({...formData, ot_total_amount: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-indigo-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Phụ cấp</label>
                    <input type="number" value={formData.allowances || ''} onChange={e => setFormData({...formData, allowances: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-amber-600 font-semibold focus:ring-2 focus:ring-blue-100 outline-none" />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-red-600 mb-3 border-b pb-1">4. Khấu trừ Bảo hiểm & Thuế</h4>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">BHXH (8%)</label>
                    <input type="number" value={formData.bhxh_amount || ''} onChange={e => setFormData({...formData, bhxh_amount: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-red-600 focus:ring-2 focus:ring-red-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">BHYT (1.5%)</label>
                    <input type="number" value={formData.bhyt_amount || ''} onChange={e => setFormData({...formData, bhyt_amount: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-red-600 focus:ring-2 focus:ring-red-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">BHTN (1%)</label>
                    <input type="number" value={formData.bhtn_amount || ''} onChange={e => setFormData({...formData, bhtn_amount: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-red-600 focus:ring-2 focus:ring-red-100 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Thuế TNCN</label>
                    <input type="number" value={formData.tax_amount || ''} onChange={e => setFormData({...formData, tax_amount: e.target.value})} className="w-full border rounded-lg p-2 text-sm text-red-600 focus:ring-2 focus:ring-red-100 outline-none" />
                  </div>
                  
                  <div className="col-span-4 mt-2">
                    <label className="block text-sm font-bold text-emerald-700 mb-1">THỰC LĨNH (Net)</label>
                    <input type="number" value={formData.net_income || ''} onChange={e => setFormData({...formData, net_income: e.target.value})} className="w-full border-2 border-emerald-500 rounded-lg p-3 text-xl font-bold text-emerald-600 bg-emerald-50 focus:ring-2 focus:ring-emerald-200 outline-none" />
                  </div>
                  
                  <div className="col-span-4">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái thanh toán</label>
                    <select value={formData.payment_status || 'pending'} onChange={e => setFormData({...formData, payment_status: e.target.value})} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-100 outline-none">
                      <option value="pending">Chờ chuyển khoản</option>
                      <option value="paid">Đã chuyển khoản</option>
                      <option value="cash">Trả tiền mặt</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 border rounded-lg hover:bg-slate-50 font-medium">Hủy bỏ</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm">Lưu Dữ Liệu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}