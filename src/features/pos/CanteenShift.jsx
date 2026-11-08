// src/features/pos/CanteenShift.jsx
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock, AlertTriangle, Calculator, ShieldAlert,
  CheckCircle2, RefreshCw, FileText, Search, Database,
  ServerCrash, ListTodo, Wifi, WifiOff
} from 'lucide-react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { canteenMilestones, milestoneLate, reconcileShift } from './canteenRules.mjs';
import { completeCanteenMilestone, getMockPosSummary, listCanteenMilestones, listMockReconciliations, recordMockReconciliation } from './canteenMockStore.mjs';
import PosDeviceRegistry from './PosDeviceRegistry';
import { getQueuedPosTransactionCount, subscribeToPosOutboxChanges } from '../../services/posOutbox';
import { validatePosSyncStatus } from './syncStatus.mjs';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

export default function CanteenShift() {
  const { role } = useAuth();
  const [activeTab, setActiveTab] = useState('milestones'); // 'milestones' | 'reconciliation' | 'devices'

  const [date, setDate] = useState(vietnamDate());
  const [records, setRecords] = useState([]);
  const [milestonesLoading, setMilestonesLoading] = useState(true);
  const [milestonesError, setMilestonesError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [keys, setKeys] = useState({});
  const [now, setNow] = useState(() => Date.now());

  // Reconciliation State
  const [floor, setFloor] = useState('2');
  const [summary, setSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({ opening: '', cash: '', transfer: '' });
  const [previewForm, setPreviewForm] = useState({ opening: '', cash: '', transfer: '', revenue: '' });
  const [variance, setVariance] = useState(null);
  const [reconciliationKey, setReconciliationKey] = useState(() => crypto.randomUUID());
  const [reconciliationError, setReconciliationError] = useState('');
  const [reconciliationBusy, setReconciliationBusy] = useState(false);
  const [localOutbox, setLocalOutbox] = useState({ count: null, error: '' });
  const [outboxRefresh, setOutboxRefresh] = useState(0);
  const [serverSync, setServerSync] = useState({ data: null, error: '' });

  const requestId = useRef(0);
  const milestoneRequestId = useRef(0);

  // 1. LOAD MILESTONES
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

  // 2. LOAD OUTBOX STATUS (LOCAL)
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

  // 3. LOAD RECONCILIATION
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

  // 4. LOAD SERVER SYNC STATUS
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

  // 5. HANDLERS
  const complete = async index => {
    setBusy(true);
    const key = keys[index] || crypto.randomUUID();
    setKeys(current => ({ ...current, [index]: key }));
    try {
      if (date !== vietnamDate()) throw new Error('Chỉ ghi mốc cho ngày hiện tại.');
      if (isMockDataEnabled) completeCanteenMilestone(key,date,index);
      else { const { error: failure } = await supabase.rpc('fn_complete_canteen_milestone',{ p_key:key,p_date:date,p_milestone:index + 1 }); if (failure) throw failure; }
      await load(date);
      toast.success('Đã ghi nhận mốc thời gian.');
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
      toast.success('Đã lưu ảnh chụp đối soát thủ công.');
      setReconciliationKey(crypto.randomUUID()); await loadReconciliation(date,floor);
    } catch (failure) { setReconciliationError(failure.message); }
    finally { setReconciliationBusy(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Ca căng tin T2/T4 & Đối soát POS</h1>
            <p className="text-slate-500 mt-1 text-sm">Định mức T2: 1.100 suất, T4: 300 suất, 40.000đ/suất</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-xl shadow-sm">
              <span className="text-sm font-semibold text-slate-600">Ngày ca:</span>
              <input
                disabled={reconciliationBusy || busy}
                type="date"
                className="bg-transparent font-bold text-slate-800 outline-none cursor-pointer"
                value={date}
                onChange={event => {
                  setDate(event.target.value); setKeys({}); setForm({ opening:'', cash:'', transfer:'' }); setReconciliationKey(crypto.randomUUID());
                }}
              />
            </label>
            <button onClick={() => { load(date); loadReconciliation(date, floor); }} className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 shadow-sm" title="Làm mới">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TABS */}
        <div className="flex border-b border-slate-200 bg-white rounded-t-xl px-2 pt-2 shadow-sm overflow-x-auto">
          <button
            onClick={() => setActiveTab('milestones')}
            className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg whitespace-nowrap ${
              activeTab === 'milestones' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ListTodo size={18} /> Tiến độ 15 Mốc ca
          </button>
          <button
            onClick={() => setActiveTab('reconciliation')}
            className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg whitespace-nowrap ${
              activeTab === 'reconciliation' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calculator size={18} /> Đối soát POS (Chạy tay)
          </button>
          {String(role || '').toUpperCase() === 'ADMIN' && (
            <button
              onClick={() => setActiveTab('devices')}
              className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 rounded-t-lg whitespace-nowrap ${
                activeTab === 'devices' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Database size={18} /> Quản lý Thiết bị
            </button>
          )}
        </div>

        {/* NỘI DUNG TAB 1: TIẾN ĐỘ CA */}
        {activeTab === 'milestones' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h2 className="font-bold text-slate-800">Tiến độ 15 mốc thời gian</h2>
              <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-1 rounded-md">Có 7 mốc bắt buộc (Đỏ)</span>
            </div>
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full text-left text-sm relative">
                <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-4 py-3 font-semibold w-16 text-center">STT</th>
                    <th className="px-4 py-3 font-semibold">Mốc thời gian</th>
                    <th className="px-4 py-3 font-semibold">Công việc</th>
                    <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                    <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {milestonesLoading ? (
                    <tr><td colSpan={5} className="text-center py-8 text-slate-500">Đang tải tiến độ ca...</td></tr>
                  ) : milestonesError ? (
                    <tr><td colSpan={5} className="text-center py-8 text-rose-600 font-semibold">{milestonesError}</td></tr>
                  ) : canteenMilestones.map(([time,label,mandatory], index) => {
                    const item = records.find(record => record.milestone === index + 1);
                    const late = mandatory && (item ? milestoneLate(date,time,item.completed_at) : now > Date.parse(`${date}T${time}:00+07:00`));

                    return (
                      <tr key={index} className={`hover:bg-slate-50 transition-colors ${late ? 'bg-rose-50/50' : ''}`}>
                        <td className="px-4 py-3 text-center font-bold text-slate-400">{index + 1}</td>
                        <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">
                          {time} {mandatory && <span className="ml-1 text-[10px] text-rose-600 font-bold bg-rose-100 px-1.5 py-0.5 rounded">BẮT BUỘC</span>}
                        </td>
                        <td className={`px-4 py-3 ${late ? 'text-rose-700 font-semibold' : 'text-slate-600'}`}>{label}</td>
                        <td className="px-4 py-3 text-center">
                          {item ? (
                            <span className={`text-xs font-bold ${late ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {late ? 'Hoàn thành trễ' : 'Đã hoàn thành'}
                            </span>
                          ) : (
                            <span className={`text-xs font-bold ${late ? 'text-rose-600' : 'text-slate-400'}`}>
                              {late ? 'Quá hạn' : 'Chưa hoàn thành'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!item ? (
                            <button
                              type="button"
                              disabled={busy || date !== vietnamDate()}
                              className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition disabled:opacity-50"
                              onClick={() => complete(index)}
                            >
                              Ghi nhận
                            </button>
                          ) : (
                            <span className="text-slate-400 text-xs italic">Đã ghi</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NỘI DUNG TAB 2: ĐỐI SOÁT POS (CHẠY TAY) */}
        {activeTab === 'reconciliation' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">

            {/* BANNER CẢNH BÁO CHẠY TAY */}
            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
              <ShieldAlert className="text-amber-600 shrink-0 mt-0.5" size={24} />
              <div>
                <h3 className="font-bold text-amber-900 text-lg">Chế độ Đối soát Thủ công (Chưa kết nối MISA)</h3>
                <p className="text-sm text-amber-800 mt-1">
                  Hệ thống chưa có API Credentials từ MISA. Vui lòng nhập số liệu thực tế bằng tay.
                  Các nút "Chốt sổ" tự động đang bị khóa để bảo vệ dữ liệu tài chính.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* CỘT TRÁI: FORM NHẬP LIỆU THỦ CÔNG (NỔI BẬT) */}
              <div className="lg:col-span-2 space-y-4">
                <form onSubmit={saveReconciliation} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-800 p-4 flex justify-between items-center">
                    <h2 className="text-white font-bold flex items-center gap-2"><Calculator size={18} className="text-emerald-400"/> Nhập số liệu đối soát</h2>
                    <select
                      disabled={reconciliationBusy}
                      className="bg-slate-700 text-white border border-slate-600 rounded-lg px-3 py-1.5 text-sm font-semibold outline-none"
                      value={floor}
                      onChange={event => { setFloor(event.target.value); setForm({ opening:'', cash:'', transfer:'' }); setReconciliationKey(crypto.randomUUID()); }}
                    >
                      <option value="2">Căng tin Tầng 2</option>
                      <option value="4">Căng tin Tầng 4</option>
                    </select>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Hiển thị doanh thu POS tự động */}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                      <p className="text-xs font-bold text-blue-600 uppercase mb-1">Doanh thu POS ghi nhận (Hệ thống)</p>
                      <p className="text-3xl font-black text-blue-700">{summary ? Number(summary.revenue).toLocaleString('vi-VN') : '---'} đ</p>
                      <p className="text-xs text-blue-600 mt-1">{summary ? `${summary.transaction_count} giao dịch | ${summary.unassigned_count} giao dịch thiếu tầng` : 'Đang tải...'}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">Tiền lẻ đầu ca</label>
                        <input
                          disabled={reconciliationBusy}
                          type="number" min="0" step="1"
                          className="w-full text-lg font-bold text-slate-800 rounded-xl border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                          value={form.opening}
                          onChange={event => { setForm(current => ({ ...current, opening: event.target.value })); setReconciliationKey(crypto.randomUUID()); }}
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">Tiền mặt thực đếm</label>
                        <input
                          disabled={reconciliationBusy}
                          type="number" min="0" step="1"
                          className="w-full text-lg font-bold text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-300 p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-shadow"
                          value={form.cash}
                          onChange={event => { setForm(current => ({ ...current, cash: event.target.value })); setReconciliationKey(crypto.randomUUID()); }}
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">Chuyển khoản</label>
                        <input
                          disabled={reconciliationBusy}
                          type="number" min="0" step="1"
                          className="w-full text-lg font-bold text-slate-800 rounded-xl border border-slate-300 p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                          value={form.transfer}
                          onChange={event => { setForm(current => ({ ...current, transfer: event.target.value })); setReconciliationKey(crypto.randomUUID()); }}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    {reconciliationError && (
                      <p role="alert" className="text-sm font-bold text-rose-600 bg-rose-50 p-2 rounded-lg border border-rose-200">{reconciliationError}</p>
                    )}

                    <div className="flex flex-col md:flex-row justify-between items-center gap-4 pt-4 border-t border-slate-100">
                      <div className="text-xs text-slate-500 italic max-w-sm">
                        * Chỉ lưu ảnh chụp. Không ảnh hưởng đến tồn kho. Không xác nhận chốt sổ tự động.
                      </div>
                      <div className="flex gap-2 w-full md:w-auto">
                        <button
                          type="button"
                          disabled={true}
                          title="Chức năng tự động đang khóa do chưa có MISA"
                          className="flex-1 md:flex-none px-4 py-3 bg-slate-100 text-slate-400 rounded-xl font-bold text-sm cursor-not-allowed border border-slate-200 flex items-center justify-center gap-2"
                        >
                          <ServerCrash size={16}/> Chốt sổ (Đang khóa)
                        </button>
                        <button
                          type="submit"
                          disabled={reconciliationBusy || !summary}
                          className="flex-1 md:flex-none px-6 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition disabled:opacity-50 shadow-md shadow-blue-200 flex items-center justify-center gap-2"
                        >
                          {reconciliationBusy ? <RefreshCw size={18} className="animate-spin"/> : <FileText size={18}/>} Lưu ảnh chụp
                        </button>
                      </div>
                    </div>
                  </div>
                </form>

                {/* FORM TÍNH THỬ ĐỘ LỆCH (V2 CARD) */}
                <form onSubmit={calculate} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Calculator size={16} className="text-amber-500"/> Công cụ tính độ lệch nhanh (Dry-run)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      ['opening','Lẻ đầu ca'],['cash','Tiền mặt'],['transfer','Chuyển khoản'],['revenue','Doanh thu POS']
                    ].map(([field,label]) => (
                      <div key={field}>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">{label}</label>
                        <input
                          type="number" min="0" step="1"
                          className="w-full text-sm font-semibold rounded-lg border border-slate-300 p-2 focus:ring-blue-500"
                          value={previewForm[field]}
                          onChange={event => { setPreviewForm(current => ({ ...current, [field]: event.target.value })); setVariance(null); }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <button className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg text-sm hover:bg-slate-900 transition">Tính độ lệch</button>
                    {variance !== null && (
                      <div className={`px-4 py-2 rounded-lg font-black text-lg ${variance === 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        Lệch: {variance.toLocaleString('vi-VN')} đ
                      </div>
                    )}
                  </div>
                </form>
              </div>

              {/* CỘT PHẢI: TRẠNG THÁI & LỊCH SỬ */}
              <div className="space-y-4">
                {/* Outbox & Server Sync Status */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Trạng thái Đồng bộ</h3>

                  <div className="space-y-3 text-sm">
                    <div className={`p-3 rounded-xl border ${localOutbox.error ? 'bg-rose-50 border-rose-200 text-rose-700' : localOutbox.count > 0 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                      <p className="font-bold flex items-center gap-2">
                        {localOutbox.count > 0 ? <WifiOff size={16}/> : <Wifi size={16}/>} Hàng đợi (Trình duyệt)
                      </p>
                      <p className="mt-1 text-xs">{localOutbox.error || (localOutbox.count === 0 ? 'Đã đồng bộ toàn bộ' : `Còn ${localOutbox.count} giao dịch chờ gửi`)}</p>
                    </div>

                    <div className={`p-3 rounded-xl border ${serverSync.error ? 'bg-rose-50 border-rose-200 text-rose-700' : serverSync.data ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>
                      <p className="font-bold flex items-center gap-2"><Database size={16}/> Máy chủ</p>
                      <p className="mt-1 text-xs">{serverSync.error || (serverSync.data ? `${serverSync.data.synced}/${serverSync.data.devices} thiết bị đã xác nhận` : 'Đang tải...')}</p>
                    </div>

                    <button type="button" onClick={() => setOutboxRefresh(v => v + 1)} className="w-full py-2 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200">Kiểm tra lại trạng thái</button>
                  </div>
                </div>

                {/* Lịch sử đối soát */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-slate-200 bg-slate-50"><h3 className="font-bold text-slate-800">Lịch sử đối soát</h3></div>
                  <div className="overflow-y-auto max-h-[300px] p-4 space-y-3">
                    {history.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center italic py-4">Chưa có dữ liệu.</p>
                    ) : (
                      history.map(item => (
                        <div key={item.id} className="border border-slate-100 rounded-xl p-3 text-sm hover:bg-slate-50 transition">
                          <p className="font-bold text-slate-800 flex justify-between">
                            <span>Tầng {item.floor}</span>
                            <span className="text-xs font-normal text-slate-500">{new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                          </p>
                          <p className="text-xs text-slate-600 mt-1">POS: <strong>{Number(item.pos_revenue).toLocaleString('vi-VN')} đ</strong> ({item.transaction_count} GD)</p>
                          <p className={`text-xs font-bold mt-1 ${item.variance_amount === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            Độ lệch: {Number(item.variance_amount).toLocaleString('vi-VN')} đ
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NỘI DUNG TAB 3: QUẢN LÝ THIẾT BỊ (ADMIN) */}
        {activeTab === 'devices' && String(role || '').toUpperCase() === 'ADMIN' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-lg font-bold text-slate-800">Quản lý liên kết Thiết bị POS</h2>
              <p className="text-sm text-slate-500 mt-1">Liên kết thiết bị tách biệt với tiến độ ca. Xóa dữ liệu trình duyệt sẽ cần liên kết lại.</p>
            </div>
            <PosDeviceRegistry />
          </div>
        )}

      </div>
    </div>
  );
}