// PHÁC THẢO T-0208: sổ số suất bệnh lý theo khoa x bữa x mã chế độ, ghi mỗi lần báo thêm/hủy (kể cả sau giờ chốt).
// Cần migration supabase/migrations/20261225100000_ward_meal_count_log.sql đã áp (production: chưa áp tới khi anh gõ `áp prod`).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { errorMessage } from '../../utils/errorMessage';
import { HOSPITAL_DEPARTMENTS, CLINICAL_MEAL_SESSIONS, HOSPITAL_DIET_ITEMS } from './hospitalDietCatalog.mjs';
import { formatKitchenSummary, summarizeWardMealCounts } from './wardCountSummary.mjs';

const SESSION_LABEL = Object.fromEntries(CLINICAL_MEAL_SESSIONS.map((s) => [s.sessionCode, s.label]));
const DIET_CODES = [...new Set(Object.values(HOSPITAL_DIET_ITEMS).map((d) => d.baseCode))].sort();
const tomorrow = () => new Date(Date.now() + 864e5 + 7 * 36e5).toISOString().slice(0, 10); // ngày mai theo giờ VN
const blank = { department: HOSPITAL_DEPARTMENTS[0].name, meal_session: 'SESSION_03', diet_code: '', qty: '', note: '' };

export default function WardMealCounts() {
  const [date, setDate] = useState(tomorrow);
  const [form, setForm] = useState(blank);
  const [totals, setTotals] = useState([]);
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID()); // giữ nguyên đến khi ghi xong, để bấm lại không ghi trùng

  const load = useCallback(async () => {
    const [t, l] = await Promise.all([
      supabase.from('v_ward_meal_totals').select('*').eq('order_date', date),
      supabase.from('hnm_ward_meal_count_log').select('*').eq('order_date', date).order('reported_at', { ascending: false }).limit(200),
    ]);
    const err = t.error || l.error;
    if (err) return toast.error(/PGRST205|42P01|does not exist|schema cache/i.test(`${err.code} ${err.message}`) ? 'Sổ số suất chưa được cài trên hệ thống này (cần áp migration).' : errorMessage(err));
    setTotals(t.data ?? []); setLog(l.data ?? []);
  }, [date]);
  useEffect(() => { void load(); }, [load]);

  const summary = useMemo(() => summarizeWardMealCounts(totals), [totals]);
  const copySummary = async () => {
    try { await navigator.clipboard.writeText(formatKitchenSummary(date, totals, SESSION_LABEL)); toast.success('Đã sao chép, dán vào Zalo gửi bếp'); }
    catch { toast.error('Không sao chép được, hãy chép tay.'); }
  };
  const submit = async (sign) => {
    const n = Number(form.qty);
    if (!form.diet_code.trim() || !Number.isInteger(n) || n <= 0 || n > 1000) return toast.error('Nhập mã chế độ và số suất (1–1000).');
    setBusy(true);
    const { error } = await supabase.rpc('fn_report_ward_meal_count', {
      p_order_date: date, p_department: form.department, p_meal_session: form.meal_session, p_diet_code: form.diet_code,
      p_delta: sign * n, p_note: form.note, p_idempotency_key: key,
    });
    setBusy(false);
    if (error) return toast.error(errorMessage(error));
    toast.success(sign > 0 ? 'Đã ghi thêm suất' : 'Đã ghi hủy suất');
    setForm({ ...form, qty: '', note: '' }); setKey(crypto.randomUUID()); void load();
  };
  const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm';

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-end gap-3 justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Số suất bệnh lý theo khoa</h1>
          <p className="text-sm text-slate-500">Mỗi lần khoa báo thêm hoặc hủy là một dòng; báo sau giờ chốt (16:30 hôm trước) được đánh dấu. BẢN PHÁC THẢO.</p>
        </div>
        <label className="text-sm font-medium text-slate-600">Ngày ăn <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field + ' mt-1'} /></label>
      </div>

      <div className="grid md:grid-cols-5 gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <select aria-label="Khoa" className={field + ' md:col-span-2'} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
          {HOSPITAL_DEPARTMENTS.map((d) => <option key={d.hisCode} value={d.name}>{d.name}</option>)}
        </select>
        <select aria-label="Bữa" className={field} value={form.meal_session} onChange={(e) => setForm({ ...form, meal_session: e.target.value })}>
          {CLINICAL_MEAL_SESSIONS.map((s) => <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>)}
        </select>
        <input aria-label="Mã chế độ ăn" list="ward-diet-codes" placeholder="Mã chế độ (VD BT01)" className={field} value={form.diet_code} onChange={(e) => setForm({ ...form, diet_code: e.target.value })} />
        <datalist id="ward-diet-codes">{DIET_CODES.map((c) => <option key={c} value={c} />)}</datalist>
        <input aria-label="Số suất" type="number" min="1" max="1000" placeholder="Số suất" className={field} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
        <input aria-label="Ghi chú" placeholder="Ghi chú (người báo, lý do)" className={field + ' md:col-span-3'} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button disabled={busy} onClick={() => submit(1)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50">+ Thêm suất</button>
        <button disabled={busy} onClick={() => submit(-1)} className="px-3 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold disabled:opacity-50">− Hủy suất</button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-sm text-slate-500">Tổng suất trong ngày</div>
          <div className="text-3xl font-bold text-slate-800">{summary.total}</div>
          <button onClick={copySummary} className="mt-2 text-xs px-2 py-1 rounded border border-slate-300 text-slate-600">Sao chép gửi bếp</button>
          <div className="text-xs text-amber-600">trong đó thay đổi sau chốt: {summary.afterCutoff > 0 ? '+' : ''}{summary.afterCutoff}</div>
        </div>
        <Table title="Theo khung giờ" rows={summary.bySession.map((s) => [SESSION_LABEL[s.meal_session] ?? s.meal_session, s.qty, s.afterCutoff])} />
        <Table title="Theo mã chế độ" rows={summary.byDiet.map((d) => [d.diet_code, d.qty, d.afterCutoff])} />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <div className="px-4 py-3 font-semibold text-slate-700">Nhật ký báo thêm/hủy</div>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-t border-slate-100"><th className="p-2">Giờ báo</th><th>Khoa</th><th>Bữa</th><th>Mã</th><th>±</th><th>Người báo</th><th>Ghi chú</th></tr></thead>
          <tbody>
            {log.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="p-2 whitespace-nowrap">{new Date(r.reported_at).toLocaleString('vi-VN')} {r.after_cutoff && <span className="ml-1 text-xs bg-amber-100 text-amber-700 rounded px-1">SAU CHỐT</span>}</td>
                <td>{r.department}</td><td>{SESSION_LABEL[r.meal_session] ?? r.meal_session}</td><td>{r.diet_code}</td>
                <td className={r.delta > 0 ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>{r.delta > 0 ? '+' : ''}{r.delta}</td>
                <td>{r.reported_by_name}</td><td>{r.note}</td>
              </tr>
            ))}
            {!log.length && <tr><td colSpan={7} className="p-4 text-center text-slate-400">Chưa có dòng nào cho ngày này.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Table({ title, rows }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="text-sm font-semibold text-slate-700 mb-2">{title}</div>
      <table className="w-full text-sm"><tbody>
        {rows.map(([k, q, a]) => <tr key={k} className="border-t border-slate-100"><td className="py-1">{k}</td><td className="text-right font-semibold">{q}</td><td className="text-right text-xs text-amber-600 w-14">{a ? (a > 0 ? '+' : '') + a : ''}</td></tr>)}
        {!rows.length && <tr><td className="text-slate-400">Chưa có</td></tr>}
      </tbody></table>
    </div>
  );
}
