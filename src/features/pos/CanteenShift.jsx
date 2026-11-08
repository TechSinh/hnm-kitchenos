import { useCallback, useEffect, useRef, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { canteenMilestones, milestoneLate, reconcileShift } from './canteenRules.mjs';
import { completeCanteenMilestone, getMockPosSummary, listCanteenMilestones, listMockReconciliations, recordMockReconciliation } from './canteenMockStore.mjs';
import PosDeviceRegistry from './PosDeviceRegistry';
import { getQueuedPosTransactionCount, subscribeToPosOutboxChanges } from '../../services/posOutbox';
import { validatePosSyncStatus } from './syncStatus.mjs';
import { useAuth } from '../../contexts/AuthContext';

export default function CanteenShift() {
  const { role } = useAuth();
  const [date, setDate] = useState(vietnamDate());
  const [records, setRecords] = useState([]);
  const [milestonesLoading, setMilestonesLoading] = useState(true);
  const [milestonesError, setMilestonesError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [keys, setKeys] = useState({});
  const [form, setForm] = useState({ opening:'', cash:'', transfer:'', revenue:'' });
  const [previewForm, setPreviewForm] = useState({ opening:'', cash:'', transfer:'', revenue:'' });
  const [variance, setVariance] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [floor, setFloor] = useState('2');
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [reconciliationKey, setReconciliationKey] = useState(() => crypto.randomUUID());
  const [reconciliationError, setReconciliationError] = useState('');
  const [reconciliationBusy, setReconciliationBusy] = useState(false);
  const [localOutbox, setLocalOutbox] = useState({ count: null, error: '' });
  const [outboxRefresh, setOutboxRefresh] = useState(0);
  const [serverSync, setServerSync] = useState({ data: null, error: '' });
  const requestId = useRef(0);
  const milestoneRequestId = useRef(0);
  const load = useCallback(async selectedDate => {
    const request = ++milestoneRequestId.current;
    setMilestonesLoading(true); setRecords([]);
    if (isMockDataEnabled) { setRecords(listCanteenMilestones(selectedDate)); setMilestonesError(''); setMilestonesLoading(false); return; }
    const { data, error: failure } = await supabase.from('hnm_canteen_milestones').select('*').eq('shift_date',selectedDate);
    if (request !== milestoneRequestId.current) return;
    if (failure) { setMilestonesError(failure.message); setMilestonesLoading(false); return; }
    setRecords(data || []); setMilestonesError(''); setMilestonesLoading(false);
  }, []);
  useEffect(() => { load(date); return () => { milestoneRequestId.current += 1; }; }, [date, load]);
  useEffect(() => {
    let active = true;
    let request = 0;
    const update = () => {
      const current = ++request;
      getQueuedPosTransactionCount().then(count => {
        if (active && current === request) setLocalOutbox({ count, error: '' });
      }).catch(failure => {
        if (active && current === request) setLocalOutbox({ count: null, error: failure.message || 'Không thể đọc hàng đợi POS.' });
      });
    };
    const unsubscribe = subscribeToPosOutboxChanges(update);
    update();
    return () => { active = false; unsubscribe(); };
  }, [outboxRefresh]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer); }, []);
  const loadReconciliation = async (selectedDate, selectedFloor) => {
    const request = ++requestId.current;
    setSummary(null); setHistory([]); setReconciliationError('');
    if (isMockDataEnabled) {
      setSummary(getMockPosSummary(selectedFloor)); setHistory(listMockReconciliations(selectedDate, selectedFloor)); return;
    }
    const [source, saved] = await Promise.all([
      supabase.rpc('fn_canteen_pos_summary', { p_date:selectedDate, p_floor:Number(selectedFloor) }),
      supabase.from('hnm_canteen_pos_reconciliations').select('*').eq('shift_date',selectedDate).eq('floor',Number(selectedFloor)).order('created_at',{ ascending:false }).limit(50)
    ]);
    if (request !== requestId.current) return;
    if (source.error || saved.error) { setReconciliationError((source.error || saved.error).message); return; }
    setSummary(source.data); setHistory(saved.data || []);
  };
  useEffect(() => { loadReconciliation(date, floor); return () => { requestId.current += 1; }; }, [date, floor]);
  useEffect(() => {
    let active = true;
    setServerSync({ data: null, error: '' });
    if (isMockDataEnabled) {
      setServerSync({ data: null, error: 'Mock Data không xác nhận đồng bộ thiết bị.' });
    } else {
      supabase.rpc('fn_pos_sync_status', { p_date: date, p_floor: Number(floor) }).then(({ data, error }) => {
        if (error) throw error;
        const status = validatePosSyncStatus(data);
        if (active) setServerSync({ data: status, error: '' });
      }).catch(failure => {
        if (active) setServerSync({ data: null, error: failure.message || 'Không thể tải trạng thái máy chủ.' });
      });
    }
    return () => { active = false; };
  }, [date, floor, outboxRefresh]);
  const complete = async index => {
    setBusy(true);
    const key = keys[index] || crypto.randomUUID();
    setKeys(current => ({ ...current, [index]: key }));
    try {
      if (date !== vietnamDate()) throw new Error('Chỉ ghi mốc cho ngày hiện tại.');
      if (isMockDataEnabled) completeCanteenMilestone(key,date,index);
      else { const { error: failure } = await supabase.rpc('fn_complete_canteen_milestone',{ p_key:key,p_date:date,p_milestone:index + 1 }); if (failure) throw failure; }
      await load(date);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  const calculate = event => {
    event.preventDefault();
    try { setVariance(reconcileShift(previewForm)); setError(''); } catch (failure) { setVariance(null); setError(failure.message); }
  };
  const saveReconciliation = async event => {
    event.preventDefault();
    try { reconcileShift({ ...form, revenue:'0' }); } catch (failure) { setReconciliationError(failure.message); return; }
    if (!summary) { setReconciliationError('Chưa tải được doanh thu POS.'); return; }
    setReconciliationBusy(true);
    try {
      if (isMockDataEnabled) recordMockReconciliation(reconciliationKey,date,floor,form);
      else {
        const { error: failure } = await supabase.rpc('fn_record_canteen_reconciliation', { p_key:reconciliationKey,p_date:date,p_floor:Number(floor),p_opening:form.opening,p_cash:form.cash,p_transfer:form.transfer });
        if (failure) throw failure;
      }
      setReconciliationKey(crypto.randomUUID()); await loadReconciliation(date,floor);
    } catch (failure) { setReconciliationError(failure.message); }
    finally { setReconciliationBusy(false); }
  };
  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Ca căng tin T2/T4 & đối soát POS</h1>
    <p className="text-sm">Định mức T2: 1.100 suất, T4: 300 suất, 40.000đ/suất. Danh sách tạm giữ 15 mục roadmap; chưa thống nhất 13 mốc chính thức.</p>
    {isMockDataEnabled && <p className="rounded bg-amber-50 p-3">MOCK DATA — chỉ lưu trong bộ nhớ, mất khi tải lại.</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {String(role || '').toUpperCase() === 'ADMIN' && <details className="rounded border bg-slate-50 p-4"><summary className="cursor-pointer font-semibold">Quản lý liên kết thiết bị POS (quản trị)</summary><p className="my-2 text-sm text-slate-600">Liên kết thiết bị tách biệt với tiến độ ca. Xóa dữ liệu trình duyệt sẽ cần liên kết lại; đăng ký thiết bị chưa xác nhận đồng bộ toàn ca.</p><PosDeviceRegistry /></details>}
    <label className="block">Ngày ca<input disabled={reconciliationBusy || busy} type="date" className="ml-2 rounded border p-2" value={date} onChange={event => { setDate(event.target.value); setKeys({}); setForm({ opening:'', cash:'', transfer:'', revenue:'' }); setReconciliationKey(crypto.randomUUID()); }} /></label>
    <section className="rounded border bg-white p-4"><h2 className="font-bold">Tiến độ ca trưa</h2><p className="my-2 text-sm text-slate-600">Giờ hiển thị là hạn hoàn thành từng công việc theo giờ Việt Nam, không phải hạn kết thúc toàn ca. Một mốc bắt buộc chưa được ghi sau giờ đó sẽ hiện quá hạn.</p>{milestonesLoading && <p role="status">Đang tải tiến độ ca…</p>}{milestonesError && <p role="alert" className="text-red-700">Không tải được tiến độ: {milestonesError}</p>}{!milestonesLoading && !milestonesError && canteenMilestones.map(([time,label,mandatory],index) => {
      const item = records.find(record => record.milestone === index + 1);
      const late = mandatory && (item ? milestoneLate(date,time,item.completed_at) : now > Date.parse(`${date}T${time}:00+07:00`));
      return <div key={index} className={`flex flex-wrap items-center justify-between gap-2 border-t py-2 ${late ? 'text-red-700' : ''}`}><span>{index + 1}. {time} — {label} {mandatory && '(bắt buộc)'} {item ? late ? '— Hoàn thành trễ' : '— Đã hoàn thành' : late ? '— Quá hạn' : '— Chưa hoàn thành'}</span>{!item && <button type="button" disabled={busy || date !== vietnamDate()} className="rounded border px-2 py-1" onClick={() => complete(index)}>Ghi hoàn thành</button>}</div>;
    })}</section>
    <form onSubmit={saveReconciliation} className="space-y-2 rounded border bg-white p-4"><h2 className="font-bold">Ghi đối soát POS ca trưa</h2>
      <p className="text-sm">Giao dịch hoàn thành có tầng được ghi trên máy chủ từ 11:00 đến trước 13:00 (giờ Việt Nam). Giao dịch ngoại tuyến đồng bộ muộn có thể thiếu hoặc ghi sai thời điểm; đây là ảnh chụp tạm, không phải chốt sổ/MISA. Chức năng hủy hóa đơn vẫn khóa.</p>
      <div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <p>{localOutbox.error ? `Không đọc được hàng đợi trình duyệt này: ${localOutbox.error}` : localOutbox.count === null ? 'Đang kiểm tra hàng đợi trình duyệt này…' : `Hàng đợi trình duyệt này: ${localOutbox.count} giao dịch chưa đồng bộ.`}</p>
        <p>{serverSync.error ? `Máy chủ: ${serverSync.error}` : serverSync.data ? `Máy chủ: ${serverSync.data.synced}/${serverSync.data.devices} thiết bị đã xác nhận.` : 'Đang tải trạng thái máy chủ…'}</p>
        <p>Chỉ phản ánh trình duyệt hiện tại, không xác nhận các thiết bị khác. Chốt sổ đang khóa vì chưa có xác nhận toàn ca trên máy chủ.</p>
        <button type="button" className="mt-2 rounded border px-2 py-1" onClick={() => setOutboxRefresh(value => value + 1)}>Kiểm tra lại hàng đợi này</button>
      </div>
      <label className="block">Tầng<select disabled={reconciliationBusy} className="ml-2 rounded border p-2" value={floor} onChange={event => { setFloor(event.target.value); setForm({ opening:'', cash:'', transfer:'', revenue:'' }); setReconciliationKey(crypto.randomUUID()); }}><option value="2">T2</option><option value="4">T4</option></select></label>
      {reconciliationError && <p role="alert" className="text-red-700">{reconciliationError}</p>}
      {summary && <p>{isMockDataEnabled ? 'Dữ liệu POS mẫu: ' : 'Doanh thu POS hiện tại: '}{summary.revenue} đ · {summary.transaction_count} giao dịch · {summary.unassigned_count} giao dịch chưa có tầng trong khung giờ bị loại.</p>}
      {summary && summary.transaction_count === 0 && <p className="text-amber-700">Không tìm thấy giao dịch có tầng trong khung giờ; kiểm tra POS trước khi ghi.</p>}
      {[['opening','Tiền lẻ đầu ca'],['cash','Tiền mặt thực đếm'],['transfer','Chuyển khoản']].map(([field,label]) => <label key={field} className="block">{label}<input disabled={reconciliationBusy} type="number" min="0" step="1" className="block w-full rounded border p-2" value={form[field]} onChange={event => { setForm(current => ({ ...current,[field]:event.target.value })); setReconciliationKey(crypto.randomUUID()); }} /></label>)}
      <button disabled={reconciliationBusy || !summary} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu ảnh chụp đối soát</button>
      <button type="button" disabled className="ml-2 rounded border px-4 py-2 text-slate-500">Chốt sổ — chưa khả dụng</button>
      {history.map(item => <article key={item.id} className="border-t py-2"><strong>T{item.floor} · {new Date(item.created_at).toLocaleString('vi-VN')}</strong><p>POS: {item.pos_revenue} đ ({item.transaction_count} giao dịch); chưa có tầng: {item.unassigned_count}. Độ lệch: {item.variance_amount} đ.</p></article>)}
    </form>
    <form onSubmit={calculate} className="space-y-2 rounded border bg-white p-4"><h2 className="font-bold">Tính thử đối soát POS</h2><p className="text-sm">Nhập thủ công; không lưu, không kết nối POS/MISA.</p>
      {[['opening','Tiền lẻ đầu ca'],['cash','Tiền mặt thực đếm'],['transfer','Chuyển khoản'],['revenue','Doanh thu POS']].map(([field,label]) => <label key={field} className="block">{label}<input type="number" min="0" step="1" className="block w-full rounded border p-2" value={previewForm[field]} onChange={event => { setPreviewForm(current => ({ ...current,[field]:event.target.value })); setVariance(null); }} /></label>)}
      <button className="rounded bg-blue-700 px-4 py-2 text-white">Tính độ lệch</button>{variance !== null && <p role="status">Độ lệch: {variance.toLocaleString('vi-VN')} đ</p>}
    </form>
  </div>;
}
