import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Search, Edit2, Trash2, X, Save, ShieldCheck, Phone, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const ROLES = {
  ADMIN: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  CASHIER: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  CHEF: { label: 'Đầu bếp', color: 'bg-amber-100 text-amber-700' },
  WAREHOUSE: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' });

  const fetchStaff = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (!error) setStaff(data);
    setLoading(false);
  };

  useEffect(() => { fetchStaff(); }, []);

  const filteredStaff = staff.filter(s => s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.phone?.includes(searchTerm));

  const handleSave = async () => {
    if (!form.full_name) return alert('Nhập tên nhân viên!');
    if (editingId) {
      await supabase.from('users').update(form).eq('user_id', editingId);
    } else {
      await supabase.from('users').insert([form]);
    }
    setShowModal(false);
    fetchStaff();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Xóa nhân sự này?')) {
      await supabase.from('users').delete().eq('user_id', id);
      fetchStaff();
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await supabase.from('users').update({ status: newStatus }).eq('user_id', user.user_id);
    setStaff(prev => prev.map(s => s.user_id === user.user_id ? { ...s, status: newStatus } : s));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Phân quyền truy cập hệ thống HNM KitchenOS</p>
        </div>
        <button onClick={() => { setForm({ full_name: '', role_code: 'CASHIER', phone: '', status: 'ACTIVE' }); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><UserPlus className="w-4 h-4" /> Thêm Nhân sự</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên hoặc SĐT..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b text-slate-600">
            <tr>
              <th className="px-4 py-3 font-semibold">Họ và Tên</th>
              <th className="px-4 py-3 font-semibold">Vai trò</th>
              <th className="px-4 py-3 font-semibold">Số điện thoại</th>
              <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
              <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan="5" className="p-8 text-center text-slate-500">Đang tải...</td></tr> : 
             filteredStaff.map(user => (
              <tr key={user.user_id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-bold text-slate-800">{user.full_name}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${ROLES[user.role_code]?.color || 'bg-slate-100'}`}>
                    <ShieldCheck className="w-3.5 h-3.5" /> {ROLES[user.role_code]?.label || user.role_code}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600"><div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400"/> {user.phone || 'Chưa cập nhật'}</div></td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => toggleStatus(user)} className={`text-xs px-2.5 py-1 rounded-full font-bold transition ${user.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {user.status === 'ACTIVE' ? '● Hoạt động' : '○ Đã khóa'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => { setForm(user); setEditingId(user.user_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                  <button onClick={() => handleDelete(user.user_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Nhân sự' : 'Thêm Nhân sự'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên</label>
                <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Vai trò / Phân quyền</label>
                <select className={INPUT_CLS} value={form.role_code} onChange={e => setForm({...form, role_code: e.target.value})}>
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                <input type="text" className={INPUT_CLS} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}