import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, Plus, Search, Edit2, Trash2, X, Save,
  RefreshCw, AlertTriangle, MapPin, Stethoscope
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
const EMPTY_FORM = { patient_code: '', full_name: '', department: 'ICU', bed_number: '', doctor_name: '' };

export default function PatientManager() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPatients(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPatients(); }, []);

  const filteredPatients = useMemo(() => {
    return patients.filter(p => 
      p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.patient_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.bed_number.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [patients, searchTerm]);

  const handleSave = async () => {
    if (!form.patient_code || !form.full_name || !form.bed_number) {
      return alert('Vui lòng nhập Mã BN, Họ tên và Số giường!');
    }
    setSaving(true);
    try {
      if (editingId) {
        const { error } = await supabase.from('patients').update(form).eq('patient_id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('patients').insert([form]);
        if (error) throw error;
      }
      setShowModal(false);
      fetchPatients();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await supabase.from('patients').delete().eq('patient_id', deleteTarget.patient_id);
      setDeleteTarget(null);
      fetchPatients();
    } catch (err) {
      alert("Lỗi: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Quản lý Bệnh nhân
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Danh mục bệnh nhân nội trú phục vụ y lệnh dinh dưỡng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchPatients} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Bệnh nhân
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên, mã BN, giường..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã BN</th>
                <th className="px-4 py-3 font-semibold">Họ và Tên</th>
                <th className="px-4 py-3 font-semibold">Khoa / Phòng</th>
                <th className="px-4 py-3 font-semibold text-center">Số giường</th>
                <th className="px-4 py-3 font-semibold">Bác sĩ điều trị</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredPatients.map(p => (
                <tr key={p.patient_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-mono font-bold text-blue-600">{p.patient_code}</td>
                  <td className="px-4 py-3 font-bold text-slate-800">{p.full_name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-semibold flex items-center gap-1 w-fit">
                      <MapPin className="w-3 h-3"/> {p.department}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-rose-600">{p.bed_number}</td>
                  <td className="px-4 py-3 text-slate-600 flex items-center gap-1 mt-1"><Stethoscope className="w-3.5 h-3.5"/> {p.doctor_name || '-'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => { setForm(p); setEditingId(p.patient_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Bệnh nhân' : 'Thêm Bệnh nhân'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã Bệnh nhân <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.patient_code} onChange={e => setForm({...form, patient_code: e.target.value})} placeholder="VD: BN001" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Họ và Tên <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} placeholder="VD: Nguyễn Văn A" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Khoa / Phòng</label>
                  <select className={INPUT_CLS} value={form.department} onChange={e => setForm({...form, department: e.target.value})}>
                    <option>ICU</option><option>Tim Mạch</option><option>Nội Thận</option><option>Tiêu Hóa</option><option>Ngoại Khoa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số giường <span className="text-red-500">*</span></label>
                  <input type="text" className={INPUT_CLS} value={form.bed_number} onChange={e => setForm({...form, bed_number: e.target.value})} placeholder="VD: G.12" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Bác sĩ điều trị</label>
                <input type="text" className={INPUT_CLS} value={form.doctor_name} onChange={e => setForm({...form, doctor_name: e.target.value})} placeholder="VD: BS. Trần Minh" />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa bệnh nhân?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa <strong>{deleteTarget.full_name}</strong> khỏi danh mục?</p>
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