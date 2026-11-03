import { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Search, Plus, Camera, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function InspectionAndPenalty() {
  const [penalties, setPenalties] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    user_id: '',
    area: '',
    error_type: '',
    rule_reference: '',
    amount: 0,
    notes: '',
    status: 'APPLIED' // Mặc định áp dụng luôn
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resPen, resUser] = await Promise.all([
        supabase.from('penalties').select('*, users(full_name, role_code)').order('created_at', { ascending: false }),
        supabase.from('users').select('*').eq('status', 'ACTIVE')
      ]);
      setPenalties(resPen.data || []);
      setUsers(resUser.data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async () => {
    if (!form.user_id || !form.error_type || !form.amount) return toast.warning('Vui lòng nhập đủ thông tin!');
    setSaving(true);
    try {
      const { error } = await supabase.from('penalties').insert([{
        user_id: form.user_id,
        error_type: form.error_type,
        rule_reference: form.rule_reference,
        amount: Number(form.amount),
        notes: form.notes,
        status: 'APPLIED'
      }]);
      if (error) throw error;
      toast.success('Đã lưu biên bản xử phạt!');
      setIsModalOpen(false);
      setForm({ user_id: '', area: '', error_type: '', rule_reference: '', amount: 0, notes: '', status: 'APPLIED' });
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const kpis = {
    total: penalties.length,
    penaltySum: penalties.reduce((sum, p) => sum + Number(p.amount), 0),
    warnings: penalties.filter(p => p.amount === 0).length
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-red-500" /> Nhật ký Kiểm tra & Xử phạt
          </h1>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận vi phạm và tự động trừ vào lương nhân viên.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} className="px-3 py-2 bg-white border rounded-lg"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
          <button onClick={() => setIsModalOpen(true)} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <Plus size={18} /> Lập Biên bản mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số vi phạm</p>
          <p className="text-3xl font-black text-slate-800">{kpis.total} <span className="text-sm font-medium text-slate-500">vụ</span></p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl shadow-sm border border-amber-200">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Camera size={14}/> Nhắc nhở (Không phạt)</p>
          <p className="text-3xl font-black text-amber-600">{kpis.warnings} <span className="text-sm font-medium text-amber-500">vụ</span></p>
        </div>
        <div className="bg-red-50 p-5 rounded-2xl shadow-sm border border-red-200">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Tổng tiền phạt</p>
          <p className="text-3xl font-black text-red-600">{kpis.penaltySum.toLocaleString('vi-VN')} đ</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left text-sm whitespace-normal">
          <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
            <tr>
              <th className="p-4 w-48">Nhân viên</th>
              <th className="p-4 w-48">Lỗi vi phạm</th>
              <th className="p-4 w-72">Căn cứ quy tắc</th>
              <th className="p-4 text-center">Ngày</th>
              <th className="p-4 text-right">Mức phạt</th>
              <th className="p-4 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải...</td></tr>
            ) : penalties.map(v => (
              <tr key={v.penalty_id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4">
                  <div className="font-bold text-slate-800">{v.users?.full_name}</div>
                  <div className="text-xs text-blue-600 font-medium mt-1">{v.users?.role_code}</div>
                </td>
                <td className="p-4 font-semibold text-red-600">{v.error_type}</td>
                <td className="p-4 text-xs text-slate-500 italic bg-slate-50/50">{v.rule_reference || '-'}</td>
                <td className="p-4 text-center font-bold text-slate-700">{new Date(v.penalty_date).toLocaleDateString('vi-VN')}</td>
                <td className="p-4 text-right font-black text-red-600">
                  {v.amount > 0 ? `-${v.amount.toLocaleString()} đ` : 'Nhắc nhở'}
                </td>
                <td className="p-4 text-center">
                   <span className="text-emerald-600 text-xs font-bold">● Đã trừ lương</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Lập Biên bản Vi phạm</h2>
                <p className="text-slate-300 text-sm mt-1">Khoản phạt sẽ tự động trừ vào lương tháng này</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Nhân viên vi phạm <span className="text-red-500">*</span></label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5" value={form.user_id} onChange={e => setForm({...form, user_id: e.target.value})}>
                    <option value="">-- Chọn nhân viên --</option>
                    {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khu vực xảy ra</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Hầm B1..." value={form.area} onChange={e => setForm({...form, area: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Lỗi vi phạm <span className="text-red-500">*</span></label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold text-red-600" placeholder="VD: Mất tem mác thực phẩm" value={form.error_type} onChange={e => setForm({...form, error_type: e.target.value})} />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Mức phạt (VNĐ) <span className="text-red-500">*</span></label>
                  <input type="number" className="w-full border border-slate-300 rounded-lg p-2.5 font-bold text-blue-600" placeholder="VD: 100000" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Căn cứ quy tắc</label>
                <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Quy tắc 01: 100% thực phẩm phải có tem..." value={form.rule_reference} onChange={e => setForm({...form, rule_reference: e.target.value})} />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú thêm</label>
                <textarea rows="2" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="Đã nhắc nhở..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-6 py-2 text-sm font-bold text-white bg-red-600 rounded-lg flex items-center gap-2">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Lưu Biên bản'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}