import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, UserPlus, Search, Edit2, Trash2, X, Save,
  ShieldCheck, Phone, CheckCircle, AlertTriangle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { normalizeRole, INPUT_CLS } from '../../utils/formatters';

// CHUẨN HÓA MÃ QUYỀN (Khớp 100% với Sidebar.jsx)
const ROLES = {
  admin: { label: 'Quản trị viên', color: 'bg-rose-100 text-rose-700' },
  manager: { label: 'Quản lý chung', color: 'bg-orange-100 text-orange-700' },
  chef: { label: 'Bếp trưởng', color: 'bg-amber-100 text-amber-700' },
  cashier: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  warehouse: { label: 'Thủ kho', color: 'bg-emerald-100 text-emerald-700' },
  accountant: { label: 'Kế toán', color: 'bg-purple-100 text-purple-700' },
};

const EMPTY_FORM = { full_name: '', role_code: 'cashier', phone: '', status: 'ACTIVE' };

export default function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setStaff(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, []);

  const filteredStaff = useMemo(() => {
    return staff.filter(s => 
      s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      s.phone?.includes(searchTerm)
    );
  }, [staff, searchTerm]);

  const handleSave = async () => {
    if (!form.full_name) return alert('Nhập tên nhân viên!');
    
    setSaving(true);
    try {
      // Luôn lưu role_code ở dạng chữ thường (chuẩn Sidebar)
      const payload = { 
        ...form, 
        role_code: form.role_code.toLowerCase().trim() 
      };

      if (editingId) {
        const { error } = await supabase.from('users').update(payload).eq('user_id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('users').insert([payload]);
        if (error) throw error;
      }
      setShowModal(false);
      fetchStaff();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await supabase.from('users').delete().eq('user_id', deleteTarget.user_id);
      setDeleteTarget(null);
      fetchStaff();
    } catch (err) {
      alert("Lỗi khi xóa: " + err.message);
    }
  };

  const toggleStatus = async (user) => {
    const newStatus = user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await supabase.from('users').update({ status: newStatus }).eq('user_id', user.user_id);
    setStaff(prev => prev.map(s => s.user_id === user.user_id ? { ...s, status: newStatus } : s));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Users className="w-7 h-7 text-blue-600" /> Quản lý Nhân sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Phân quyền truy cập hệ thống HNM KitchenOS</p>
        </div>
        <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><UserPlus className="w-4 h-4" /> Thêm Nhân sự</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên hoặc SĐT..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white">
            <tr><th className="px-4 py-3 font-semibold">Họ và Tên</th><th className="px-4 py-3 font-semibold">Vai trò</th><th className="px-4 py-3 font-semibold">Số điện thoại</th><th className="px-4 py-3 font-semibold text-center">Trạng thái</th><th className="px-4 py-3 font-semibold text-right">Thao tác</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (<tr><td colSpan="5" className="p-8 text-center text-slate-500">Đang tải...</td></tr>) : 
             filteredStaff.map(user => {
              // Chuẩn hóa quyền trước khi hiển thị UI
              const normalizedRole = normalizeRole(user.role_code);
              const roleInfo = ROLES[normalizedRole] || { label: user.role_code, color: 'bg-slate-100' };
              
              return (
                <tr key={user.user_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{user.full_name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${roleInfo.color}`}>
                      <ShieldCheck className="w-3.5 h-3.5" /> {roleInfo.label}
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
                    <button onClick={() => setDeleteTarget(user)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL THÊM/SỬA NHÂN SỰ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Nhân sự' : 'Thêm Nhân sự'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên</label>
                <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Vai trò / Phân quyền</label>
                <select className={INPUT_CLS + " font-bold"} value={form.role_code} onChange={e => setForm({...form, role_code: e.target.value})}>
                  {Object.entries(ROLES).map(([key, value]) => (
                    <option key={key} value={key}>{value.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label>
                <input type="text" className={INPUT_CLS} value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="VD: 0905.123.456" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa nhân sự?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa <strong>{deleteTarget.full_name}</strong> khỏi hệ thống?</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}