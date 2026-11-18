import React, { useState, useEffect } from 'react';
import { Calculator, Plus, Minus, Search, Save, TrendingUp, TrendingDown, RefreshCw, Utensils } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import {
  HOSPITAL_DEPARTMENTS,
  CLINICAL_MEAL_SESSIONS,
  HOSPITAL_DIET_ITEMS,
} from './hospitalDietCatalog.mjs';

export default function MealPortionAdjustment() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const [form, setForm] = useState({
    date: vietnamDate(),
    department: HOSPITAL_DEPARTMENTS[0].name,
    sessionLabel: CLINICAL_MEAL_SESSIONS[2].label,
    dietCode: 'HP01A-12',
    type: 'DECREASE', // INCREASE | DECREASE
    quantity: 1,
    reason: '',
  });

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_meal_adjustments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      setHistory(data || []);
    } catch (err: any) {
      toast.error('Lỗi tải lịch sử: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.department.trim()) return toast.warning('Vui lòng chọn Khoa/Phòng!');
    if (form.quantity <= 0) return toast.warning('Số lượng phải lớn hơn 0!');

    setSaving(true);
    try {
      const realQty = form.type === 'INCREASE' ? form.quantity : -form.quantity;

      const { error } = await supabase.from('hnm_meal_adjustments').insert([
        {
          adjustment_date: form.date,
          department_name: form.department.trim(),
          meal_type: `${form.sessionLabel} [${form.dietCode}]`,
          quantity: realQty,
          reason: form.reason.trim(),
        },
      ]);

      if (error) throw error;

      toast.success(
        `Đã ghi nhận ${form.type === 'INCREASE' ? 'tăng' : 'giảm'} ${form.quantity} suất ${form.dietCode}!`
      );
      setForm({ ...form, quantity: 1, reason: '' });
      fetchHistory();
    } catch (err: any) {
      toast.error('Lỗi lưu điều chỉnh: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Điều Chỉnh Suất Ăn Bệnh Lý (Zalo / Khoa Phòng)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Ghi nhận tăng/giảm suất ăn đột xuất theo 22 khoa, 6 khung giờ & mã chế độ ăn chuẩn Bạch Mai CS2
          </p>
        </div>
        <button
          onClick={fetchHistory}
          className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-800 border-b pb-3 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-blue-600" /> Lập phiếu điều chỉnh sát giờ
            </h2>

            <div>
              <label className="text-sm font-semibold text-slate-700">Ngày áp dụng</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full rounded-lg border p-2 text-sm"
                required
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">Khoa lâm sàng (22 khoa CSNB)</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1 w-full rounded-lg border p-2 text-sm"
                required
              >
                {HOSPITAL_DEPARTMENTS.map((dept) => (
                  <option key={dept.hisCode} value={dept.name}>
                    {dept.stt}. {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-slate-700">Khung giờ ăn</label>
                <select
                  value={form.sessionLabel}
                  onChange={(e) => setForm({ ...form, sessionLabel: e.target.value })}
                  className="mt-1 w-full rounded-lg border p-2 text-sm"
                >
                  {CLINICAL_MEAL_SESSIONS.map((s) => (
                    <option key={s.sessionCode} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Mã chế độ ăn</label>
                <input
                  type="text"
                  list="adjust-diet-codes"
                  value={form.dietCode}
                  onChange={(e) => setForm({ ...form, dietCode: e.target.value })}
                  className="mt-1 w-full rounded-lg border p-2 text-sm font-mono font-bold"
                  placeholder="VD: HP01A-18"
                  required
                />
                <datalist id="adjust-diet-codes">
                  {Object.keys(HOSPITAL_DIET_ITEMS).map((code) => (
                    <option key={code} value={code} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-slate-700">Loại biến động</label>
                <div className="flex mt-1 rounded-lg border overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'INCREASE' })}
                    className={`flex-1 py-2 text-sm font-bold flex justify-center gap-1 ${
                      form.type === 'INCREASE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-50 text-slate-500'
                    }`}
                  >
                    <TrendingUp size={16} /> Bổ sung
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'DECREASE' })}
                    className={`flex-1 py-2 text-sm font-bold flex justify-center gap-1 ${
                      form.type === 'DECREASE' ? 'bg-rose-100 text-rose-700' : 'bg-slate-50 text-slate-500'
                    }`}
                  >
                    <TrendingDown size={16} /> Báo hủy
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Số lượng (Suất)</label>
                <input
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border p-2 text-sm font-bold text-center"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">Tên người bệnh & Lý do (Tin nhắn Zalo)</label>
              <textarea
                placeholder="VD: Khoa Hô hấp xin hủy 01 HP01 bữa 18h NB Lê Thị Ngố (xuất viện)..."
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className="mt-1 w-full rounded-lg border p-2 text-sm h-20 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Gửi điều chỉnh xuống Bếp B1'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full">
            <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center">
              <h2 className="font-bold flex items-center gap-2">
                <Search className="w-5 h-5" /> Nhật ký biến động suất ăn bệnh lý gần đây
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="p-3">Ngày</th>
                    <th className="p-3">Khoa / Phòng</th>
                    <th className="p-3">Khung giờ & Mã chế độ</th>
                    <th className="p-3 text-center">Biến động</th>
                    <th className="p-3">Chi tiết người bệnh / Lý do</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500">
                        Đang tải dữ liệu...
                      </td>
                    </tr>
                  ) : history.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500">
                        Chưa có dữ liệu điều chỉnh.
                      </td>
                    </tr>
                  ) : (
                    history.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-3 font-medium text-slate-800 whitespace-nowrap">
                          {new Date(item.adjustment_date).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="p-3 font-bold text-blue-600">{item.department_name}</td>
                        <td className="p-3 font-mono text-xs font-bold text-slate-700">{item.meal_type}</td>
                        <td className="p-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                              item.quantity > 0
                                ? 'bg-emerald-100 text-emerald-700'
                                : item.quantity < 0
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {item.quantity > 0 ? <Plus size={14} /> : item.quantity < 0 ? <Minus size={14} /> : null}
                            {item.quantity === 0 ? 'Đổi mã' : `${Math.abs(item.quantity)} suất`}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 max-w-[260px] truncate" title={item.reason}>
                          {item.reason || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}