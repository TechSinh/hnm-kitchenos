// src/features/reports/ManagementReports.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, ListChecks, PlusCircle,
  RefreshCw, AlertTriangle, X, CheckCircle2, History
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { aiCriteria, scoreAi, otChange, portionVariance, advice } from './managementRules.mjs';
import { checklistReview } from './checklistReview.mjs';
import { weeklyPeriod, validateWeeklySources } from './weeklySources.mjs';

const fieldClass = 'block min-h-11 w-full rounded-xl border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow';
const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
const endDate = (start, days) => {
  if (!validDate(start)) throw new Error('Chọn ngày bắt đầu hợp lệ.');
  const date = new Date(`${start}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + days - 1);
  return date.toISOString().slice(0, 10);
};
const numberField = (value, label) => {
  if (value === '' || !Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 1000000000) throw new Error(`${label} phải là số từ 0 đến 1.000.000.000.`);
  return Number(value);
};
const emptyWeekly = { start: '', otCurrent: '', otPrevious: '', leftoverKg: '', planned: '', actual: '', rootCause: '', proposal: '' };
const emptyAi = { start: '', subject: '', scores: Array(7).fill('') };

export default function ManagementReports() {
  const [activeTab, setActiveTab] = useState('input'); // 'input' | 'history' | 'checklist'

  const [weekly, setWeekly] = useState(emptyWeekly);
  const [ai, setAi] = useState(emptyAi);
  const [keys, setKeys] = useState(() => ({ WEEKLY: crypto.randomUUID(), AI: crypto.randomUUID() }));

  const [reports, setReports] = useState([]);
  const [sources, setSources] = useState(null);
  const [sourceStart, setSourceStart] = useState('');
  const [sourceEnd, setSourceEnd] = useState('');

  const [queryStart, setQueryStart] = useState('');
  const [queryEnd, setQueryEnd] = useState('');
  const [wasteSummary, setWasteSummary] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [selected, setSelected] = useState(null);
  const [change, setChange] = useState(null);
  const [weeklySources, setWeeklySources] = useState({ loading: false, data: null, error: '' });

  const updateWeekly = patch => { setWeekly(current => ({ ...current, ...patch })); setKeys(current => ({ ...current, WEEKLY: crypto.randomUUID() })); };
  const updateAi = patch => { setAi(current => ({ ...current, ...patch })); setKeys(current => ({ ...current, AI: crypto.randomUUID() })); };

  const load = async () => {
    const { data, error: failure } = await supabase.from('hnm_management_reports').select('*').order('created_at', { ascending: false }).limit(100);
    if (failure) throw failure;
    setReports(data || []);
  };

  useEffect(() => { load().catch(failure => setError(`Không tải được báo cáo: ${failure.message}`)); }, []);

  useEffect(() => {
    let active = true;
    if (!weekly.start) {
      setWeeklySources({ loading: false, data: null, error: '' });
      return () => { active = false; };
    }
    let period;
    try { period = weeklyPeriod(weekly.start); }
    catch (failure) {
      setWeeklySources({ loading: false, data: null, error: failure.message });
      return () => { active = false; };
    }
    setWeeklySources({ loading: true, data: null, error: '' });
    Promise.all([
      supabase.rpc('fn_management_sources', { p_start: period.start, p_end: period.end }),
      supabase.rpc('fn_management_waste_summary', { p_start: period.start, p_end: period.end }),
    ]).then(([sourceResult, wasteResult]) => {
      if (sourceResult.error) throw sourceResult.error;
      if (wasteResult.error) throw wasteResult.error;
      const data = validateWeeklySources(sourceResult.data, wasteResult.data);
      if (active) setWeeklySources({ loading: false, data: { ...data, ...period }, error: '' });
    }).catch(failure => {
      if (active) setWeeklySources({ loading: false, data: null, error: failure.message || 'Không tải được nguồn báo cáo tuần.' });
    });
    return () => { active = false; };
  }, [weekly.start]);

  const sourceData = async (start, end) => {
    const { data, error: failure } = await supabase.rpc('fn_management_sources', { p_start: start, p_end: end });
    if (failure) throw failure;
    return data;
  };

  const loadSources = async (start, end) => {
    if (!validDate(start) || !validDate(end) || start > end || (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000 > 30) throw new Error('Chọn khoảng ngày hợp lệ, tối đa 31 ngày.');
    const result = await sourceData(start, end);
    setSources(result); setSourceStart(start); setSourceEnd(end); setQueryStart(start); setQueryEnd(end);
    return result;
  };

  const save = async (event, kind) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      let payload;
      if (kind === 'WEEKLY') {
        payload = { start: weekly.start, end: endDate(weekly.start, 7), otCurrent: numberField(weekly.otCurrent, 'OT tuần này'), otPrevious: numberField(weekly.otPrevious, 'OT tuần trước'), leftoverKg: numberField(weekly.leftoverKg, 'Thức ăn dư'), planned: numberField(weekly.planned, 'Suất kế hoạch'), actual: numberField(weekly.actual, 'Suất thực tế'), rootCause: weekly.rootCause.trim(), proposal: weekly.proposal.trim() };
        otChange(payload.otCurrent, payload.otPrevious); portionVariance(payload.planned, payload.actual);
        if (!payload.rootCause || payload.planned > 1000000000 || payload.actual > 1000000000 || payload.rootCause.length > 4000 || payload.proposal.length > 4000) throw new Error('Cần nguyên nhân OT và số liệu hợp lệ.');
      } else {
        payload = { start: ai.start, end: endDate(ai.start, 30), subject: ai.subject.trim(), scores: ai.scores.map(value => numberField(value, 'Điểm AI')) };
        scoreAi(payload.scores);
        if (!payload.subject || payload.subject.length > 200) throw new Error('Nhập tên nhân sự hoặc bộ phận.');
      }
      let result;
      if (change && change.kind === kind && change.action === 'REVISE') {
        if (!change.reason.trim()) throw new Error('Nhập lý do điều chỉnh báo cáo.');
        setChange(current => ({ ...current, locked: true }));
        const { data, error: failure } = await supabase.rpc('fn_change_management_report', {
          p_key: change.key, p_id: change.id, p_action: 'REVISE', p_payload: payload, p_reason: change.reason,
        });
        if (failure) throw failure;
        result = data;
        setChange(null);
      } else {
        const { data, error: failure } = await supabase.rpc('fn_record_management_report', { p_key: keys[kind], p_kind: kind, p_payload: payload });
        if (failure) throw failure;
        result = data;
      }
      setSelected(result); setNotice('Đã lưu báo cáo thành công.'); setKeys(current => ({ ...current, [kind]: crypto.randomUUID() }));
      if (kind === 'WEEKLY') setWeekly(emptyWeekly); else setAi(emptyAi);
      await load();
      setActiveTab('history');
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  };

  const startRevision = report => {
    setError(''); setNotice('');
    setChange({ id: report.id, kind: report.kind, action: 'REVISE', key: crypto.randomUUID(), reason: '', locked: false });
    if (report.kind === 'WEEKLY') setWeekly({ ...report.payload });
    else setAi({ ...report.payload, scores: report.payload.scores.map(String) });
    setActiveTab('input');
  };

  const archive = async () => {
    if (!change || change.action !== 'ARCHIVE' || busy) return;
    if (!change.reason.trim()) { setError('Nhập lý do lưu trữ báo cáo.'); return; }
    setBusy(true); setError(''); setChange(current => ({ ...current, locked: true }));
    try {
      const { error: failure } = await supabase.rpc('fn_change_management_report', {
        p_key: change.key, p_id: change.id, p_action: 'ARCHIVE', p_payload: null, p_reason: change.reason,
      });
      if (failure) throw failure;
      setChange(null); setSelected(null); setNotice('Đã lưu trữ báo cáo.'); await load();
    } catch (failure) { setError(`Không xác nhận được lưu trữ: ${failure.message}. Gửi lại cùng yêu cầu hoặc tải lại để đối soát.`); }
    finally { setBusy(false); }
  };

  const inspect = async report => {
    setSelected(report); setSources(null); setError('');
    if (report.kind !== 'WEEKLY') return;
    setBusy(true);
    try { await loadSources(report.payload.start, report.payload.end); }
    catch (failure) { setError(`Không tải được nguồn NCR/ATTP: ${failure.message}`); }
    finally { setBusy(false); }
  };

  const searchSources = async event => {
    event.preventDefault(); setBusy(true); setError(''); setSources(null);
    try { await loadSources(queryStart, queryEnd); }
    catch (failure) { setError(`Không tải được nguồn NCR/ATTP: ${failure.message}`); }
    finally { setBusy(false); }
  };

  const loadWaste = async () => {
    setBusy(true); setError(''); setWasteSummary(null);
    try {
      if (!validDate(queryStart) || !validDate(queryEnd) || queryStart > queryEnd || (Date.parse(`${queryEnd}T00:00:00Z`) - Date.parse(`${queryStart}T00:00:00Z`)) / 86400000 > 30) throw new Error('Chọn khoảng ngày hợp lệ, tối đa 31 ngày.');
      const { data, error: failure } = await supabase.rpc('fn_management_waste_summary', { p_start: queryStart, p_end: queryEnd });
      if (failure) throw failure;
      setWasteSummary({ ...data, start: queryStart, end: queryEnd });
    } catch (failure) { setError(`Không tổng hợp được hao hụt: ${failure.message}`); }
    finally { setBusy(false); }
  };

  const counts = sources && Object.entries(sources.incidents.reduce((acc, item) => ({ ...acc, [item.incident_type]: (acc[item.incident_type] || 0) + 1 }), {})).filter(([, count]) => count >= 2);
  const ncrCounts = sources && Object.entries(sources.ncr.reduce((acc, item) => ({ ...acc, [item.supplier_id]: (acc[item.supplier_id] || 0) + 1 }), {}));
  const sourceMatches = sources && selected?.kind === 'WEEKLY' && selected.payload.start === sourceStart && selected.payload.end === sourceEnd;
  const weeklyAdvice = sourceMatches && advice({ ...selected.payload, ncrCount: sources.ncr.length, repeatedCount: counts.length });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <FileText className="text-blue-600" /> Báo cáo Quản trị & Đánh giá AI
            </h1>
            <p className="text-sm text-slate-500 mt-1">Tổng hợp số liệu tuần, đánh giá hiệu quả và rà soát Checklist</p>
          </div>
        </div>

        {/* THÔNG BÁO & LỖI */}
        {error && (
          <div role="alert" className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-start gap-3">
            <AlertTriangle className="shrink-0 mt-0.5" size={18} />
            <div className="text-sm font-medium">{error}</div>
          </div>
        )}
        {notice && (
          <div role="status" className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-start gap-3">
            <CheckCircle2 className="shrink-0 mt-0.5" size={18} />
            <div className="text-sm font-medium">{notice}</div>
          </div>
        )}

        {/* TABS */}
        <div role="tablist" className="flex overflow-x-auto border-b border-slate-200 bg-white rounded-t-xl px-2 pt-2 shadow-sm">
          <button
            role="tab" aria-selected={activeTab === 'input'}
            onClick={() => setActiveTab('input')}
            className={`min-h-11 shrink-0 whitespace-nowrap px-4 sm:px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg ${
              activeTab === 'input' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <PlusCircle size={18} /> Ghi nhận Báo cáo
          </button>
          <button
            role="tab" aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`min-h-11 shrink-0 whitespace-nowrap px-4 sm:px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg ${
              activeTab === 'history' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <History size={18} /> Lịch sử & Điều chỉnh
          </button>
          <button
            role="tab" aria-selected={activeTab === 'checklist'}
            onClick={() => setActiveTab('checklist')}
            className={`min-h-11 shrink-0 whitespace-nowrap px-4 sm:px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg ${
              activeTab === 'checklist' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ListChecks size={18} /> Rà soát 09 Checklist
          </button>
        </div>

        {/* TAB 1: NHẬP LIỆU */}
        {activeTab === 'input' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 grid grid-cols-1 xl:grid-cols-2 gap-6">

            {/* FORM BÁO CÁO TUẦN */}
            <form onSubmit={event => save(event, 'WEEKLY')} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
                <h2 className="text-lg font-bold text-slate-800">Báo cáo Tuần (7 ngày)</h2>
                {change?.kind === 'WEEKLY' && change.action === 'REVISE' && (
                  <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded">Đang sửa</span>
                )}
              </div>

              <fieldset disabled={busy || (change?.kind === 'WEEKLY' && change.locked)} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f1">Ngày đầu tuần</label>
                  <input id="mr-f1" type="date" className={fieldClass} value={weekly.start} onChange={event => updateWeekly({ start: event.target.value })} />
                </div>

                {weeklySources.loading && <p className="text-sm text-blue-600 animate-pulse">Đang tải nguồn dữ liệu tuần...</p>}
                {weeklySources.error && <p className="text-sm text-rose-600 font-medium">Lỗi nguồn: {weeklySources.error}</p>}
                {weeklySources.data && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-700">Nguồn: {weeklySources.data.start} — {weeklySources.data.end}</p>
                    <p>- NCR: {weeklySources.data.ncr} | Sự cố ATTP: {weeklySources.data.incidents}</p>
                    <p>- Hao hụt: {weeklySources.data.total_records === 0 ? 'Không có' : `${weeklySources.data.converted_kg} kg (${weeklySources.data.converted_records}/${weeklySources.data.total_records} dòng)`}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f2">OT tuần này (giờ)</label>
                    <input id="mr-f2" type="number" min="0" step="any" className={fieldClass} value={weekly.otCurrent} onChange={event => updateWeekly({ otCurrent: event.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f3">OT tuần trước (giờ)</label>
                    <input id="mr-f3" type="number" min="0" step="any" className={fieldClass} value={weekly.otPrevious} onChange={event => updateWeekly({ otPrevious: event.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f4">Suất kế hoạch</label>
                    <input id="mr-f4" type="number" min="0" step="1" className={fieldClass} value={weekly.planned} onChange={event => updateWeekly({ planned: event.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f5">Suất thực tế</label>
                    <input id="mr-f5" type="number" min="0" step="1" className={fieldClass} value={weekly.actual} onChange={event => updateWeekly({ actual: event.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f6">Thức ăn dư sau ca (kg)</label>
                    <input id="mr-f6" type="number" min="0" step="any" className={fieldClass} value={weekly.leftoverKg} onChange={event => updateWeekly({ leftoverKg: event.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f7">Nguyên nhân OT</label>
                  <textarea id="mr-f7" maxLength={4000} rows="2" className={fieldClass} value={weekly.rootCause} onChange={event => updateWeekly({ rootCause: event.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f8">Đề xuất xin chỉ đạo</label>
                  <textarea id="mr-f8" maxLength={4000} rows="2" className={fieldClass} value={weekly.proposal} onChange={event => updateWeekly({ proposal: event.target.value })} />
                </div>
              </fieldset>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                {change?.kind === 'WEEKLY' && (
                  <button type="button" onClick={() => { setChange(null); setWeekly(emptyWeekly); }} className="min-h-11 px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition">Hủy sửa</button>
                )}
                <button disabled={busy || (change && (change.action !== 'REVISE' || change.kind !== 'WEEKLY'))} className="min-h-11 rounded-xl bg-blue-600 px-6 py-2 font-bold text-white hover:bg-blue-700 transition disabled:opacity-50">
                  {change?.kind === 'WEEKLY' && change.action === 'REVISE' ? 'Lưu phiên bản mới' : 'Gửi Báo cáo Tuần'}
                </button>
              </div>
            </form>

            {/* FORM ĐÁNH GIÁ AI */}
            <form onSubmit={event => save(event, 'AI')} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
                <h2 className="text-lg font-bold text-slate-800">Chấm điểm Ứng dụng AI (30 ngày)</h2>
                {change?.kind === 'AI' && change.action === 'REVISE' && (
                  <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded">Đang sửa</span>
                )}
              </div>

              <fieldset disabled={busy || (change?.kind === 'AI' && change.locked)} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f9">Ngày bắt đầu đánh giá</label>
                  <input id="mr-f9" type="date" className={fieldClass} value={ai.start} onChange={event => updateAi({ start: event.target.value })} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f10">Nhân sự hoặc Bộ phận</label>
                  <input id="mr-f10" maxLength={200} className={fieldClass} value={ai.subject} onChange={event => updateAi({ subject: event.target.value })} placeholder="VD: Bộ phận Bếp hoặc Nguyễn Văn A" />
                </div>

                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
                  {aiCriteria.map(([key, label, max], index) => (
                    <div key={key} className="flex items-center gap-3">
                      <label className="text-sm font-medium text-slate-700 w-2/3">{label}</label>
                      <div className="flex items-center gap-2 w-1/3">
                        <input
                          aria-label={label}
                          type="number" min="0" max={max} step="any"
                          className="w-full rounded-lg border border-slate-300 p-1.5 text-sm text-center font-bold focus:ring-blue-500"
                          value={ai.scores[index]}
                          onChange={event => updateAi({ scores: ai.scores.map((value,i) => i === index ? event.target.value : value) })}
                        />
                        <span className="text-xs text-slate-500 whitespace-nowrap">/ {max}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                {change?.kind === 'AI' && (
                  <button type="button" onClick={() => { setChange(null); setAi(emptyAi); }} className="min-h-11 px-4 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition">Hủy sửa</button>
                )}
                <button disabled={busy || (change && (change.action !== 'REVISE' || change.kind !== 'AI'))} className="min-h-11 rounded-xl bg-blue-600 px-6 py-2 font-bold text-white hover:bg-blue-700 transition disabled:opacity-50">
                  {change?.kind === 'AI' && change.action === 'REVISE' ? 'Lưu phiên bản mới' : 'Gửi Đánh giá AI'}
                </button>
              </div>
            </form>

          </div>
        )}

        {/* TAB 2: LỊCH SỬ */}
        {activeTab === 'history' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-800 flex items-center gap-2"><History size={18}/> Báo cáo gần đây</h2>
                <button onClick={load} disabled={busy} className="max-md:min-h-11 text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-semibold transition"><RefreshCw size={16} className="inline mr-1"/> Tải lại</button>
              </div>
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-sm relative">
                  <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider sticky top-0 z-10 shadow-sm">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Phân loại</th>
                      <th className="px-6 py-3 font-semibold">Kỳ báo cáo</th>
                      <th className="px-6 py-3 font-semibold">Trạng thái</th>
                      <th className="px-6 py-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reports.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-8 text-slate-500">Chưa có báo cáo nào.</td></tr>
                    ) : reports.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3">
                          <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${item.kind === 'WEEKLY' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {item.kind === 'WEEKLY' ? 'Báo cáo Tuần' : 'Đánh giá AI'}
                          </span>
                        </td>
                        <td className="px-6 py-3 font-medium text-slate-800">{item.payload.start} — {item.payload.end}</td>
                        <td className="px-6 py-3">
                          {item.archived_at ? (
                            <span className="text-slate-400 italic text-xs">Đã lưu trữ</span>
                          ) : (
                            <span className="text-emerald-600 font-semibold text-xs flex items-center gap-1"><CheckCircle2 size={12}/> Hiệu lực</span>
                          )}
                        </td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => inspect(item)} className="min-h-11 px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-200 transition">Xem chi tiết</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CHI TIẾT BÁO CÁO ĐƯỢC CHỌN */}
            {selected && (
              <div className="bg-white rounded-2xl border border-blue-200 shadow-sm p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="text-blue-600"/> Chi tiết Báo cáo: {selected.payload.start} — {selected.payload.end}
                  </h2>
                  <button onClick={() => setSelected(null)} aria-label="Đóng" className="inline-flex h-11 w-11 items-center justify-center text-slate-400 hover:text-rose-500 rounded-lg"><X size={20}/></button>
                </div>

                {/* Các nút hành động đối với báo cáo */}
                {!selected.archived_at && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startRevision(selected)} className="min-h-11 px-4 py-2 bg-amber-100 text-amber-700 font-semibold rounded-xl hover:bg-amber-200 transition text-sm">Điều chỉnh</button>
                    <button type="button" onClick={() => setChange({ id: selected.id, kind: selected.kind, action: 'ARCHIVE', key: crypto.randomUUID(), reason: '', locked: false })} className="min-h-11 px-4 py-2 bg-rose-100 text-rose-700 font-semibold rounded-xl hover:bg-rose-200 transition text-sm">Lưu trữ</button>
                  </div>
                )}

                {/* Nội dung chi tiết */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm">
                  {selected.kind === 'AI' ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Đối tượng: <strong>{selected.payload.subject}</strong></span>
                        <span className="text-lg font-black text-blue-600">{scoreAi(selected.payload.scores)}/100 điểm</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {aiCriteria.map(([key, label, max], index) => (
                          <div key={key} className="flex justify-between border-b border-slate-200 pb-1">
                            <span className="text-slate-600">{label}:</span>
                            <span className="font-semibold">{selected.payload.scores[index]}/{max}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-4">
                        <div><span className="text-slate-500 block">OT tuần này:</span> <strong className="text-slate-800">{selected.payload.otCurrent} giờ</strong></div>
                        <div><span className="text-slate-500 block">OT tuần trước:</span> <strong className="text-slate-800">{selected.payload.otPrevious} giờ</strong></div>
                        <div><span className="text-slate-500 block">Biến động OT:</span> <strong className="text-slate-800">{otChange(selected.payload.otCurrent, selected.payload.otPrevious) === null ? 'Không xác định' : `${otChange(selected.payload.otCurrent, selected.payload.otPrevious).toFixed(2)}%`}</strong></div>
                        <div><span className="text-slate-500 block">Lệch suất:</span> <strong className="text-slate-800">{portionVariance(selected.payload.planned, selected.payload.actual)}</strong></div>
                        <div className="col-span-2"><span className="text-slate-500 block">Thức ăn dư:</span> <strong className="text-slate-800">{selected.payload.leftoverKg} kg</strong></div>
                      </div>
                      <div className="border-t border-slate-200 pt-2">
                        <p className="text-slate-500">Nguyên nhân OT:</p>
                        <p className="font-medium text-slate-800">{selected.payload.rootCause}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Đề xuất:</p>
                        <p className="font-medium text-slate-800">{selected.payload.proposal || 'Không có'}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Khối xử lý Điều chỉnh / Lưu trữ */}
                {change && (
                  <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl space-y-3">
                    <h3 className="font-bold text-amber-800">{change.action === 'REVISE' ? 'Xác nhận Điều chỉnh' : 'Xác nhận Lưu trữ'}</h3>
                    <p className="text-xs text-amber-700">Hệ thống sẽ lưu lại lịch sử bản gốc. Chỉ ADMIN mới có quyền thực hiện.</p>
                    <textarea
                      className={fieldClass}
                      placeholder="Nhập lý do (bắt buộc)..."
                      value={change.reason}
                      onChange={event => setChange(current => ({ ...current, reason: event.target.value }))}
                    />
                    <div className="flex gap-2 justify-end">
                      <button onClick={() => setChange(null)} className="max-md:min-h-11 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
                      {change.action === 'ARCHIVE' && (
                        <button onClick={archive} disabled={busy} className="max-md:min-h-11 px-4 py-2 bg-rose-600 text-white font-bold rounded-lg hover:bg-rose-700 disabled:opacity-50">
                          Xác nhận Lưu trữ
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Khối phân tích Nguồn (Chỉ dành cho Báo cáo Tuần) */}
                {selected.kind === 'WEEKLY' && (
                  <div className="border-t border-slate-200 pt-4 mt-4 space-y-3">
                    {!sourceMatches ? (
                      <button type="button" onClick={() => inspect(selected)} disabled={busy} className="w-full min-h-11 py-2 bg-blue-50 text-blue-600 font-semibold rounded-xl hover:bg-blue-100 transition">Tải dữ liệu NCR & Sự cố kỳ này</button>
                    ) : (
                      <div className="bg-white rounded-xl border border-slate-200 p-4 text-sm space-y-4">
                        <div>
                          <h4 className="font-bold text-slate-800 mb-2 border-b pb-1">NCR Nhà cung cấp ({sources.ncr.length})</h4>
                          {ncrCounts.length ? ncrCounts.map(([id, count]) => <p key={id} className="text-slate-600">- NCC {id}: <strong className="text-rose-600">{count} NCR</strong></p>) : <p className="text-slate-500 italic">Không có NCR.</p>}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 mb-2 border-b pb-1">Sự cố ATTP lặp lại</h4>
                          {counts.length ? counts.map(([type, count]) => <p key={type} className="text-slate-600">- {type}: <strong className="text-rose-600">{count} lần</strong></p>) : <p className="text-slate-500 italic">Không có sự cố lặp.</p>}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 mb-2 border-b pb-1">Trợ lý Phân tích (Quy tắc)</h4>
                          <ul className="list-disc pl-5 space-y-1 text-slate-600">
                            {weeklyAdvice.map((text, idx) => <li key={idx}>{text}</li>)}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* FORM TRA CỨU NGUỒN ĐỘC LẬP */}
            <form onSubmit={searchSources} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Tra cứu NCR & Sự cố (Tối đa 31 ngày)</h2>
              <div className="flex gap-4">
                <div className="flex-1"><label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f11">Từ ngày</label><input id="mr-f11" type="date" className={fieldClass} value={queryStart} onChange={event => setQueryStart(event.target.value)} /></div>
                <div className="flex-1"><label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="mr-f12">Đến ngày</label><input id="mr-f12" type="date" className={fieldClass} value={queryEnd} onChange={event => setQueryEnd(event.target.value)} /></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" disabled={busy} onClick={loadWaste} className="min-h-11 px-4 py-2 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200">Tổng hợp Hao hụt (kg)</button>
                <button disabled={busy} className="min-h-11 px-4 py-2 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700">Tra cứu Nguồn</button>
              </div>

              {wasteSummary && (
                <div role="status" className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700">
                  <p className="font-semibold text-slate-800">Tổng hợp Hao hụt: {wasteSummary.start} — {wasteSummary.end}</p>
                  {wasteSummary.total_records === 0 ? <p>Không có bản ghi hao hụt.</p> : (
                    <p>Hao hụt: <strong className="text-blue-600">{wasteSummary.converted_kg} kg</strong> từ {wasteSummary.converted_records}/{wasteSummary.total_records} dòng. Bỏ qua {wasteSummary.excluded_records} dòng sai định dạng.</p>
                  )}
                  <p className="text-xs text-slate-500 mt-1">* Lưu ý: Số liệu hao hụt không đồng nghĩa với thức ăn dư sau ca.</p>
                </div>
              )}
            </form>
          </div>
        )}

        {/* TAB 3: RÀ SOÁT CHECKLIST */}
        {activeTab === 'checklist' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">Danh mục 09 Checklist Rà soát</h2>
            <p className="text-sm text-slate-500 mb-6">Đây là đối chiếu phạm vi tính năng trong hệ thống, không phải kết quả kiểm tra hiện trường thực tế.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {checklistReview.map((item, index) => (
                <div key={item.title} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm shrink-0">{index + 1}</span>
                      <h3 className="font-bold text-slate-800">{item.title}</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-4">{item.coverage}</p>
                  </div>
                  {item.path ? (
                    <Link to={item.path} className="max-md:min-h-11 inline-block text-center w-full py-2 bg-slate-50 text-blue-600 font-semibold rounded-lg hover:bg-slate-100 transition text-sm">
                      Kiểm tra phân hệ
                    </Link>
                  ) : (
                    <div className="w-full py-2 bg-rose-50 text-rose-600 font-semibold text-center rounded-lg text-sm border border-rose-100">
                      Chưa có phân hệ tương ứng
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}