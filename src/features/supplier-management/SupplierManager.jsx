import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, Plus, Search, Edit2, Trash2, X, Save, 
  Phone, Mail, Briefcase, CreditCard, FileText 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// Cập nhật đầy đủ 12 trường theo chuẩn V4
const EMPTY_FORM = { 
  supplier_code: '', 
  supplier_name: '', 
  supplier_group: 'Thịt & Gia cầm', 
  tax_code: '',
  contact_person: '',
  phone: '', 
  email: '', 
  contract_no: '',
  payment_terms: '30 ngày',
  bank_name: '',
  bank_account: '',
  address: '', 
  status: 'ACTIVE' 
};

export default function SupplierManager() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('suppliers').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setSuppliers(data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSuppliers(); }, []);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(s => 
      (s.supplier_name || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
      (s.supplier_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.phone || '').includes(searchTerm)
    );
  }, [suppliers, searchTerm]);

  const handleSave = async () => {
    if (!form.supplier_code.trim()) return toast.warning('Vui lòng nhập Mã Nhà cung cấp!');
    if (!form.supplier_name.trim()) return toast.warning('Vui lòng nhập Tên Nhà cung cấp!');
    
    setSaving(true);
    try {
      const payload = {
        supplier_code: form.supplier_code.trim(),
        supplier_name: form.supplier_name.trim(),
        supplier_group: form.supplier_group,
        tax_code: form.tax_code || '',
        contact_person: form.contact_person || '',
        phone: form.phone || '',
        email: form.email || '',
        contract_no: form.contract_no || '',
        payment_terms: form.payment_terms,
        bank_name: form.bank_name || '',
        bank_account: form.bank_account || '',
        address: form.address || '',
        status: form.status,
      };
      
      let response;
      // Lưu ý: Nếu bảng của bạn dùng cột 'id' thay vì 'supplier_id', hãy sửa lại chỗ này
      if (editingId) {
        response = await supabase.from('suppliers').update(payload).eq('supplier_id', editingId).select('supplier_id').maybeSingle();
      } else {
        response = await supabase.from('suppliers').insert([payload]).select('supplier_id').single();
      }
      
      if (response.error) throw response.error;
      if (!response.data) throw new Error('Không có nhà cung cấp nào được cập nhật; kiểm tra quyền hoặc dữ liệu.');
      
      toast.success(editingId ? 'Đã cập nhật thông tin NCC!' : 'Đã thêm Nhà cung cấp mới!');
      setShowModal(false);
      fetchSuppliers();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa Nhà cung cấp này? (Sẽ ảnh hưởng đến các Đơn hàng PO liên quan)')) return;
    try {
      const { data, error } = await supabase.from('suppliers').delete().eq('supplier_id', id).select('supplier_id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Không có nhà cung cấp nào được xóa; kiểm tra quyền hoặc dữ liệu.');
      toast.success('Đã xóa NCC!');
      fetchSuppliers();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans p-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Building2 className="w-7 h-7 text-blue-600" /> Quản lý Nhà cung cấp</h1>
          <p className="text-slate-500 mt-1 text-sm">Danh bạ đối tác cung ứng nguyên vật liệu và thực phẩm cho HNM.</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm NCC
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm Mã, Tên hoặc SĐT..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã NCC / Nhóm hàng</th>
                <th className="px-4 py-3 font-semibold">Tên Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold">Liên hệ</th>
                <th className="px-4 py-3 font-semibold text-center">Điều khoản TT</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải...</td></tr>
              ) : filteredSuppliers.map(sup => (
                <tr key={sup.supplier_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-blue-700">{sup.supplier_code}</div>
                    <div className="text-xs text-slate-500 mt-1">{sup.supplier_group}</div>
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-800">
                    {sup.supplier_name}
                    <div className="text-xs text-slate-500 font-normal mt-1">MST: {sup.tax_code || '-'}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div className="flex items-center gap-1 text-xs"><Phone size={12}/> {sup.phone || '-'}</div>
                    <div className="flex items-center gap-1 text-xs mt-1"><Mail size={12}/> {sup.email || '-'}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-block px-2 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded text-xs font-bold">
                      {sup.payment_terms || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${sup.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {sup.status === 'ACTIVE' ? 'Đang hợp tác' : 'Ngừng hợp tác'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setForm(sup); setEditingId(sup.supplier_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => handleDelete(sup.supplier_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><Building2 className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa thông tin NCC' : 'Thêm Nhà cung cấp'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto">
              {/* NHÓM 1: THÔNG TIN CHUNG */}
              <div>
                <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><Briefcase size={16}/> Thông tin chung</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã NCC <span className="text-red-500">*</span></label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm font-mono" value={form.supplier_code} onChange={e => setForm({...form, supplier_code: e.target.value})} placeholder="VD: NCC_001" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên NCC <span className="text-red-500">*</span></label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.supplier_name} onChange={e => setForm({...form, supplier_name: e.target.value})} placeholder="VD: Cty Thực phẩm Sạch" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhóm hàng</label>
                    <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white" value={form.supplier_group} onChange={e => setForm({...form, supplier_group: e.target.value})}>
                      <option value="Thịt & Gia cầm">Thịt & Gia cầm</option>
                      <option value="Rau củ quả">Rau củ quả</option>
                      <option value="Thủy hải sản">Thủy hải sản</option>
                      <option value="Đồ khô & Gia vị">Đồ khô & Gia vị</option>
                      <option value="Bánh kẹo & Nước giải khát">Bánh kẹo & Nước giải khát</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái</label>
                    <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                      <option value="ACTIVE">Đang hợp tác</option>
                      <option value="INACTIVE">Ngừng hợp tác</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* NHÓM 2: PHÁP LÝ & LIÊN HỆ */}
              <div>
                <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><FileText size={16}/> Pháp lý & Liên hệ</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã số thuế</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.tax_code} onChange={e => setForm({...form, tax_code: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số Hợp đồng</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.contract_no} onChange={e => setForm({...form, contract_no: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Người liên hệ</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Email</label>
                    <input type="email" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Địa chỉ</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
                  </div>
                </div>
              </div>

              {/* NHÓM 3: THANH TOÁN */}
              <div>
                <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><CreditCard size={16}/> Thông tin Thanh toán</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Điều khoản thanh toán</label>
                    <select className="w-full px-3 py-2 border rounded-lg text-sm bg-white" value={form.payment_terms} onChange={e => setForm({...form, payment_terms: e.target.value})}>
                      <option value="Thanh toán ngay">Thanh toán ngay</option>
                      <option value="15 ngày">15 ngày</option>
                      <option value="30 ngày">30 ngày</option>
                      <option value="45 ngày">45 ngày</option>
                      <option value="60 ngày">60 ngày</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngân hàng</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm" value={form.bank_name} onChange={e => setForm({...form, bank_name: e.target.value})} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tài khoản</label>
                    <input type="text" className="w-full px-3 py-2 border rounded-lg text-sm font-mono" value={form.bank_account} onChange={e => setForm({...form, bank_account: e.target.value})} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button onClick={() => setShowModal(false)} className="px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
                {saving ? 'Đang lưu...' : <><Save className="w-4 h-4"/> Lưu thông tin</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}