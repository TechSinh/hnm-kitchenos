import React, { useState, useEffect, useMemo } from 'react';
import { Building2, Plus, Search, Edit2, Trash2, X, Save, Phone, Mail, MapPin } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const EMPTY_FORM = { supplier_name: '', phone: '', email: '', address: '', status: 'ACTIVE' };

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
    return suppliers.filter(s => s.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) || s.phone?.includes(searchTerm));
  }, [suppliers, searchTerm]);

  const handleSave = async () => {
    if (!form.supplier_name.trim()) return toast.warning('Vui lòng nhập tên Nhà cung cấp!');
    setSaving(true);
    try {
      const payload = {
        supplier_name: form.supplier_name.trim(),
        phone: form.phone || '',
        email: form.email || '',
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
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Building2 className="w-7 h-7 text-blue-600" /> Quản lý Nhà cung cấp</h1>
          <p className="text-slate-500 mt-1 text-sm">Danh bạ đối tác cung ứng nguyên vật liệu cho HNM.</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm NCC
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên hoặc SĐT..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white">
            <tr>
              <th className="px-4 py-3 font-semibold">Tên Nhà cung cấp</th>
              <th className="px-4 py-3 font-semibold">Liên hệ</th>
              <th className="px-4 py-3 font-semibold">Địa chỉ</th>
              <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-8 text-slate-500">Đang tải...</td></tr>
            ) : filteredSuppliers.map(sup => (
              <tr key={sup.supplier_id} className="hover:bg-slate-50 transition">
                <td className="px-4 py-3 font-bold text-slate-800">{sup.supplier_name}</td>
                <td className="px-4 py-3 text-slate-600">
                  <div className="flex items-center gap-1 text-xs"><Phone size={12}/> {sup.phone || '-'}</div>
                  <div className="flex items-center gap-1 text-xs mt-1"><Mail size={12}/> {sup.email || '-'}</div>
                </td>
                <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate text-xs" title={sup.address}><MapPin size={12} className="inline mr-1"/>{sup.address || '-'}</td>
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

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Building2 className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa NCC' : 'Thêm NCC'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Nhà cung cấp <span className="text-red-500">*</span></label>
                <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={form.supplier_name} onChange={e => setForm({...form, supplier_name: e.target.value})} placeholder="VD: Cty Thực phẩm Sạch" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Email</label>
                  <input type="email" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="VD: sales@ncc.vn" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Địa chỉ</label>
                <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={form.address} onChange={e => setForm({...form, address: e.target.value})} placeholder="Địa chỉ giao dịch" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                  <option value="ACTIVE">Đang hợp tác</option>
                  <option value="INACTIVE">Ngừng hợp tác</option>
                </select>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? 'Đang lưu...' : <><Save className="w-4 h-4"/> Lưu</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}