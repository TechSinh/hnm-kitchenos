import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { getSupplierScore, mockSuppliers, recordSupplierAssessment, recordSupplierNcr } from './supplierMockStore.mjs';

export default function SupplierRating() {
  const [suppliers, setSuppliers] = useState([]);
  const [supplier, setSupplier] = useState('');
  const [score, setScore] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [scoreError, setScoreError] = useState('');
  const [scoreLoading, setScoreLoading] = useState(false);
  const refreshId = useRef(0);
  const [form, setForm] = useState({ start: vietnamDate(), end: vietnamDate(), quality: '', delivery: '', cooperation: '', code: '', date: vietnamDate(), location: '', description: '' });
  const [assessmentKey, setAssessmentKey] = useState(() => crypto.randomUUID());
  const [ncrKey, setNcrKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const update = (name, value) => {
    setForm(current => ({ ...current, [name]: value }));
    setAssessmentKey(crypto.randomUUID()); setNcrKey(crypto.randomUUID());
  };
  useEffect(() => {
    if (isMockDataEnabled) { setSuppliers(mockSuppliers); return; }
    const load = async () => {
      const { data, error } = await supabase.from('suppliers').select('supplier_id,supplier_name').order('supplier_name');
      if (error) toast.error(`Không tải được NCC: ${error.message}`); else setSuppliers(data || []);
    };
    load();
  }, []);
  const refresh = async id => {
    const request = ++refreshId.current;
    setScore(null); setHistory([]); setHistoryError(''); setScoreError('');
    if (!id) { setScoreLoading(false); return; }
    if (isMockDataEnabled) { setScore(getSupplierScore(id)); setScoreLoading(false); return; }
    setScoreLoading(true);
    const [scoreResult, historyResult] = await Promise.all([
      supabase.rpc('fn_supplier_current_score', { p_supplier: id }),
      supabase.from('hnm_supplier_assessments').select('id,period_start,period_end,quality,delivery,cooperation,created_at').eq('supplier_id', id).order('created_at', { ascending: false }).limit(50),
    ]);
    if (request !== refreshId.current) return;
    setScoreLoading(false);
    if (scoreResult.error) setScoreError(scoreResult.error.message); else setScore(scoreResult.data?.[0] || null);
    if (historyResult.error) setHistoryError(historyResult.error.message); else setHistory(historyResult.data || []);
  };
  const selectSupplier = async value => {
    setSupplier(value); setAssessmentKey(crypto.randomUUID()); setNcrKey(crypto.randomUUID());
    await refresh(value);
  };
  const save = async type => {
    if (!supplier) { toast.error('Chọn nhà cung cấp.'); return; }
    if (type === 'assessment' && (['quality', 'delivery', 'cooperation'].some(field => form[field] === '') || !form.start || !form.end)) { toast.error('Nhập đủ kỳ đánh giá và ba điểm.'); return; }
    if (type === 'ncr' && (!form.code.trim() || !form.date || !form.location.trim() || !form.description.trim())) { toast.error('Nhập mã, ngày, kho và nội dung NCR C.5.01-BM.'); return; }
    setBusy(true);
    try {
      const request = type === 'assessment'
        ? { name: 'fn_record_supplier_assessment', args: { p_key: assessmentKey, p_supplier: supplier, p_start: form.start, p_end: form.end, p_quality: form.quality, p_delivery: form.delivery, p_cooperation: form.cooperation } }
        : { name: 'fn_record_supplier_ncr_in_warehouse', args: { p_key: ncrKey, p_supplier: supplier, p_code: form.code.trim(), p_date: form.date, p_location: form.location.trim(), p_description: form.description.trim() } };
      if (isMockDataEnabled) {
        if (type === 'assessment') recordSupplierAssessment(assessmentKey, { supplier, start: form.start, end: form.end, quality: form.quality, delivery: form.delivery, cooperation: form.cooperation });
        else recordSupplierNcr(ncrKey, { supplier, code: form.code.trim(), date: form.date, location: form.location.trim(), description: form.description.trim() });
      } else {
        const { error } = await supabase.rpc(request.name, request.args);
        if (error) throw error;
      }
      toast.success(type === 'assessment' ? 'Đã lưu đánh giá NCC.' : 'Đã ghi nhận NCR NCC.');
      if (type === 'assessment') setAssessmentKey(crypto.randomUUID());
      else { setNcrKey(crypto.randomUUID()); setForm(current => ({ ...current, code: '' })); }
      await refresh(supplier);
    } catch (error) { toast.error(`Không lưu được: ${error.message}`); } finally { setBusy(false); }
  };
  const input = (field, label, type, max) => <label className="block text-sm">{label}<input className="mt-1 w-full rounded border p-2" type={type} max={max} min={type === 'number' ? '0' : undefined} step={type === 'number' ? 'any' : undefined} value={form[field]} onChange={event => update(field, event.target.value)} /></label>;
  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Chấm điểm nhà cung cấp</h1>
    <p className="text-sm text-slate-600">Mỗi NCR C.5.01-BM ghi trong kỳ trừ 5 điểm, tối đa trừ 10. NCR được hiển thị cùng sổ kho; NCC hạng D bị chặn tạo hoặc phát hành PO.</p>
    {isMockDataEnabled && <p className="rounded bg-amber-50 p-4 text-amber-900">MOCK DATA — dữ liệu chỉ lưu trong bộ nhớ và mất khi tải lại trang.</p>}
      <label className="block rounded border bg-white p-3 text-sm">Nhà cung cấp<select disabled={busy} className="mt-1 w-full rounded border p-2" value={supplier} onChange={event => selectSupplier(event.target.value)}><option value="">Chọn NCC</option>{suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}</select></label>
      {supplier && <p className="rounded bg-slate-100 p-3">{scoreLoading ? 'Đang tải đánh giá…' : scoreError ? `Không tải được điểm NCC: ${scoreError}` : score ? `Điểm ${score.total_score}/100 · ${score.grade} · ${score.ncr_count} NCR trong kỳ` : 'Chưa có đánh giá NCC.'}</p>}
      <section className="space-y-3 rounded border bg-white p-4"><h2 className="font-bold">Ghi NCR C.5.01-BM</h2>{input('code', 'Mã biên bản NCR', 'text')}{input('date', 'Ngày sự cố', 'date')}{input('location', 'Địa điểm kho', 'text')}{input('description', 'Nội dung vi phạm', 'text')}<button disabled={busy} onClick={() => save('ncr')} className="rounded bg-amber-700 px-4 py-2 text-white">Ghi NCR</button></section>
      <section className="space-y-3 rounded border bg-white p-4"><h2 className="font-bold">Đánh giá trong kỳ</h2><div className="grid gap-3 md:grid-cols-2">{input('start', 'Từ ngày', 'date')}{input('end', 'Đến ngày', 'date')}{input('quality', 'Chất lượng (0–40)', 'number', 40)}{input('delivery', 'Tiến độ (0–30)', 'number', 30)}{input('cooperation', 'Hợp tác (0–20)', 'number', 20)}</div><button disabled={busy} onClick={() => save('assessment')} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu đánh giá</button></section>
      {supplier && <section className="rounded-xl border bg-white p-4"><h2 className="font-bold">Lịch sử đánh giá của NCC</h2><p className="my-2 text-sm text-slate-600">Tối đa 50 đánh giá gần nhất. Điểm hiện tại ở trên tính thêm NCR trong kỳ của đánh giá mới nhất; không cộng điểm lịch sử cố định cho các kỳ cũ.</p>
        {isMockDataEnabled ? <p>Lịch sử chi tiết không khả dụng trong chế độ mô phỏng.</p> : scoreLoading ? <p>Đang tải lịch sử…</p> : historyError ? <p role="alert" className="text-red-700">Không tải được lịch sử: {historyError}</p> : history.length === 0 ? <p>Chưa có đánh giá.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Kỳ</th><th>Chất lượng / 40</th><th>Tiến độ / 30</th><th>Hợp tác / 20</th></tr></thead><tbody>{history.map(item => <tr key={item.id} className="border-t"><td className="py-2">{item.period_start} – {item.period_end}</td><td>{item.quality}</td><td>{item.delivery}</td><td>{item.cooperation}</td></tr>)}</tbody></table></div>}
      </section>}
  </div>;
}
