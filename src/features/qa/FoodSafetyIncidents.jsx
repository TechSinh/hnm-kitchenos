import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { addSafetyUpdate, closeSafetyIncident, listSafetyIncidents, listSafetyUpdates, recordSafetyIncident, submitSafetyRca } from './foodSafetyIncidentMockStore.mjs';

const initial = { type: 'SPOILED_FOOD', location: '', description: '', detectedAt: '' };
export default function FoodSafetyIncidents() {
  const [form, setForm] = useState(initial);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [updateKeys, setUpdateKeys] = useState({});
  const [incidents, setIncidents] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [notes, setNotes] = useState({});
  const [rcas, setRcas] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const load = async () => {
    if (isMockDataEnabled) { setIncidents(listSafetyIncidents()); setUpdates(listSafetyUpdates()); return; }
    const [a, b] = await Promise.all([
      supabase.from('hnm_food_safety_incidents').select('*').order('reported_at', { ascending: false }).limit(200),
      supabase.from('hnm_food_safety_incident_updates').select('*').order('created_at', { ascending: false })
    ]);
    if (a.error || b.error) { setError((a.error || b.error).message); return; }
    setError(''); setIncidents(a.data || []); setUpdates(b.data || []);
  };
  useEffect(() => { load(); const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const change = (field, value) => { setForm(current => ({ ...current, [field]: value })); setKey(crypto.randomUUID()); };
  const save = async event => {
    event.preventDefault();
    if (!form.location.trim() || !form.description.trim() || !Number.isFinite(Date.parse(form.detectedAt))) { toast.error('Nhập đầy đủ thông tin và thời điểm phát hiện.'); return; }
    setBusy(true);
    try {
      let item;
      if (isMockDataEnabled) item = recordSafetyIncident(key, form);
      else {
        const { data, error: failure } = await supabase.rpc('fn_record_food_safety_incident', { p_key: key, p_type: form.type, p_location: form.location, p_description: form.description, p_detected: new Date(form.detectedAt).toISOString() });
        if (failure) throw failure;
        item = data;
      }
      toast[item.initial_late ? 'warning' : 'success'](item.initial_late ? 'Đã ghi sự cố; cảnh báo ban đầu quá 15 phút.' : 'Đã ghi sự cố và tạo cảnh báo nội bộ CHEF/QA.');
      setForm(initial); setKey(crypto.randomUUID()); await load();
    } catch (failure) { toast.error(`Không ghi được sự cố: ${failure.message}`); }
    finally { setBusy(false); }
  };
  const perform = async (item, action) => {
    setBusy(true);
    try {
      if (action === 'update' && !notes[item.id]?.trim()) throw new Error('Nhập nội dung diễn biến.');
      if (action === 'rca' && !rcas[item.id]?.trim()) throw new Error('Nhập nội dung RCA.');
      const requestKey = updateKeys[item.id] || crypto.randomUUID();
      if (!updateKeys[item.id]) setUpdateKeys(current => ({ ...current, [item.id]: requestKey }));
      if (isMockDataEnabled) {
        if (action === 'update') addSafetyUpdate(requestKey, item.id, notes[item.id]);
        else if (action === 'rca') submitSafetyRca(item.id, rcas[item.id]);
        else closeSafetyIncident(item.id);
      } else {
        const args = action === 'update' ? ['fn_add_food_safety_update', { p_key: requestKey, p_incident: item.id, p_note: notes[item.id] }] :
          action === 'rca' ? ['fn_submit_food_safety_rca', { p_incident: item.id, p_text: rcas[item.id] }] :
            action === 'archive' ? ['fn_archive_food_safety_incident', { p_id: item.id }] : ['fn_close_food_safety_incident', { p_incident: item.id }];
        const { error: failure } = await supabase.rpc(...args);
        if (failure) throw failure;
      }
      if (action === 'update') { setNotes(current => ({ ...current, [item.id]: '' })); setUpdateKeys(current => ({ ...current, [item.id]: crypto.randomUUID() })); }
      toast.success(action === 'rca' ? 'Đã trình RCA nội bộ cho ADMIN xem.' : 'Đã ghi thay đổi sự cố.'); await load();
    } catch (failure) { toast.error(failure.message); }
    finally { setBusy(false); }
  };
  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Ứng phó sự cố ATTP</h1>
    <p className="rounded bg-amber-50 p-3 text-sm">Cảnh báo nội bộ CHEF/QA chỉ được tạo khi ghi sự cố; không thay thế liên lạc trực tiếp. Cảnh báo trễ diễn biến chỉ hiển thị khi mở trang, chưa có dịch vụ nhắc nền. {isMockDataEnabled && 'MOCK DATA chỉ lưu trong bộ nhớ.'}</p>
    {error && <p role="alert" className="text-red-700">Không tải được sự cố: {error}</p>}
    <form onSubmit={save} className="space-y-3 rounded border bg-white p-4">
      <label className="block">Loại sự cố<select disabled={busy} value={form.type} onChange={event => change('type',event.target.value)} className="block w-full rounded border p-2"><option value="SPOILED_FOOD">Thực phẩm biến chất</option><option value="DAMAGED_PACKAGING">Bao bì rách</option><option value="OTHER">Khác</option></select></label>
      {[['location','Địa điểm','text'],['description','Nội dung','text'],['detectedAt','Thời điểm phát hiện','datetime-local']].map(([field,label,type]) => <label key={field} className="block">{label}<input disabled={busy} className="block w-full rounded border p-2" type={type} value={form[field]} onChange={event => change(field,event.target.value)} /></label>)}
      <button disabled={busy} className="rounded bg-red-700 px-4 py-2 text-white">Báo sự cố ATTP</button>
    </form>
    {incidents.map(item => {
      const log = updates.filter(entry => entry.incident_id === item.id);
      const last = log.length ? log[0].created_at : item.reported_at;
      const overdue = item.status === 'EMERGENCY_ACTIVE' && now - Date.parse(last) > 15 * 60000;
      return <article key={item.id} className="space-y-2 rounded border bg-white p-4">
        <h2 className="font-bold">{item.location} · {item.incident_type} · {item.status} {item.archived_at && '· Đã lưu trữ'}</h2><p>{item.description}</p>
        <p className="text-sm">{item.initial_late ? 'Báo ban đầu quá 15 phút.' : 'Báo ban đầu trong 15 phút.'} {overdue && 'QUÁ 15 PHÚT CHƯA CẬP NHẬT DIỄN BIẾN.'}</p>
        {item.rca_required && <p className="font-bold text-red-700">Sự cố tái diễn: {item.rca_submitted_at ? 'đã trình RCA nội bộ.' : 'bắt buộc trình RCA.'}</p>}
        {item.rca_text && <p>RCA: {item.rca_text}</p>}
        {log.map(entry => <p key={entry.id} className="border-t text-sm">{new Date(entry.created_at).toLocaleString('vi-VN')} — {entry.note}</p>)}
        {item.status === 'EMERGENCY_ACTIVE' && <><label className="block">Diễn biến<textarea disabled={busy} value={notes[item.id] || ''} onChange={event => { setNotes(current => ({ ...current, [item.id]: event.target.value })); setUpdateKeys(current => ({ ...current, [item.id]: crypto.randomUUID() })); }} className="block w-full rounded border p-2" /></label><button disabled={busy} className="rounded bg-blue-700 px-3 py-1 text-white" onClick={() => perform(item,'update')}>Ghi diễn biến</button>
          {item.rca_required && !item.rca_submitted_at && <><label className="block">RCA<textarea disabled={busy} value={rcas[item.id] || ''} onChange={event => setRcas(current => ({ ...current, [item.id]: event.target.value }))} className="block w-full rounded border p-2" /></label><button disabled={busy} className="rounded bg-blue-700 px-3 py-1 text-white" onClick={() => perform(item,'rca')}>Trình RCA nội bộ</button></>}
          <button disabled={busy} className="ml-2 rounded border px-3 py-1" onClick={() => perform(item,'close')}>Kết thúc sự cố</button></>}
        {!isMockDataEnabled && item.status === 'CLOSED' && !item.archived_at && <button type="button" disabled={busy} className="rounded border px-3 py-1" onClick={() => perform(item,'archive')}>Lưu trữ mềm</button>}
      </article>;
    })}
  </div>;
}
