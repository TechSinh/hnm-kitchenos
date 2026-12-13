// src/features/staff-management/components/KPIEvaluation.jsx
import React, { useState, useEffect } from 'react';
import { Award, Plus, Loader2, AlertOctagon, CheckCircle2, RefreshCw, Link2 } from 'lucide-react';
// 🟢 Sửa: lùi 3 cấp
import { supabase } from '../../../lib/supabase';
import { toast } from 'sonner';

export default function KPIEvaluation() {
  const [evaluations, setEvaluations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [syncMonth, setSyncMonth] = useState(() => {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${d.getFullYear()}-${mm}`;
  });
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const [syncError, setSyncError] = useState('');

  const [form, setForm] = useState({
    period_month_year: new Date().toISOString().slice(0, 7),
    employee_id: '',
    kpi_score: 80,
    sla_score: 80,
    has_fatal_food_safety_offense: false,
    has_fatal_work_safety_offense: false,
    has_data_fraud: false
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resEval, resEmp] = await Promise.all([
        supabase.from('hnm_kpi_sla_evaluations').select('*').order('period_month_year', { ascending: false }),
        supabase.from('hnm_employees').select('employee_id, full_name').eq('status', 'ACTIVE')
      ]);
      if (resEval.error) throw resEval.error;
      if (resEmp.error) throw resEmp.error;
      setEvaluations(resEval.data || []);
      setEmployees(resEmp.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.employee_id) return toast.warning("Vui lòng chọn nhân viên!");
    if (form.kpi_score < 0 || form.kpi_score > 100 || form.sla_score < 0 || form.sla_score > 100) {
      return toast.warning("Điểm số phải từ 0 đến 100!");
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('hnm_kpi_sla_evaluations').upsert({
        period_month_year: form.period_month_year,
        employee_id: form.employee_id,
        kpi_score: Number(form.kpi_score),
        sla_score: Number(form.sla_score),
        has_fatal_food_safety_offense: form.has_fatal_food_safety_offense,
        has_fatal_work_safety_offense: form.has_fatal_work_safety_offense,
        has_data_fraud: form.has_data_fraud
      }, { onConflict: 'period_month_year, employee_id' });

      if (error) throw error;
      toast.success("Đã lưu đánh giá KPI!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncToFund = async () => {
    if (!/^\d{4}-\d{2}$/.test(syncMonth)) {
      toast.warning("Vui lòng chọn đúng tháng KPI (YYYY-MM).");
      return;
    }

    setSyncing(true);
    setSyncResult(null);
    setSyncError('');

    try {
      const { data, error } = await supabase.rpc('fn_kpi_sync_from_legacy', {
        p_period_month: syncMonth,
        p_force_role: null
      });

      if (error) throw error;

      const payload = (data && typeof data === 'object') ? data : {};
      const soDong = payload.legacy_rows ?? 0;

      setSyncResult(payload);
      toast.success(`Đã đồng bộ ${soDong} bản ghi điểm sang quỹ TL.04.`);
    } catch (err) {
      const msg = (err && err.message) ? err.message : "Lỗi không xác định khi đồng bộ.";
      setSyncError(msg);
      toast.error("Đồng bộ thất bại — xem khung đỏ bên dưới.");
    } finally {
      setSyncing(false);
    }
  };

  const hasFatal = form.has_fatal_food_safety_offense || form.has_fatal_work_safety_offense || form.has_data_fraud;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Award className="text-blue-600 w-7 h-7" /> Đánh giá KPI/SLA (ĐG.01 - 70/30)
        </h1>
        <p className="text-sm text-slate-500 mt-1">Tự động xếp Loại D nếu vi phạm Điểm liệt ATTP/An toàn.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: FORM ĐÁNH GIÁ + ĐỒNG BỘ QUỸ */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border">
            <h2 className="font-bold text-slate-800 mb-4">Phiếu Đánh giá Tháng</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Kỳ đánh giá</label>
                <input aria-label="Kỳ đánh giá" type="month" value={form.period_month_year} onChange={(e) => setForm({ ...form, period_month_year: e.target.value })} className="w-full mt-1 p-2 border rounded-lg text-sm font-bold" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Nhân viên</label>
                <select aria-label="Nhân viên" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full mt-1 p-2 border rounded-lg text-sm">
                  <option value="">-- Chọn NV --</option>
                  {employees.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border">
                <div>
                  <label className="text-xs font-bold text-blue-600 uppercase">Điểm KPI (70%)</label>
                  <input aria-label="Điểm KPI (70%)" type="number" min="0" max="100" value={form.kpi_score} onChange={(e) => setForm({ ...form, kpi_score: e.target.value })} className="w-full mt-1 p-2 border rounded-lg text-sm font-bold text-center" />
                </div>
                <div>
                  <label className="text-xs font-bold text-blue-600 uppercase">Điểm SLA (30%)</label>
                  <input aria-label="Điểm SLA (30%)" type="number" min="0" max="100" value={form.sla_score} onChange={(e) => setForm({ ...form, sla_score: e.target.value })} className="w-full mt-1 p-2 border rounded-lg text-sm font-bold text-center" />
                </div>
              </div>

              {/* KHU VỰC ĐIỂM LIỆT */}
              <div className={`p-3 rounded-lg border-2 transition-colors ${hasFatal ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'}`}>
                <label className="text-xs font-bold text-rose-600 uppercase flex items-center gap-1 mb-2"><AlertOctagon size={14}/> Điểm liệt (Tự động Loại D)</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={form.has_fatal_food_safety_offense} onChange={(e) => setForm({ ...form, has_fatal_food_safety_offense: e.target.checked })} className="w-4 h-4 text-rose-600 rounded" />
                    Vi phạm An toàn Thực phẩm (ISO 22000)
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={form.has_fatal_work_safety_offense} onChange={(e) => setForm({ ...form, has_fatal_work_safety_offense: e.target.checked })} className="w-4 h-4 text-rose-600 rounded" />
                    Vi phạm An toàn Lao động
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input type="checkbox" checked={form.has_data_fraud} onChange={(e) => setForm({ ...form, has_data_fraud: e.target.checked })} className="w-4 h-4 text-rose-600 rounded" />
                    Gian lận Dữ liệu (Báo cáo sai)
                  </label>
                </div>
              </div>

              <button type="submit" disabled={saving} className={`max-md:min-h-11 w-full py-2.5 text-white rounded-lg font-bold flex justify-center gap-2 ${hasFatal ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'}`}>
                {saving ? <Loader2 className="animate-spin w-4 h-4"/> : <Plus className="w-4 h-4"/>} Chốt Đánh giá
              </button>
            </form>
          </div>

          {/* THẺ THỨ 2: CẦU NỐI SANG QUỸ TL.04 */}
          <div className="bg-white p-5 rounded-xl shadow-sm border">
            <h2 className="font-bold text-slate-800 flex items-center gap-2">
              <Link2 size={16} className="text-indigo-600" /> Đồng bộ sang quỹ TL.04
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-3">
              Đẩy điểm đã chốt sang bảng quỹ thưởng. Kỳ đang ở trạng thái SETTLED/LOCKED sẽ bị Van 1 chặn.
            </p>

            <label className="text-xs font-bold text-slate-500 uppercase">Tháng đồng bộ</label>
            <input aria-label="Tháng đồng bộ"
              type="month"
              value={syncMonth}
              onChange={(e) => setSyncMonth(e.target.value)}
              disabled={syncing}
              className="w-full mt-1 p-2 border rounded-lg text-sm font-bold"
            />

            <button
              type="button"
              onClick={() => setSyncMonth(form.period_month_year)}
              disabled={syncing}
              className="mt-2 max-md:min-h-11 text-xs font-bold text-blue-600 hover:text-blue-800 underline disabled:opacity-50"
            >
              Lấy đúng kỳ đang chọn ở phiếu bên trên ({form.period_month_year})
            </button>

            <button
              type="button"
              onClick={handleSyncToFund}
              disabled={syncing}
              className="max-md:min-h-11 w-full mt-3 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold flex justify-center gap-2 disabled:opacity-60"
            >
              {syncing ? <Loader2 className="animate-spin w-4 h-4"/> : <RefreshCw className="w-4 h-4"/>}
              {syncing ? "Đang đồng bộ..." : "Đồng bộ sang quỹ TL.04"}
            </button>

            {syncError !== '' && (
              <div className="mt-3 p-3 rounded-lg border-2 border-rose-300 bg-rose-50 text-rose-700 text-xs font-semibold break-words">
                {syncError}
              </div>
            )}

            {syncResult && syncError === '' && (
              <div className="mt-3 p-3 rounded-lg border-2 border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold">
                <div className="flex items-center gap-1 mb-1">
                  <CheckCircle2 size={14} /> Đồng bộ hoàn tất
                </div>
                <div>Kỳ: {syncResult.period_code || syncMonth}</div>
                <div>Trạng thái kỳ: {syncResult.period_status || 'OPEN'}</div>
                <div>Số bản ghi đã nạp: {syncResult.legacy_rows ?? 0}</div>
                <div>Vai trò ghi nhận: {syncResult.role || 'KHONG_XAC_DINH'}</div>
                <div className="mt-1 text-emerald-700 font-normal">
                  Mở menu <span className="font-bold">KPI/Bonus</span> để kiểm tra điểm và chi thưởng.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: BẢNG LỊCH SỬ ĐÁNH GIÁ */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border overflow-hidden h-fit">
          <div className="p-4 bg-slate-800 text-white font-bold">Lịch sử Đánh giá</div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 border-b">
              <tr>
                <th className="p-3">Kỳ</th>
                <th className="p-3">Nhân viên</th>
                <th className="p-3 text-center">KPI</th>
                <th className="p-3 text-center">SLA</th>
                <th className="p-3 text-center">Tổng điểm</th>
                <th className="p-3 text-center">Xếp loại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="p-8 text-center"><Loader2 className="animate-spin mx-auto text-blue-500"/></td></tr>
              ) : evaluations.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-500">Chưa có dữ liệu đánh giá.</td></tr>
              ) : (
                evaluations.map(evalItem => {
                  const emp = employees.find(e => e.employee_id === evalItem.employee_id);
                  let badgeColor = 'bg-slate-100 text-slate-600';
                  if (evalItem.final_grade === 'A') badgeColor = 'bg-emerald-100 text-emerald-700';
                  if (evalItem.final_grade === 'B') badgeColor = 'bg-blue-100 text-blue-700';
                  if (evalItem.final_grade === 'C') badgeColor = 'bg-amber-100 text-amber-700';
                  if (evalItem.final_grade === 'D') badgeColor = 'bg-rose-100 text-rose-700 font-black';

                  return (
                    <tr key={evalItem.eval_id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-700">{evalItem.period_month_year}</td>
                      <td className="p-3 font-semibold">{emp?.full_name || evalItem.employee_id}</td>
                      <td className="p-3 text-center">{evalItem.kpi_score}</td>
                      <td className="p-3 text-center">{evalItem.sla_score}</td>
                      <td className="p-3 text-center font-bold text-indigo-600">{evalItem.total_score}</td>
                      <td className="p-3 text-center">
                        <span className={`px-3 py-1 rounded-md text-sm ${badgeColor}`}>{evalItem.final_grade}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}