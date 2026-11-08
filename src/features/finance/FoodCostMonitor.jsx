import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { calculateFoodCost } from './foodCostRules.mjs';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { listMockRca, listMockReports, recordMockFoodCost, submitMockRca } from './foodCostMockStore.mjs';

const labels = { SAFE: 'An toàn', WARNING: 'Cảnh báo', CRITICAL_VIOLATION: 'Vi phạm nghiêm trọng — cần RCA/CAPA trình CEO' };

export default function FoodCostMonitor() {
  const [form, setForm] = useState({ kitchen: '', period: vietnamDate(), cost: '', revenue: '' });
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [reports, setReports] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [actions, setActions] = useState([]);
  const [selected, setSelected] = useState('');
  const [rca, setRca] = useState({ root: '', corrective: '', preventive: '' });
  const [rcaKey, setRcaKey] = useState(() => crypto.randomUUID());
  const [sourceSummary, setSourceSummary] = useState(null);
  const update = (field, value) => { setForm(current => ({ ...current, [field]: value })); setSourceSummary(null); setKey(crypto.randomUUID()); };
  const summarize = async () => {
    if (!form.period) { toast.error('Chọn ngày báo cáo.'); return; }
    setSaving(true);
    try {
      let summary;
      if (isMockDataEnabled) {
        summary = { pos_revenue: '8000', clinical_revenue: '2000', revenue: '10000', cost: '7300', export_count: 1 };
      } else {
        const { data, error } = await supabase.rpc('fn_food_cost_source_summary', { p_date: form.period });
        if (error) throw error;
        summary = data;
      }
      calculateFoodCost(summary.cost, summary.revenue);
      setForm(current => ({ ...current, kitchen: 'Toàn hệ thống', cost: summary.cost, revenue: summary.revenue }));
      setSourceSummary({ ...summary, date: form.period });
      setKey(crypto.randomUUID());
      toast.success('Đã tổng hợp số liệu; kiểm tra và ghi báo cáo.');
    } catch (error) { setSourceSummary(null); toast.error(`Không tổng hợp được Food Cost: ${error.message}`); }
    finally { setSaving(false); }
  };
  const load = async () => {
    if (isMockDataEnabled) { const sent = listMockRca(); setReports(listMockReports()); setSubmissions(sent); setActions(sent.map(item => ({ report_id: item.report_id, status: 'SUBMITTED' }))); return; }
    const [reportsResult, submissionsResult] = await Promise.all([
      supabase.rpc('fn_list_food_cost_reports'),
      supabase.from('hnm_food_cost_rca_submissions').select('*').order('submitted_at', { ascending: false }).limit(100)
    ]);
    if (reportsResult.error || submissionsResult.error) { setLoadError((reportsResult.error || submissionsResult.error).message); return; }
    const ids = (reportsResult.data || []).map(item => item.id);
    const actionResult = ids.length ? await supabase.from('hnm_food_cost_actions').select('report_id,status').in('report_id', ids) : { data: [], error: null };
    if (actionResult.error) { setLoadError(actionResult.error.message); return; }
    setLoadError(''); setReports(reportsResult.data || []); setSubmissions(submissionsResult.data || []); setActions(actionResult.data || []);
  };
  useEffect(() => { load(); }, []);
  let preview;
  try { preview = calculateFoodCost(form.cost, form.revenue); } catch { preview = null; }
  const submit = async event => {
    event.preventDefault();
    if (!form.kitchen.trim() || !form.period) { toast.error('Nhập tên điểm bếp và ngày báo cáo.'); return; }
    let result;
    try { result = calculateFoodCost(form.cost, form.revenue); } catch (error) { toast.error(error.message); return; }
    setSaving(true);
    try {
      if (isMockDataEnabled) {
        recordMockFoodCost(key, form);
      } else {
        const { error } = await supabase.rpc('fn_record_food_cost_report', { p_key: key, p_kitchen: form.kitchen.trim(), p_date: form.period, p_cost: form.cost, p_revenue: form.revenue });
        if (error) throw error;
      }
      toast.success(result.status === 'CRITICAL_VIOLATION' ? 'Đã ghi báo cáo vi phạm và tạo yêu cầu RCA/CAPA.' : 'Đã ghi báo cáo Food Cost.');
      setKey(crypto.randomUUID()); setForm(current => ({ ...current, cost: '', revenue: '' })); await load();
    } catch (error) { toast.error(`Không lưu được báo cáo Food Cost: ${error.message}`); }
    finally { setSaving(false); }
  };
  const submitRca = async event => {
    event.preventDefault();
    if (!selected || !rca.root.trim() || !rca.corrective.trim() || !rca.preventive.trim()) { toast.error('Nhập đầy đủ nguyên nhân, khắc phục và phòng ngừa.'); return; }
    setSaving(true);
    try {
      if (isMockDataEnabled) submitMockRca(rcaKey, selected, rca);
      else {
        const { error } = await supabase.rpc('fn_submit_food_cost_rca', { p_key: rcaKey, p_report: selected, p_root: rca.root, p_corrective: rca.corrective, p_preventive: rca.preventive });
        if (error) throw error;
      }
      toast.success(isMockDataEnabled ? 'Đã trình vào hộp thư Ban Giám đốc mô phỏng.' : 'Đã trình vào hộp thư Ban Giám đốc trong ứng dụng.');
      setSelected(''); setRca({ root: '', corrective: '', preventive: '' }); setRcaKey(crypto.randomUUID()); await load();
    } catch (error) { toast.error(`Không trình được RCA/CAPA: ${error.message}`); }
    finally { setSaving(false); }
  };
  return <div className="mx-auto max-w-4xl space-y-5 pb-10">
    <h1 className="text-2xl font-bold text-slate-800">Kiểm soát Food Cost</h1>
    <p className="text-sm text-slate-600">Tổng hợp theo ngày toàn hệ thống: doanh thu POS và SABL đã hoàn thành, giá trị xuất kho; không cộng chi phí sản xuất ước tính. Không phải số liệu riêng từng điểm bếp. Ngưỡng xét theo giá trị đầy đủ.</p>
    <aside className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
      <strong>Cách tính:</strong> Food Cost (%) = chi phí thực phẩm ÷ doanh thu × 100. Ví dụ: 7.300.000 đ ÷ 10.000.000 đ = 73%, cần RCA/CAPA trình CEO. Với riêng suất ăn lâm sàng, chỉ tính riêng sau khi đã đối chiếu được cả giá trị nguyên liệu và doanh thu SABL cùng kỳ; nút tổng hợp hiện lấy toàn hệ thống.
    </aside>
    {isMockDataEnabled && <p className="rounded bg-amber-50 p-3 text-amber-900">MOCK DATA — chỉ lưu trong bộ nhớ; hộp thư Ban Giám đốc được mô phỏng, không gửi dữ liệu thật.</p>}
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-white p-5">
      {[['kitchen', 'Điểm bếp', 'text'], ['period', 'Ngày báo cáo', 'date'], ['cost', 'Chi phí thực phẩm thực tế', 'number'], ['revenue', 'Tổng doanh thu', 'number']].map(([field, label, type]) =>
        <label key={field} className="block text-sm font-medium">{label}<input disabled={saving} className="mt-1 w-full rounded border p-2" type={type} step={type === 'number' ? 'any' : undefined} value={form[field]} onChange={event => update(field, event.target.value)} /></label>)}
      <button type="button" disabled={saving} onClick={summarize} className="rounded border border-blue-700 px-4 py-2 text-blue-700">Tổng hợp từ dữ liệu nguồn</button>
      {sourceSummary && <p className="text-sm text-slate-600">{isMockDataEnabled ? 'Số liệu mẫu mô phỏng' : 'Số liệu tại thời điểm tổng hợp'} ngày {sourceSummary.date}: POS {sourceSummary.pos_revenue}, SABL {sourceSummary.clinical_revenue}, {sourceSummary.export_count} phiếu xuất. Việc sửa các trường sau tổng hợp không cập nhật nguồn.</p>}
      {preview && <p role="status" className={preview.status === 'CRITICAL_VIOLATION' ? 'font-bold text-red-700' : 'font-bold text-slate-700'}>Food Cost: {preview.display}% — {labels[preview.status]}</p>}
      <button disabled={saving} className="rounded bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-50">Ghi báo cáo</button>
    </form>
    <section className="rounded-xl border bg-white p-5"><h2 className="font-bold">Báo cáo gần đây</h2>
      {loadError && <p role="alert" className="text-red-700">Không tải được báo cáo: {loadError}</p>}
      {!loadError && reports.length === 0 && <p className="text-sm text-slate-500">Chưa có báo cáo.</p>}
      {reports.map(report => <div key={report.id} className="border-t py-3 text-sm"><strong>{report.kitchen} · {report.report_date}</strong><p>{calculateFoodCost(report.actual_cost, report.revenue).display}% — {labels[report.status]}</p>{report.status === 'CRITICAL_VIOLATION' && (actions.some(item => item.report_id === report.id && item.status === 'SUBMITTED') ? <p>Đã trình hộp thư Ban Giám đốc.</p> : <button className="mt-2 rounded bg-red-700 px-3 py-1 text-white" onClick={() => { setSelected(report.id); setRcaKey(crypto.randomUUID()); setRca({ root: '', corrective: '', preventive: '' }); }}>Lập RCA/CAPA</button>)}</div>)}
    </section>
    {selected && <form onSubmit={submitRca} className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-bold">Trình RCA/CAPA tới Ban Giám đốc</h2>{[['root','Nguyên nhân gốc'],['corrective','Hành động khắc phục'],['preventive','Hành động phòng ngừa']].map(([field,label]) => <label className="block text-sm" key={field}>{label}<textarea className="mt-1 w-full rounded border p-2" value={rca[field]} onChange={event => { setRca(current => ({ ...current, [field]: event.target.value })); setRcaKey(crypto.randomUUID()); }} /></label>)}<button disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-white">Trình Ban Giám đốc</button></form>}
    <section className="rounded-xl border bg-white p-5"><h2 className="font-bold">Hộp thư Ban Giám đốc (ADMIN_BOD)</h2><p className="text-sm text-slate-500">Tạm thời tất cả ADMIN được xem; gửi nội bộ trong ứng dụng, không gửi email.</p>{submissions.length === 0 && <p className="text-sm text-slate-500">Chưa có báo cáo được trình.</p>}{submissions.map(item => <article key={item.id} className="border-t py-3 text-sm"><p className="font-semibold">{reports.find(report => report.id === item.report_id)?.kitchen || 'Báo cáo ngoài danh sách gần đây'} · {new Date(item.submitted_at).toLocaleString('vi-VN')}</p><p>Nguyên nhân: {item.root_cause}</p><p>Khắc phục: {item.corrective_action}</p><p>Phòng ngừa: {item.preventive_action}</p></article>)}</section>
  </div>;
}
