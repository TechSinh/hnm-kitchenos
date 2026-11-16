import React, { useState, useEffect, useMemo } from 'react';
import {
  Award, Plus, Loader2, AlertOctagon, CheckCircle2,
  Save, Calendar, AlertTriangle, Banknote,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

// =============================================================
// CONFIG — Sửa ở đây nếu chính sách thưởng thay đổi
// =============================================================
const KPI_BONUS_RULES = {
  A: 500_000,
  B: 300_000,
  C: 100_000,
  D: 0,
};

const GRADE_STYLES = {
  A: 'bg-emerald-100 text-emerald-700',
  B: 'bg-blue-100 text-blue-700',
  C: 'bg-amber-100 text-amber-700',
  D: 'bg-rose-100 text-rose-700 font-black',
};

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

// =============================================================
// HELPERS — Mirror logic trigger fn_calculate_kpi_grade()
// để preview ngay trên form (không phải chờ server)
// =============================================================
function computeTotal({ kpi_score, sla_score }) {
  return Number(kpi_score) * 0.7 + Number(sla_score) * 0.3;
}

function computeGrade(f) {
  const hasFatal =
    f.has_fatal_food_safety_offense ||
    f.has_fatal_work_safety_offense ||
    f.has_data_fraud;
  if (hasFatal) return 'D';
  const t = computeTotal(f);
  if (t >= 90) return 'A';
  if (t >= 75) return 'B';
  if (t >= 60) return 'C';
  return 'D';
}

// =============================================================
// MAIN COMPONENT
// =============================================================
export default function KPIManager() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [employees, setEmployees] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingEval, setSavingEval] = useState(false);
  const [savingPayrollId, setSavingPayrollId] = useState(null);

  const [form, setForm] = useState({
    employee_id: '',
    kpi_score: 80,
    sla_score: 80,
    has_fatal_food_safety_offense: false,
    has_fatal_work_safety_offense: false,
    has_data_fraud: false,
  });

  // ---------- FETCH ----------
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [resEmp, resEval, resPay] = await Promise.all([
        supabase
          .from('hnm_employees')
          .select('employee_id, full_name, position_title')
          .eq('status', 'ACTIVE')
          .order('full_name'),
        supabase
          .from('hnm_kpi_sla_evaluations')
          .select('*')
          .eq('period_month_year', month),
        supabase
          .from('payrolls')
          .select('employee_id, month_year, kpi_bonus')
          .eq('month_year', month),
      ]);
      if (resEmp.error) throw resEmp.error;
      if (resEval.error) throw resEval.error;
      if (resPay.error) throw resPay.error;

      setEmployees(resEmp.data || []);
      setEvaluations(resEval.data || []);
      setPayrolls(resPay.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  // ---------- MERGE ROWS ----------
  const rows = useMemo(() => {
    return employees.map((emp) => ({
      ...emp,
      eval: evaluations.find((e) => e.employee_id === emp.employee_id) || null,
      payroll: payrolls.find((p) => p.employee_id === emp.employee_id) || null,
    }));
  }, [employees, evaluations, payrolls]);

  // ---------- SAVE EVALUATION ----------
  const handleSaveEval = async (e) => {
    e.preventDefault();
    if (!form.employee_id) return toast.warning('Vui lòng chọn nhân viên!');
    if (
      form.kpi_score < 0 || form.kpi_score > 100 ||
      form.sla_score < 0 || form.sla_score > 100
    ) {
      return toast.warning('Điểm số phải từ 0 đến 100!');
    }

    setSavingEval(true);
    try {
      const { error } = await supabase
        .from('hnm_kpi_sla_evaluations')
        .upsert(
          {
            period_month_year: month,
            employee_id: form.employee_id,
            kpi_score: Number(form.kpi_score),
            sla_score: Number(form.sla_score),
            has_fatal_food_safety_offense: form.has_fatal_food_safety_offense,
            has_fatal_work_safety_offense: form.has_fatal_work_safety_offense,
            has_data_fraud: form.has_data_fraud,
          },
          { onConflict: 'period_month_year,employee_id' }, // ✅ FIX: bỏ dấu cách
        );
      if (error) throw error;

      toast.success('Đã lưu đánh giá KPI!');
      setForm((f) => ({ ...f, employee_id: '' }));
      fetchData();
    } catch (err) {
      toast.error('Lỗi lưu đánh giá: ' + err.message);
    } finally {
      setSavingEval(false);
    }
  };

  // ---------- FINALIZE PAYROLL ----------
  const handleFinalizePayroll = async (row) => {
    if (!row.eval) return toast.warning('Chưa có đánh giá KPI cho nhân viên này!');
    const bonus = KPI_BONUS_RULES[row.eval.final_grade] ?? 0;

    if (!window.confirm(`Chốt thưởng KPI tháng ${month} cho ${row.full_name}: ${formatMoney(bonus)}?`))
      return;

    setSavingPayrollId(row.employee_id);
    try {
      // ✅ FIX bug cũ: KHÔNG ghi đè net_salary bằng kpi_bonus.
      // Chỉ ghi cột kpi_bonus. Nếu bảng payrolls chưa có cột này → chạy migration cuối file.
      const { error } = await supabase
        .from('payrolls')
        .upsert(
          [
            {
              employee_id: row.employee_id,
              month_year: month,
              kpi_bonus: bonus,
            },
          ],
          { onConflict: 'employee_id,month_year' }, // ✅ FIX: bỏ dấu cách
        );
      if (error) throw error;

      toast.success(`Đã chốt thưởng KPI cho ${row.full_name}!`);
      fetchData();
    } catch (err) {
      toast.error('Lỗi chốt lương: ' + err.message);
    } finally {
      setSavingPayrollId(null);
    }
  };

  // ---------- PREVIEW ----------
  const previewTotal = computeTotal(form).toFixed(1);
  const previewGrade = computeGrade(form);
  const previewBonus = KPI_BONUS_RULES[previewGrade] ?? 0;
  const hasFatal =
    form.has_fatal_food_safety_offense ||
    form.has_fatal_work_safety_offense ||
    form.has_data_fraud;

  // ---------- RENDER ----------
  return (
    <ErrorBoundary>
      <div className="p-4 md:p-6 bg-slate-50 min-h-screen font-sans">
        {/* HEADER */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Award className="text-blue-600 w-7 h-7" /> Đánh giá KPI & Chốt thưởng
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Nhập KPI/SLA → tự xếp loại (Điểm liệt ATTP ép Loại D) → chốt thưởng ngay trong 1 màn hình.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
            <Calendar size={18} className="text-slate-400 ml-2" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="font-bold text-slate-700 outline-none bg-transparent py-1"
            />
          </div>
        </div>

        {loading && <LoadingState rows={4} variant="row" label="Đang tải dữ liệu KPI..." className="bg-white p-6 rounded-xl border" />}
        {error && <ErrorState title="Lỗi tải KPI" message={error} onRetry={fetchData} />}

        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* ============ CỘT TRÁI: FORM ============ */}
            <div className="lg:col-span-1 bg-white p-5 rounded-xl shadow-sm border h-fit">
              <h2 className="font-bold text-slate-800 mb-4">Phiếu Đánh giá Tháng</h2>
              <form onSubmit={handleSaveEval} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Nhân viên</label>
                  <select
                    value={form.employee_id}
                    onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                    className="w-full mt-1 p-2 border rounded-lg text-sm"
                  >
                    <option value="">-- Chọn NV --</option>
                    {employees.map((emp) => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border">
                  <div>
                    <label className="text-[11px] font-bold text-blue-600 uppercase">Điểm KPI (70%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={form.kpi_score}
                      onChange={(e) => setForm({ ...form, kpi_score: e.target.value })}
                      className="w-full mt-1 p-2 border rounded-lg text-sm font-bold text-center"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-blue-600 uppercase">Điểm SLA (30%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={form.sla_score}
                      onChange={(e) => setForm({ ...form, sla_score: e.target.value })}
                      className="w-full mt-1 p-2 border rounded-lg text-sm font-bold text-center"
                    />
                  </div>
                </div>

                {/* PREVIEW */}
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-indigo-700 font-semibold">Tổng điểm dự kiến:</span>
                    <span className="font-black text-indigo-700">{previewTotal}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-indigo-700 font-semibold">Xếp loại:</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${GRADE_STYLES[previewGrade]}`}>
                      {previewGrade}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-indigo-700 font-semibold">Thưởng KPI:</span>
                    <span className="font-black text-emerald-600">+{formatMoney(previewBonus)}</span>
                  </div>
                </div>

                {/* ĐIỂM LIỆT */}
                <div className={`p-3 rounded-lg border-2 transition-colors ${hasFatal ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'}`}>
                  <label className="text-xs font-bold text-rose-600 uppercase flex items-center gap-1 mb-2">
                    <AlertOctagon size={14} /> Điểm liệt (Tự động Loại D)
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.has_fatal_food_safety_offense}
                        onChange={(e) => setForm({ ...form, has_fatal_food_safety_offense: e.target.checked })}
                        className="w-4 h-4 text-rose-600 rounded"
                      />
                      Vi phạm An toàn Thực phẩm (ISO 22000)
                    </label>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.has_fatal_work_safety_offense}
                        onChange={(e) => setForm({ ...form, has_fatal_work_safety_offense: e.target.checked })}
                        className="w-4 h-4 text-rose-600 rounded"
                      />
                      Vi phạm An toàn Lao động
                    </label>
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.has_data_fraud}
                        onChange={(e) => setForm({ ...form, has_data_fraud: e.target.checked })}
                        className="w-4 h-4 text-rose-600 rounded"
                      />
                      Gian lận Dữ liệu
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingEval}
                  className={`w-full py-2.5 text-white rounded-lg font-bold flex justify-center gap-2 ${hasFatal ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'} disabled:opacity-50`}
                >
                  {savingEval ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  Lưu Đánh giá
                </button>
              </form>
            </div>

            {/* ============ CỘT PHẢI: BẢNG ============ */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="p-4 bg-slate-800 text-white font-bold flex justify-between items-center">
                <span>Bảng KPI tháng {month}</span>
                <span className="text-xs font-normal text-slate-300">
                  {rows.filter((r) => r.eval).length}/{rows.length} đã đánh giá
                </span>
              </div>

              {rows.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Banknote} title="Chưa có nhân viên" description="Không có nhân viên ACTIVE nào." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-100 text-slate-600 border-b">
                      <tr>
                        <th className="p-3 font-semibold">Nhân viên</th>
                        <th className="p-3 font-semibold text-center">KPI</th>
                        <th className="p-3 font-semibold text-center">SLA</th>
                        <th className="p-3 font-semibold text-center">Tổng</th>
                        <th className="p-3 font-semibold text-center">Xếp loại</th>
                        <th className="p-3 font-semibold text-right text-blue-600">Thưởng KPI</th>
                        <th className="p-3 font-semibold text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((row) => {
                        const ev = row.eval;
                        const isViolated = ev && (
                          ev.has_fatal_food_safety_offense ||
                          ev.has_fatal_work_safety_offense ||
                          ev.has_data_fraud ||
                          ev.final_grade === 'D'
                        );
                        const bonus = ev ? (KPI_BONUS_RULES[ev.final_grade] ?? 0) : 0;
                        const alreadyFinalized = !!row.payroll;
                        const isSaving = savingPayrollId === row.employee_id;

                        return (
                          <tr
                            key={row.employee_id}
                            className={`hover:bg-slate-50 transition ${!ev ? 'bg-amber-50/30' : ''} ${isViolated ? 'bg-rose-50/30' : ''}`}
                          >
                            <td className="p-3 font-bold text-slate-800">
                              {row.full_name}
                              {isViolated && (
                                <div className="text-[10px] text-red-600 font-bold flex items-center gap-1 mt-0.5">
                                  <AlertTriangle size={10} /> Vi phạm ATTP / Kỷ luật
                                </div>
                              )}
                              {!ev && (
                                <div className="text-[10px] text-amber-600 font-bold mt-0.5">Chưa đánh giá</div>
                              )}
                            </td>
                            <td className="p-3 text-center text-slate-700">{ev?.kpi_score ?? '—'}</td>
                            <td className="p-3 text-center text-slate-700">{ev?.sla_score ?? '—'}</td>
                            <td className="p-3 text-center font-bold text-indigo-600">{ev?.total_score ?? '—'}</td>
                            <td className="p-3 text-center">
                              {ev ? (
                                <span className={`px-2 py-1 rounded text-xs font-bold ${GRADE_STYLES[ev.final_grade] || ''}`}>
                                  {ev.final_grade}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">—</span>
                              )}
                            </td>
                            <td className="p-3 text-right font-bold text-blue-600">
                              {ev ? `+ ${formatMoney(bonus)}` : '—'}
                            </td>
                            <td className="p-3 text-center">
                              {alreadyFinalized ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-lg">
                                  <CheckCircle2 size={14} /> Đã chốt
                                </span>
                              ) : (
                                <button
                                  onClick={() => handleFinalizePayroll(row)}
                                  disabled={!ev || isSaving}
                                  className="px-3 py-1.5 bg-blue-50 text-blue-600 font-bold rounded-lg hover:bg-blue-100 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 mx-auto"
                                >
                                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                  Chốt
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}