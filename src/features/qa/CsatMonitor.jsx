import { useEffect, useRef, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { advanceCsatMock, csatChannels, csatCriteria, csatStates, listCsatMock, recordCsatMock, validateCsat } from './csatStore.mjs';

export default function CsatMonitor() {
  const [channel,setChannel] = useState('');
  const [scores,setScores] = useState(Array(6).fill(''));
  const [key,setKey] = useState(() => crypto.randomUUID());
  const [data,setData] = useState({ surveys:[],actions:[] });
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [edit,setEdit] = useState(null);
  const [editLocked,setEditLocked] = useState(false);
  const inFlight = useRef(false);
  const load = async () => {
    if (isMockDataEnabled) { setData(listCsatMock()); return; }
    const [surveys,actions] = await Promise.all([supabase.from('hnm_csat_surveys').select('*').order('created_at',{ascending:false}).limit(100),supabase.from('hnm_csat_actions').select('*')]);
    if (surveys.error || actions.error) { setError((surveys.error || actions.error).message); return; }
    setData({ surveys:surveys.data || [],actions:actions.data || [] });
  };
  useEffect(() => { load(); },[]);
  const submit = async event => {
    event.preventDefault();
    const values = scores.map(value => value === '' ? 0 : Number(value));
    try {
      validateCsat(channel,values); setBusy(true);
      if (isMockDataEnabled) recordCsatMock(key,channel,values);
      else { const { error:failure } = await supabase.rpc('fn_record_csat_survey',{p_key:key,p_channel:channel,p_scores:values}); if (failure) throw failure; }
      setChannel(''); setScores(Array(6).fill('')); setKey(crypto.randomUUID()); setError(''); await load();
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  };
  const advance = async action => {
    setBusy(true);
    try {
      if (isMockDataEnabled) advanceCsatMock(action.survey_id,action.state);
      else { const { error:failure } = await supabase.rpc('fn_advance_csat_action',{p_survey:action.survey_id,p_expected:action.state}); if (failure) throw failure; }
      setError(''); await load();
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  };
  const openEdit = survey => {
    setEdit({ id:survey.id, revision:survey.revision, channel:survey.channel,
      scores:survey.scores.map(String), reason:'', archive:false, key:crypto.randomUUID() });
    setEditLocked(false); setError('');
  };
  const correct = async event => {
    event.preventDefault();
    if (!edit || inFlight.current) return;
    const values = edit.scores.map(Number);
    try {
      validateCsat(edit.channel,values);
      if (!edit.reason.trim()) throw new Error('Nhập lý do điều chỉnh hoặc lưu trữ.');
      inFlight.current = true; setBusy(true); setEditLocked(true); setError('');
      const { error:failure } = await supabase.rpc('fn_correct_csat_survey', {
        p_key:edit.key, p_id:edit.id, p_revision:edit.revision, p_channel:edit.channel,
        p_scores:values, p_archive:edit.archive, p_reason:edit.reason,
      });
      if (failure) throw failure;
      setEdit(null); setEditLocked(false); await load();
    } catch (failure) { setError(`${failure.message}. Nếu chưa rõ kết quả, gửi lại cùng yêu cầu hoặc tải lại để đối soát.`); }
    finally { inFlight.current = false; setBusy(false); }
  };
  return <div className="mx-auto max-w-3xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Khảo sát CSAT — 6 tiêu chí</h1>
    <p className="text-sm">Nhập khảo sát nội bộ; khảo sát công khai và dữ liệu cũ được giữ nguyên. Mức 1 tự tạo tiến trình cải tiến.</p>
    {isMockDataEnabled && <p className="rounded bg-amber-50 p-3">MOCK DATA — chỉ lưu trong bộ nhớ và mất khi tải lại.</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <form onSubmit={submit} className="space-y-3 rounded border bg-white p-4">
      <label className="block">Kênh<select disabled={busy} className="block w-full rounded border p-2" value={channel} onChange={event => { setChannel(event.target.value); setKey(crypto.randomUUID()); }}><option value="">Chọn kênh</option>{csatChannels.map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label>
      {csatCriteria.map((label,index) => <label key={label} className="block">{label}<select disabled={busy} className="block w-full rounded border p-2" value={scores[index]} onChange={event => { setScores(current => current.map((value,i) => i === index ? event.target.value : value)); setKey(crypto.randomUUID()); }}><option value="">Chọn mức</option><option value="1">1 — Chưa hài lòng</option><option value="2">2 — Bình thường</option><option value="3">3 — Hài lòng</option><option value="4">4 — Rất hài lòng</option></select></label>)}
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu khảo sát</button>
    </form>
    <section className="rounded border bg-white p-4"><h2 className="font-bold">Khảo sát gần đây</h2>{data.surveys.map(survey => { const action=data.actions.find(item => item.survey_id === survey.id); return <article className="border-t py-2" key={survey.id}><p>{csatChannels.find(([value]) => value === survey.channel)?.[1]} · {survey.scores.join(' / ')} {survey.archived_at && '· Đã lưu trữ'}</p>{action && <><p>Cải tiến: {csatStates[action.state-1]}</p>{action.state < 5 && <button disabled={busy} className="rounded border px-3 py-1" onClick={() => advance(action)}>Chuyển bước tiếp theo</button>}</>}{!isMockDataEnabled && !survey.archived_at && <button type="button" disabled={busy || Boolean(edit)} className="ml-2 rounded border px-3 py-1" onClick={() => openEdit(survey)}>Sửa / lưu trữ</button>}</article>; })}</section>
    {edit && <form onSubmit={correct} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Điều chỉnh khảo sát</h2>
      <p className="text-sm">Lưu trữ mềm, không xóa lịch sử. Nếu từng có điểm 1, tiến trình cải tiến được giữ lại sau điều chỉnh.</p>
      <label className="block">Kênh<select disabled={busy || editLocked} className="block w-full rounded border p-2" value={edit.channel} onChange={event => setEdit(current => ({ ...current, channel:event.target.value }))}>{csatChannels.map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label>
      {csatCriteria.map((label,index) => <label key={label} className="block">{label}<select disabled={busy || editLocked} className="block w-full rounded border p-2" value={edit.scores[index]} onChange={event => setEdit(current => ({ ...current, scores:current.scores.map((value,i) => i === index ? event.target.value : value) }))}>{[1,2,3,4].map(value => <option key={value} value={value}>{value}</option>)}</select></label>)}
      <label className="block">Lý do<textarea required maxLength={2000} disabled={busy || editLocked} className="block w-full rounded border p-2" value={edit.reason} onChange={event => setEdit(current => ({ ...current, reason:event.target.value }))} /></label>
      <label className="flex gap-2"><input type="checkbox" disabled={busy || editLocked} checked={edit.archive} onChange={event => setEdit(current => ({ ...current, archive:event.target.checked }))} />Lưu trữ mềm</label>
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">{editLocked ? 'Gửi lại cùng yêu cầu' : 'Lưu điều chỉnh'}</button>
      <button type="button" disabled={busy} className="ml-2 rounded border px-4 py-2" onClick={() => { setEdit(null); setEditLocked(false); load(); }}>Đóng và tải lại</button>
    </form>}
  </div>;
}
