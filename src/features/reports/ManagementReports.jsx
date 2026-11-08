import { useEffect, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { aiCriteria, scoreAi, otChange, portionVariance, advice } from './managementRules.mjs';
import { listReportsMock, reportSourcesMock, saveReportMock } from './managementMock.mjs';
import { checklistReview } from './checklistReview.mjs';
import { weeklyPeriod, validateWeeklySources } from './weeklySources.mjs';
import { Link } from 'react-router-dom';

const fieldClass = 'block w-full rounded border p-2';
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
    if (isMockDataEnabled) { setReports(listReportsMock()); return; }
    const { data, error: failure } = await supabase.from('hnm_management_reports').select('*').order('created_at', { ascending: false }).limit(100);
    if (failure) throw failure;
    setReports(data);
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
    if (isMockDataEnabled) {
      setWeeklySources({ loading: false, data: null, error: 'Mock Data không có sổ hao hụt để tổng hợp báo cáo tuần.' });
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
    if (isMockDataEnabled) return reportSourcesMock(start, end);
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
      } else if (isMockDataEnabled) result = saveReportMock(keys[kind], kind, payload);
      else {
        const { data, error: failure } = await supabase.rpc('fn_record_management_report', { p_key: keys[kind], p_kind: kind, p_payload: payload });
        if (failure) throw failure;
        result = data;
      }
      setSelected(result); setNotice('Đã lưu báo cáo.'); setKeys(current => ({ ...current, [kind]: crypto.randomUUID() }));
      if (kind === 'WEEKLY') setWeekly(emptyWeekly); else setAi(emptyAi);
      await load();
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  };
  const startRevision = report => {
    setError(''); setNotice('');
    setChange({ id: report.id, kind: report.kind, action: 'REVISE', key: crypto.randomUUID(), reason: '', locked: false });
    if (report.kind === 'WEEKLY') setWeekly({ ...report.payload });
    else setAi({ ...report.payload, scores: report.payload.scores.map(String) });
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
      if (isMockDataEnabled) throw new Error('Sổ waste_records chưa hỗ trợ Mock Data; không có nguồn để tự tổng hợp.');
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

  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Báo cáo quản trị &amp; đánh giá ứng dụng AI</h1>
    <p className="rounded bg-amber-50 p-3">OT, thức ăn dư và số suất do người dùng nhập, không tự lấy từ chấm công/kho. Trợ lý phân tích bằng quy tắc, không dùng mô hình AI hoặc gửi dữ liệu bên ngoài. NCR/ATTP là dữ liệu hiện tại, không phải ảnh chụp lúc lập báo cáo. {isMockDataEnabled && 'Mock Data chỉ lưu trong bộ nhớ và mất khi tải lại.'}</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
    {notice && <p role="status" className="text-green-700">{notice}</p>}
    <form onSubmit={event => save(event, 'WEEKLY')} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Ghi báo cáo tuần (7 ngày)</h2>
      <fieldset disabled={busy || (change?.kind === 'WEEKLY' && change.locked)}>
      <label className="block">Ngày đầu tuần<input type="date" className={fieldClass} value={weekly.start} onChange={event => updateWeekly({ start: event.target.value })} /></label>
      {weeklySources.loading && <p role="status">Đang tải nguồn dữ liệu tuần…</p>}
      {weeklySources.error && <p role="alert" className="text-red-700">Không tải được nguồn tuần: {weeklySources.error}</p>}
      {weeklySources.data && <div role="status" className="rounded bg-slate-50 p-3 text-sm">
        <p>Nguồn hiện tại {weeklySources.data.start} — {weeklySources.data.end}: {weeklySources.data.ncr} NCR, {weeklySources.data.incidents} sự cố ATTP.</p>
        <p>{weeklySources.data.total_records === 0 ? 'Không có bản ghi hao hụt; không thể xác nhận hao hụt bằng 0.' : `Hao hụt quy đổi: ${weeklySources.data.converted_kg} kg; ${weeklySources.data.converted_records}/${weeklySources.data.total_records} dòng tính được, ${weeklySources.data.excluded_records} dòng bị loại.`}</p>
        <p>Tổng hao hụt gồm mọi lý do, không đồng nghĩa thức ăn dư sau ca. Nguồn là dữ liệu hiện tại, không lưu thành ảnh chụp trong báo cáo; OT, thức ăn dư và số suất vẫn cần đối chiếu và nhập thủ công.</p>
      </div>}
      {[['otCurrent','OT tuần này (giờ)'],['otPrevious','OT tuần trước (giờ)'],['leftoverKg','Thức ăn dư sau ca (kg)'],['planned','Số suất kế hoạch'],['actual','Số suất thực tế']].map(([key,label]) => <label key={key} className="block">{label}<input type="number" min="0" step={key === 'planned' || key === 'actual' ? '1' : 'any'} className={fieldClass} value={weekly[key]} onChange={event => updateWeekly({ [key]: event.target.value })} /></label>)}
      <label className="block">Nguyên nhân OT<textarea maxLength={4000} className={fieldClass} value={weekly.rootCause} onChange={event => updateWeekly({ rootCause: event.target.value })} /></label>
      <label className="block">Đề xuất xin chỉ đạo<textarea maxLength={4000} className={fieldClass} value={weekly.proposal} onChange={event => updateWeekly({ proposal: event.target.value })} /></label>
      </fieldset>
      <button disabled={busy || (change && (change.action !== 'REVISE' || change.kind !== 'WEEKLY'))} className="rounded bg-blue-700 px-4 py-2 text-white">{change?.kind === 'WEEKLY' && change.action === 'REVISE' ? 'Lưu phiên bản tuần' : 'Lưu báo cáo tuần'}</button>
    </form>
    <form onSubmit={event => save(event, 'AI')} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Chấm ứng dụng AI 30 ngày</h2>
      <fieldset disabled={busy || (change?.kind === 'AI' && change.locked)}>
      <label className="block">Ngày bắt đầu đánh giá<input type="date" className={fieldClass} value={ai.start} onChange={event => updateAi({ start: event.target.value })} /></label>
      <label className="block">Nhân sự hoặc bộ phận<input maxLength={200} className={fieldClass} value={ai.subject} onChange={event => updateAi({ subject: event.target.value })} /></label>
      {aiCriteria.map(([key,label,max], index) => <label key={key} className="block">{label} (0–{max})<input type="number" min="0" max={max} step="any" className={fieldClass} value={ai.scores[index]} onChange={event => updateAi({ scores: ai.scores.map((value,i) => i === index ? event.target.value : value) })} /></label>)}
      </fieldset>
      <button disabled={busy || (change && (change.action !== 'REVISE' || change.kind !== 'AI'))} className="rounded bg-blue-700 px-4 py-2 text-white">{change?.kind === 'AI' && change.action === 'REVISE' ? 'Lưu phiên bản AI' : 'Lưu đánh giá AI'}</button>
    </form>
    {change && <section className="space-y-2 rounded border bg-amber-50 p-4">
      <h2 className="font-bold">{change.action === 'REVISE' ? 'Điều chỉnh báo cáo' : 'Lưu trữ báo cáo'}</h2>
      <p>Giữ lại bản gốc và lịch sử; chỉ ADMIN được thực hiện. Sau lỗi không rõ kết quả, gửi lại cùng yêu cầu hoặc tải lại để đối soát.</p>
      <label className="block">Lý do<textarea maxLength={2000} disabled={busy || change.locked} className={fieldClass} value={change.reason} onChange={event => setChange(current => ({ ...current, reason: event.target.value }))} /></label>
      {change.action === 'ARCHIVE' && <button type="button" disabled={busy} onClick={archive} className="rounded border px-3 py-1">{change.locked ? 'Gửi lại lưu trữ' : 'Xác nhận lưu trữ'}</button>}
      <button type="button" disabled={busy} onClick={() => { setChange(null); setWeekly(emptyWeekly); setAi(emptyAi); load().catch(failure => setError(failure.message)); }} className="ml-2 rounded border px-3 py-1">Đóng và tải lại</button>
    </section>}
    <form onSubmit={searchSources} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Tra cứu NCR và sự cố theo kỳ (tối đa 31 ngày)</h2>
      <label className="block">Từ ngày<input type="date" className={fieldClass} value={queryStart} onChange={event => setQueryStart(event.target.value)} /></label>
      <label className="block">Đến ngày<input type="date" className={fieldClass} value={queryEnd} onChange={event => setQueryEnd(event.target.value)} /></label>
      <button disabled={busy} className="rounded border px-4 py-2">Tổng hợp nguồn</button>
      <button type="button" disabled={busy} className="ml-2 rounded border px-4 py-2" onClick={loadWaste}>Tổng hợp hao hụt kg/g</button>
      {wasteSummary && <div role="status"><p>{wasteSummary.total_records === 0 ? `Không có bản ghi hao hụt trong kỳ ${wasteSummary.start} — ${wasteSummary.end}; không thể xác nhận hao hụt bằng 0.` : wasteSummary.converted_records === 0 ? `Không quy đổi được bản ghi nào trong ${wasteSummary.total_records} dòng của kỳ ${wasteSummary.start} — ${wasteSummary.end}.` : `Hao hụt tổng hợp ${wasteSummary.start} — ${wasteSummary.end}: ${wasteSummary.converted_kg} kg từ ${wasteSummary.converted_records}/${wasteSummary.total_records} dòng; ${wasteSummary.excluded_records} dòng không thể tính.`}</p><p>Bao gồm tất cả lý do hao hụt, không đồng nghĩa với thức ăn dư sau ca. Không tự chuyển số này vào trường thức ăn dư.</p></div>}
      {sources && <div><p>Kỳ {sourceStart} — {sourceEnd}: {sources.ncr.length} NCR; {sources.incidents.length} sự cố ATTP.</p>
        <h3 className="font-semibold">NCR theo nhà cung cấp</h3>{ncrCounts.length ? ncrCounts.map(([id,count]) => <p key={id}>{id}: {count} NCR</p>) : <p>Không có NCR trong kỳ.</p>}
        <h3 className="font-semibold">Loại sự cố lặp lại trong kỳ</h3>{counts.length ? counts.map(([type,count]) => <p key={type}>{type}: {count} sự cố</p>) : <p>Không có loại sự cố lặp lại trong kỳ.</p>}
      </div>}
    </form>
    <section className="space-y-2 rounded border bg-white p-4"><h2 className="font-bold">Rà soát 09 checklist do HNM cung cấp</h2><p>Đây là đối chiếu phạm vi mã nguồn, không phải kết quả kiểm tra hiện trường hoặc xác nhận đạt.</p><ol className="list-decimal space-y-3 pl-5">{checklistReview.map(item => <li key={item.title}><strong>{item.title}</strong><p>{item.coverage} {item.path && <Link className="text-blue-700 underline" to={item.path}>Mở màn hình liên quan</Link>}</p></li>)}</ol></section>
    <section className="space-y-2 rounded border bg-white p-4"><h2 className="font-bold">Báo cáo gần đây</h2>{reports.map(item => <button key={item.id} type="button" className="mr-2 rounded border p-2" onClick={() => inspect(item)} disabled={busy || Boolean(change)}>{item.kind === 'WEEKLY' ? 'Tuần' : 'AI'} · {item.payload.start} — {item.payload.end}{item.archived_at ? ' · Đã lưu trữ' : ''}</button>)}</section>
    {selected && <section className="space-y-2 rounded border bg-white p-4"><h2 className="font-bold">Chi tiết báo cáo {selected.payload.start} — {selected.payload.end}</h2>
      {!isMockDataEnabled && !selected.archived_at && <div><button type="button" disabled={busy || Boolean(change)} className="rounded border px-3 py-1" onClick={() => startRevision(selected)}>Sửa</button><button type="button" disabled={busy || Boolean(change)} className="ml-2 rounded border px-3 py-1" onClick={() => { setError(''); setChange({ id: selected.id, kind: selected.kind, action: 'ARCHIVE', key: crypto.randomUUID(), reason: '', locked: false }); }}>Lưu trữ</button></div>}
      {selected.kind === 'AI' ? <><p>{selected.payload.subject} · {scoreAi(selected.payload.scores)}/100 điểm</p><ul>{aiCriteria.map(([key,label,max], index) => <li key={key}>{label}: {selected.payload.scores[index]}/{max}</li>)}</ul></> : <>
        <p>OT: {selected.payload.otCurrent} giờ; tuần trước: {selected.payload.otPrevious} giờ; biến động: {otChange(selected.payload.otCurrent, selected.payload.otPrevious) === null ? 'không xác định (tuần trước bằng 0)' : `${otChange(selected.payload.otCurrent, selected.payload.otPrevious).toFixed(2)}%`}.</p>
        <p>Nguyên nhân OT: {selected.payload.rootCause}</p><p>Thức ăn dư: {selected.payload.leftoverKg} kg · Lệch suất: {portionVariance(selected.payload.planned, selected.payload.actual)} (thực tế trừ kế hoạch).</p>
        <p>Đề xuất: {selected.payload.proposal || 'Chưa có đề xuất.'}</p>
        {!sourceMatches ? <button type="button" disabled={busy} className="rounded border px-3 py-1" onClick={() => inspect(selected)}>Tải NCR &amp; sự cố kỳ này</button> : <>
          <h3 className="font-bold">NCR theo nhà cung cấp ({sources.ncr.length})</h3>{ncrCounts.length ? ncrCounts.map(([id,count]) => <p key={id}>{id}: {count} NCR</p>) : <p>Không có NCR trong kỳ.</p>}
          <h3 className="font-bold">Loại sự cố lặp lại trong kỳ</h3>{counts.length ? counts.map(([type,count]) => <p key={type}>{type}: {count} sự cố</p>) : <p>Không có loại sự cố lặp lại trong kỳ.</p>}
          <h3 className="font-bold">Trợ lý theo quy tắc</h3><ul className="list-disc pl-5">{weeklyAdvice.map(text => <li key={text}>{text}</li>)}</ul>
        </>}
      </>}
    </section>}
  </div>;
}
