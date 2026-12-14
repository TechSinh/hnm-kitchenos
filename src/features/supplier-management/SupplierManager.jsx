import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, Plus, Search, Edit2, Trash2, X, Save, 
  Phone, Mail, Briefcase, CreditCard, FileText, 
  ShieldCheck, Upload, AlertTriangle, CheckCircle, ShieldAlert
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// 🟢 IMPORT BỘ 3 COMPONENTS VÀ ERROR BOUNDARY
import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { confirmAction } from '../../components/ui/ConfirmDialog';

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

const EMPTY_DOC_FORM = { type: 'ATTP', number: '', expiry: '' };

export default function SupplierManager() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null); // 🟢 Thêm state lỗi
  const [searchTerm, setSearchTerm] = useState('');
  
  // State cho Form NCC
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // STATE CHO HỒ SƠ PHÁP LÝ
  const [docModalSupplier, setDocModalSupplier] = useState(null); 
  const [supplierDocs, setSupplierDocs] = useState([]);
  const [docForm, setDocForm] = useState(EMPTY_DOC_FORM);
  const [uploading, setUploading] = useState(false);
  const [docLoading, setDocLoading] = useState(false); // 🟢 State loading riêng cho bảng hồ sơ
  const [docError, setDocError] = useState(null); // 🟢 State lỗi riêng cho bảng hồ sơ

  const fetchSuppliers = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase.from('suppliers').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setSuppliers(data || []);
    } catch (err) {
      setFetchError(err.message);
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

  // ==========================================
  // LOGIC CRUD NHÀ CUNG CẤP
  // ==========================================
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
    if (!(await confirmAction('Bạn có chắc muốn xóa Nhà cung cấp này? (Sẽ ảnh hưởng đến các Đơn hàng PO liên quan)'))) return;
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

  // ==========================================
  // LOGIC HỒ SƠ PHÁP LÝ
  // ==========================================
  const fetchSupplierDocs = async (supplierId) => {
    setDocLoading(true);
    setDocError(null);
    try {
      const { data, error } = await supabase
        .from('hnm_supplier_documents')
        .select('*')
        .eq('supplier_id', supplierId)
        .order('expiry_date', { ascending: false });
      if (error) throw error;
      setSupplierDocs(data || []);
    } catch (err) {
      setDocError(err.message);
    } finally {
      setDocLoading(false);
    }
  };

  const openDocModal = (supplier) => {
    setDocModalSupplier(supplier);
    setDocForm(EMPTY_DOC_FORM);
    fetchSupplierDocs(supplier.supplier_id);
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      const file = e.target.file.files[0];
      let fileUrl = '';
      
      if (file) {
        const fileName = `${docModalSupplier.supplier_id}_${docForm.type}_${Date.now()}.pdf`;
        const { error: uploadError } = await supabase.storage.from('supplier-docs').upload(fileName, file);
        if (uploadError) throw new Error("Lỗi upload file: " + uploadError.message);
        const { data } = supabase.storage.from('supplier-docs').getPublicUrl(fileName);
        fileUrl = data.publicUrl;
      }

      const { error } = await supabase.from('hnm_supplier_documents').insert([{
        supplier_id: docModalSupplier.supplier_id,
        document_type: docForm.type,
        document_number: docForm.number,
        expiry_date: docForm.expiry || null,
        file_url: fileUrl
      }]);

      if (error) throw error;

      toast.success("Đã lưu hồ sơ pháp lý!");
      setDocForm(EMPTY_DOC_FORM);
      fetchSupplierDocs(docModalSupplier.supplier_id);
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="max-w-7xl mx-auto space-y-6 font-sans p-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Building2 className="w-7 h-7 text-blue-600" /> Quản lý Nhà cung cấp</h1>
            <p className="text-slate-500 mt-1 text-sm">Danh bạ đối tác cung ứng nguyên vật liệu và thực phẩm cho HNM.</p>
          </div>
          <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition">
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
                {fetchError ? (
                  <tr>
                    <td colSpan="6" className="p-4">
                      <ErrorState title="Không thể tải danh sách Nhà cung cấp" message={fetchError} onRetry={fetchSuppliers} />
                    </td>
                  </tr>
                ) : loading ? (
                  <tr>
                    <td colSpan="6" className="p-4">
                      <LoadingState rows={5} variant="row" label="Đang tải danh sách NCC..." />
                    </td>
                  </tr>
                ) : filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-12">
                      <EmptyState 
                        icon={Building2} 
                        title="Chưa có Nhà cung cấp nào" 
                        description={searchTerm ? "Không tìm thấy NCC phù hợp với từ khóa." : "Bấm 'Thêm NCC' để tạo danh bạ đối tác đầu tiên."} 
                      />
                    </td>
                  </tr>
                ) : filteredSuppliers.map(sup => (
                  <tr key={sup.supplier_id} className="hover:bg-slate-50 transition-colors">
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
                      <button onClick={() => openDocModal(sup)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-emerald-600 hover:bg-emerald-50 rounded mr-1" title="Hồ sơ pháp lý"><ShieldCheck className="w-4 h-4"/></button>
                      <button onClick={() => { setForm(sup); setEditingId(sup.supplier_id); setShowModal(true); }} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                      <button onClick={() => handleDelete(sup.supplier_id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL THÊM/SỬA NCC */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
                <h3 className="font-bold text-lg flex items-center gap-2"><Building2 className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa thông tin NCC' : 'Thêm Nhà cung cấp'}</h3>
                <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
              </div>
              
              <div className="p-6 space-y-6 overflow-y-auto">
                <div>
                  <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><Briefcase size={16}/> Thông tin chung</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã NCC <span className="text-red-500">*</span></label>
                      <input aria-label="Mã NCC" type="text" className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-100 outline-none" value={form.supplier_code} onChange={e => setForm({...form, supplier_code: e.target.value})} placeholder="VD: NCC_001" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên NCC <span className="text-red-500">*</span></label>
                      <input aria-label="Tên NCC" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.supplier_name} onChange={e => setForm({...form, supplier_name: e.target.value})} placeholder="VD: Cty Thực phẩm Sạch" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhóm hàng</label>
                      <select aria-label="Nhóm hàng" className="w-full px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-100 outline-none" value={form.supplier_group} onChange={e => setForm({...form, supplier_group: e.target.value})}>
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
                      <select aria-label="Trạng thái" className="w-full px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-100 outline-none" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                        <option value="ACTIVE">Đang hợp tác</option>
                        <option value="INACTIVE">Ngừng hợp tác</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><FileText size={16}/> Pháp lý & Liên hệ</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã số thuế</label>
                      <input aria-label="Mã số thuế" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.tax_code} onChange={e => setForm({...form, tax_code: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số Hợp đồng</label>
                      <input aria-label="Số Hợp đồng" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.contract_no} onChange={e => setForm({...form, contract_no: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Người liên hệ</label>
                      <input aria-label="Người liên hệ" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                      <input aria-label="Số điện thoại" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Email</label>
                      <input aria-label="Email" type="email" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Địa chỉ</label>
                      <input aria-label="Địa chỉ" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-700 border-b pb-1 mb-3 flex items-center gap-2"><CreditCard size={16}/> Thông tin Thanh toán</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Điều khoản thanh toán</label>
                      <select aria-label="Điều khoản thanh toán" className="w-full px-3 py-2 border rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-100 outline-none" value={form.payment_terms} onChange={e => setForm({...form, payment_terms: e.target.value})}>
                        <option value="Thanh toán ngay">Thanh toán ngay</option>
                        <option value="15 ngày">15 ngày</option>
                        <option value="30 ngày">30 ngày</option>
                        <option value="45 ngày">45 ngày</option>
                        <option value="60 ngày">60 ngày</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngân hàng</label>
                      <input aria-label="Ngân hàng" type="text" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-100 outline-none" value={form.bank_name} onChange={e => setForm({...form, bank_name: e.target.value})} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tài khoản</label>
                      <input aria-label="Số tài khoản" type="text" className="w-full px-3 py-2 border rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-100 outline-none" value={form.bank_account} onChange={e => setForm({...form, bank_account: e.target.value})} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
                <button onClick={() => setShowModal(false)} className="max-md:min-h-11 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="max-md:min-h-11 px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition">
                  {saving ? 'Đang lưu...' : <><Save className="w-4 h-4"/> Lưu thông tin</>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL HỒ SƠ PHÁP LÝ */}
        {docModalSupplier && (
          <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400"/> Hồ sơ pháp lý: {docModalSupplier.supplier_name}
                </h3>
                <button onClick={() => setDocModalSupplier(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
              </div>
              
              <div className="p-6 flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* CỘT TRÁI: FORM UPLOAD */}
                <div className="md:col-span-1 bg-slate-50 p-4 rounded-xl border border-slate-200 h-fit">
                  <h4 className="font-bold text-slate-700 mb-3 border-b pb-1">Nộp hồ sơ mới</h4>
                  <form onSubmit={handleUploadDoc} className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-600">Loại giấy tờ</label>
                      <select aria-label="Loại giấy tờ" className="w-full border p-2 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-100" value={docForm.type} onChange={e => setDocForm({...docForm, type: e.target.value})}>
                        <option value="ATTP">Giấy chứng nhận ATTP</option>
                        <option value="HACCP">Chứng nhận HACCP</option>
                        <option value="BUSINESS_LICENSE">Giấy phép kinh doanh</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">Số giấy phép</label>
                      <input aria-label="Số giấy phép" type="text" required className="w-full border p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100" value={docForm.number} onChange={e => setDocForm({...docForm, number: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">Ngày hết hạn</label>
                      <input aria-label="Ngày hết hạn" type="date" required className="w-full border p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-100" value={docForm.expiry} onChange={e => setDocForm({...docForm, expiry: e.target.value})} />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">File đính kèm</label>
                      <input aria-label="File đính kèm" type="file" name="file" accept="image/*,.pdf" className="w-full border p-2 rounded-lg text-sm bg-white" />
                    </div>
                    <button type="submit" disabled={uploading} className="max-md:min-h-11 w-full py-2 bg-emerald-600 text-white font-bold rounded-lg flex justify-center gap-2 hover:bg-emerald-700 transition">
                      <Upload size={16} /> {uploading ? 'Đang lưu...' : 'Lưu Hồ sơ'}
                    </button>
                  </form>
                </div>

                {/* CỘT PHẢI: DANH SÁCH HỒ SƠ */}
                <div className="md:col-span-2 border rounded-xl overflow-hidden shadow-sm h-fit">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="p-3">Loại giấy</th>
                        <th className="p-3">Số giấy</th>
                        <th className="p-3">Hết hạn</th>
                        <th className="p-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {docError ? (
                        <tr>
                          <td colSpan="4" className="p-4">
                            <ErrorState title="Lỗi tải hồ sơ" message={docError} onRetry={() => fetchSupplierDocs(docModalSupplier.supplier_id)} />
                          </td>
                        </tr>
                      ) : docLoading ? (
                        <tr>
                          <td colSpan="4" className="p-4">
                            <LoadingState rows={3} variant="row" label="Đang tải hồ sơ..." />
                          </td>
                        </tr>
                      ) : supplierDocs.length === 0 ? (
                        <tr>
                          <td colSpan="4" className="p-4">
                            <EmptyState icon={ShieldAlert} title="Chưa có hồ sơ nào" size="sm" description="Vui lòng nộp thêm giấy tờ pháp lý cho NCC này." />
                          </td>
                        </tr>
                      ) : supplierDocs.map(doc => {
                        const isExpired = new Date(doc.expiry_date) < new Date();
                        return (
                          <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3 font-semibold text-slate-800">{doc.document_type}</td>
                            <td className="p-3">{doc.document_number}</td>
                            <td className="p-3">{doc.expiry_date ? new Date(doc.expiry_date).toLocaleDateString('vi-VN') : '-'}</td>
                            <td className="p-3">
                              {isExpired ? (
                                <span className="flex items-center gap-1 text-rose-600 font-bold text-xs bg-rose-50 px-2 py-1 rounded w-fit"><AlertTriangle size={12}/> Hết hạn</span>
                              ) : (
                                <span className="flex items-center gap-1 text-emerald-600 font-bold text-xs bg-emerald-50 px-2 py-1 rounded w-fit"><CheckCircle size={12}/> Hợp lệ</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}