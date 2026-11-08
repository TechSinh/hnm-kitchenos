import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { checkStorage } from './storageSafetyRules.mjs';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { listSupplierNcrs } from '../supplier-management/supplierMockStore.mjs';
import { assignStorageIncident, listStorageAssignments, listStorageIncidents, recordStorageIncident } from './storageIncidentMockStore.mjs';
import { mockAssessmentStaff } from '../qa/sopAssessmentMockStore.mjs';
import { mockChecks } from './storageMockChecks';

const initial = () => ({ location: '', date: vietnamDate(), shift: 'SHIFT_MORNING', kind: 'DRY_STORAGE', temperature: '', floor: '', wall: '', range: 'STANDARD_0_5', shelf: '', itemName: '', frozenDate: '', expiryDate: '' });
export default function StorageMonitor() {
  const [form, setForm] = useState(initial);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [checks, setChecks] = useState([]);
  const [ncrs, setNcrs] = useState([]);
  const [ncrError, setNcrError] = useState('');
  const [loadingError, setLoadingError] = useState('');
  const [saving, setSaving] = useState(false);
  const [incident, setIncident] = useState({ location: '', description: '', detectedAt: '' });
  const [incidentKey, setIncidentKey] = useState(() => crypto.randomUUID());
  const [incidents, setIncidents] = useState([]);
  const [incidentError, setIncidentError] = useState('');
  const [staff, setStaff] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assignChoice, setAssignChoice] = useState({});
  const [assignmentKey, setAssignmentKey] = useState(() => crypto.randomUUID());
  const update = (name, value) => { setForm(current => ({ ...current, [name]: value })); setKey(crypto.randomUUID()); };
  const load = async () => {
    if (isMockDataEnabled) { setChecks([...mockChecks]); setNcrs(listSupplierNcrs()); setIncidents(listStorageIncidents()); setStaff(mockAssessmentStaff); setAssignments(listStorageAssignments()); return; }
    const [{ data, error }, ncrResult, incidentResult, staffResult, assignmentResult] = await Promise.all([
      supabase.from('hnm_storage_checks').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('hnm_supplier_ncr').select('id,supplier_id,report_code,incident_date,location,description,created_at').order('created_at', { ascending: false }).limit(200),
      supabase.from('hnm_storage_incidents').select('*').order('reported_at', { ascending: false }).limit(200),
      supabase.from('staff').select('staff_code,full_name').order('full_name'),
      supabase.from('hnm_storage_incident_assignments').select('*').order('assigned_at', { ascending: false })
    ]);
    if (error) setLoadingError(error.message); else { setLoadingError(''); setChecks(data || []); }
    if (ncrResult.error) setNcrError(ncrResult.error.message); else { setNcrError(''); setNcrs(ncrResult.data || []); }
    if (incidentResult.error) setIncidentError(incidentResult.error.message); else { setIncidentError(''); setIncidents(incidentResult.data || []); }
    if (staffResult.error || assignmentResult.error) setIncidentError((staffResult.error || assignmentResult.error).message);
    else { setStaff(staffResult.data || []); setAssignments(assignmentResult.data || []); }
  };
  const assign = async incidentId => {
    const staffCode = assignChoice[incidentId];
    if (!staffCode) { toast.error('Chọn nhân sự xử lý.'); return; }
    setSaving(true);
    try {
      if (isMockDataEnabled) assignStorageIncident(assignmentKey, incidentId, staffCode);
      else {
        const { error } = await supabase.rpc('fn_assign_storage_incident', { p_key: assignmentKey, p_incident: incidentId, p_staff_code: staffCode });
        if (error) throw error;
      }
      setAssignmentKey(crypto.randomUUID()); toast.success('Đã ghi phân công xử lý; chưa gửi thông báo ngoài ứng dụng.'); await load();
    } catch (error) { toast.error(`Không phân công được: ${error.message}`); }
    finally { setSaving(false); }
  };
  const submitIncident = async event => {
    event.preventDefault();
    if (!incident.location.trim() || !incident.description.trim() || !Number.isFinite(Date.parse(incident.detectedAt))) {
      toast.error('C.5.01-BM: Nhập kho, nội dung và thời điểm phát hiện.'); return;
    }
    setSaving(true);
    try {
      let result;
      if (isMockDataEnabled) result = recordStorageIncident(incidentKey, incident);
      else {
        const { data, error } = await supabase.rpc('fn_record_storage_incident', { p_key: incidentKey, p_location: incident.location, p_description: incident.description, p_detected_at: new Date(incident.detectedAt).toISOString() });
        if (error) throw error;
        result = data;
      }
      if (result.late) toast.warning('Đã ghi C.5.01-BM; báo cáo quá SLA 30 phút.'); else toast.success('Đã ghi C.5.01-BM trong SLA 30 phút.');
      setIncident({ location: '', description: '', detectedAt: '' }); setIncidentKey(crypto.randomUUID()); await load();
    } catch (error) { toast.error(`Không ghi được sự cố kho: ${error.message}`); }
    finally { setSaving(false); }
  };
  useEffect(() => { load(); }, []);
  const submit = async event => {
    event.preventDefault();
    let issues;
    try { issues = checkStorage(form); } catch (error) { toast.error(error.message); return; }
    setSaving(true);
    try {
      if (isMockDataEnabled) {
        if (mockChecks.some(item => item.location === form.location.trim() && item.check_date === form.date && item.shift === form.shift && item.id !== key)) throw new Error('Kho/tủ này đã có nhật ký cho ca và ngày đã chọn.');
        if (!mockChecks.some(item => item.id === key)) mockChecks.unshift({ id: key, location: form.location.trim(), check_date: form.date, shift: form.shift, kind: form.kind, temperature: form.temperature, details: { ...form }, issues });
      } else {
        const { data, error } = await supabase.rpc('fn_record_storage_check', { p_key: key, p_data: form });
        if (error) throw error;
        issues = data.issues;
      }
      if (issues.length) toast.warning(`Đã ghi nhận vi phạm: ${issues.join(' ')}`); else toast.success('Đã ghi nhật ký điều kiện kho.');
      setKey(crypto.randomUUID()); await load();
    } catch (error) { toast.error(`Không lưu được nhật ký kho: ${error.message}`); }
    finally { setSaving(false); }
  };
  const input = (field, label, type = 'text') => <label className="block text-sm">{label}<input className="mt-1 w-full rounded border p-2" type={type} step={type === 'number' ? 'any' : undefined} value={form[field]} onChange={event => update(field, event.target.value)} /></label>;
  const select = (field, label, options) => <label className="block text-sm">{label}<select className="mt-1 w-full rounded border p-2" value={form[field]} onChange={event => update(field, event.target.value)}>{options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>;
  const present = checks.filter(check => check.location === form.location.trim() && check.check_date === form.date);
  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Nhật ký điều kiện kho</h1>
    <p className="text-sm text-slate-600">Ghi hai ca mỗi ngày; nhiệt độ ngoài ngưỡng được lưu kèm cảnh báo để không mất dấu sự cố. Xuất lô sử dụng luồng FEFO hiện hữu.</p>
    {isMockDataEnabled && <p className="rounded bg-amber-50 p-3 text-amber-900">MOCK DATA — chỉ lưu trong bộ nhớ, không tạo cảnh báo hoặc NCR thật.</p>}
    <form onSubmit={submit} className="space-y-3 rounded border bg-white p-4">
      {input('location', 'Tên kho/tủ')}{input('date', 'Ngày kiểm tra', 'date')}
      {select('shift', 'Ca kiểm tra', [['SHIFT_MORNING','Ca sáng'],['SHIFT_AFTERNOON','Ca chiều']])}
      {select('kind', 'Loại kho/tủ', [['DRY_STORAGE','Kho khô'],['CHILLER','Tủ mát C.5.04-BM'],['FREEZER','Tủ đông C.5.02-BM']])}
      {input('temperature', 'Nhiệt độ (°C)', 'number')}
      {form.kind === 'DRY_STORAGE' && <>{input('floor','Khoảng cách sàn (cm)','number')}{input('wall','Khoảng cách tường (cm)','number')}</>}
      {form.kind === 'CHILLER' && <>{select('range','Dải nhiệt độ',[['STANDARD_0_5','0–5°C'],['SAMPLE_2_8','2–8°C']])}{select('shelf','Xếp ngăn',[['','Chưa xác nhận'],['COOKED_VEGETABLE_RAW','Trên chín / giữa rau / dưới sống'],['OTHER','Xếp khác hoặc chưa đạt']])}</>}
      {form.kind === 'FREEZER' && <>{input('itemName','Tên thực phẩm trên nhãn')}{input('frozenDate','Ngày cấp đông','date')}{input('expiryDate','Hạn sử dụng','date')}</>}
      <button disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50">Ghi nhật ký</button>
    </form>
    {form.location.trim() && <p className="rounded bg-slate-100 p-3 text-sm">Trong danh sách gần đây, ngày {form.date}: sáng {present.some(c => c.shift === 'SHIFT_MORNING') ? 'đã ghi' : 'chưa thấy'}, chiều {present.some(c => c.shift === 'SHIFT_AFTERNOON') ? 'đã ghi' : 'chưa thấy'}.</p>}
    <section className="rounded border bg-white p-4">
      <h2 className="font-bold">Báo sự cố thực phẩm kho — C.5.01-BM</h2>
      <p className="text-sm text-slate-600">Báo ngay khi phát hiện; thời điểm ghi do máy chủ xác nhận. Bản ghi trễ vẫn được lưu và gắn cảnh báo. Sổ nội bộ không gửi thông báo ngoài ứng dụng.</p>
      <form onSubmit={submitIncident} className="space-y-3">
        {[['location','Kho'],['description','Nội dung sự cố'],['detectedAt','Thời điểm phát hiện']].map(([field,label]) => <label className="block text-sm" key={field}>{label}<input disabled={saving} className="mt-1 w-full rounded border p-2" type={field === 'detectedAt' ? 'datetime-local' : 'text'} value={incident[field]} onChange={event => { setIncident(current => ({ ...current, [field]: event.target.value })); setIncidentKey(crypto.randomUUID()); }} /></label>)}
        <button disabled={saving} className="rounded bg-red-700 px-4 py-2 text-white">Ghi báo cáo sự cố</button>
      </form>
      {incidentError && <p role="alert" className="text-red-700">Không tải được sự cố: {incidentError}</p>}
      {incidents.map(item => <article key={item.id} className="border-t py-2 text-sm"><strong>{item.report_code} · {item.location} · {item.late ? 'QUÁ 30 PHÚT' : 'Trong 30 phút'}</strong><p>{item.description}</p><p>Phát hiện: {new Date(item.detected_at).toLocaleString('vi-VN')} · Ghi báo cáo: {new Date(item.reported_at).toLocaleString('vi-VN')}</p>
        <p>Phân công gần nhất: {assignments.find(entry => entry.incident_id === item.id)?.staff_code || 'Chưa phân công'}</p>
        <label>Nhân sự xử lý<select disabled={saving} className="ml-2 rounded border p-1" value={assignChoice[item.id] || ''} onChange={event => { setAssignChoice(current => ({ ...current, [item.id]: event.target.value })); setAssignmentKey(crypto.randomUUID()); }}><option value="">Chọn nhân sự</option>{staff.map(person => <option value={person.staff_code} key={person.staff_code}>{person.staff_code} — {person.full_name}</option>)}</select></label>
        <button type="button" disabled={saving} onClick={() => assign(item.id)} className="ml-2 rounded bg-blue-700 px-3 py-1 text-white">Phân công</button>
      </article>)}
    </section>
    <section className="rounded border bg-white p-4"><h2 className="font-bold">200 nhật ký gần nhất</h2>{loadingError && <p role="alert" className="text-red-700">{loadingError}</p>}{checks.map(check => <div key={check.id} className="border-t py-2 text-sm"><strong>{check.location} · {check.check_date} · {check.shift === 'SHIFT_MORNING' ? 'Sáng' : 'Chiều'}</strong><p>{check.kind} · {check.temperature}°C · {check.issues.length ? check.issues.join(' ') : 'Trong ngưỡng kiểm tra'}</p></div>)}</section>
    <section className="rounded border bg-white p-4"><h2 className="font-bold">Sổ NCR nhà cung cấp C.5.01-BM</h2>{ncrError && <p role="alert" className="text-red-700">Không tải được NCR: {ncrError}</p>}{!ncrError && ncrs.length === 0 && <p className="text-sm text-slate-500">Chưa có NCR nhà cung cấp.</p>}{ncrs.map(ncr => <div key={ncr.id} className="border-t py-2 text-sm"><strong>{ncr.report_code} · {ncr.incident_date}</strong><p>NCC: {ncr.supplier_id} · Kho: {ncr.location || 'Chưa ghi'}</p><p>{ncr.description || 'Biên bản cũ chưa ghi nội dung kho.'}</p></div>)}</section>
  </div>;
}
