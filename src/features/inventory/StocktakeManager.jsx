import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck, Search, Eye, Save, RefreshCw, CheckCircle, Loader2, Send, ShieldCheck, Box, Layers
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';
import { useAuth } from '../../contexts/AuthContext';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

const stocktakeSchemaErrorMessage = (error) => {
  const message = String(error?.message || '');
  const missingTable = error?.code === 'PGRST205' && /hnm_stocktake_(sessions|lines)/i.test(message);
  const missingFunction = error?.code === 'PGRST202' && /fn_(create_stocktake_draft|save_stocktake_counts)/i.test(message);
  if (!missingTable && !missingFunction) return null;
  return `Chưa thể dùng kiểm kê theo lô vì Supabase chưa nhận diện bảng/hàm cần thiết.`;
};

const generateStocktakeCode = () => {
  const now = new Date();
  const dateStr = `${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`;
  const randomStr = crypto.randomUUID().replace(/-/g, '').substring(0, 6);
  return `KK-${dateStr}-${randomStr}`;
};

export default function StocktakeManager() {
  const { role } = useAuth();
  const canCount = ['ADMIN', 'WAREHOUSE'].includes(String(role || '').toUpperCase());
  const canApprove = String(role || '').toUpperCase() === 'ADMIN';

  const [activeTab, setActiveTab] = useState('SESSIONS'); // SESSIONS | STOCK
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Stock State
  const [batches, setBatches] = useState([]);
  const [batchLoading, setBatchLoading] = useState(true);

  // Session State
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [draftCode, setDraftCode] = useState(() => generateStocktakeCode());
  const [draftDate, setDraftDate] = useState(vietnamDate());
  const [draftNotes, setDraftNotes] = useState('');
  const [draftSession, setDraftSession] = useState(null);
  const [draftLines, setDraftLines] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftError, setDraftError] = useState('');

  const fetchBatches = async () => {
    setBatchLoading(true);
    try {
      const rows = await loadCompletePages(
        // 🔁 ĐÃ SỬA: inventory_batches -> hnm_inventory_batches
        (from, to) => supabase.from('hnm_inventory_batches')
          .select('id,batch_code,ingredient_id,warehouse,qty,expiry_date', { count: 'exact' })
          .order('id').range(from, to),
        row => row.id,
      );
      setBatches(rows);
      setWarehouses([...new Set(rows.map(row => row.warehouse?.trim() || 'Chưa phân loại'))].sort());
    } catch (err) {
      toast.error('Không thể tải tồn kho theo lô.');
    } finally {
      setBatchLoading(false);
    }
  };

  const loadDrafts = async () => {
    try {
      const { data, error } = await supabase.from('hnm_stocktake_sessions')
        .select('id,stocktake_code,warehouse,stocktake_date,notes,status,created_at,submitted_at,approved_at')
        .order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      setDrafts(data || []);
    } catch (error) {
      toast.error('Không thể tải danh sách phiếu kiểm kê.');
    }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchBatches(), loadDrafts()]);
      setLoading(false);
    };
    init();
  }, []);

  const openCountDraft = async (session) => {
    setDraftLoading(true);
    try {
      const { data, error } = await supabase.from('hnm_stocktake_lines')
        .select('id,batch_id,batch_code,ingredient_id,ingredient_name,warehouse,expiry_date,unit,system_qty,actual_qty')
        .eq('session_id', session.id).order('expiry_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      setDraftSession(session);
      setDraftLines(data || []);
    } catch (error) {
      toast.error('Không tải được chi tiết phiếu.');
    } finally {
      setDraftLoading(false);
    }
  };

  const createCountDraft = async (event) => {
    event.preventDefault();
    if (!canCount || !selectedWarehouse || !draftCode.trim() || !draftDate) return;
    setDraftSaving(true);
    try {
      const warehouse = selectedWarehouse === 'Chưa phân loại' ? '__UNASSIGNED__' : selectedWarehouse;
      const { data, error } = await supabase.rpc('fn_create_stocktake_draft', {
        p_code: draftCode.trim(), p_date: draftDate, p_warehouse: warehouse, p_notes: draftNotes.trim() || null,
      });
      if (error) throw error;
      const session = { id: data, stocktake_code: draftCode.trim(), warehouse: selectedWarehouse, stocktake_date: draftDate, notes: draftNotes.trim(), status: 'DRAFT' };
      setDraftCode(generateStocktakeCode()); setDraftNotes('');
      await openCountDraft(session); await loadDrafts();
      toast.success('Đã tạo phiếu kiểm kê nháp.');
    } catch (error) {
      toast.error(`Lỗi tạo phiếu: ${error.message}`);
    } finally { setDraftSaving(false); }
  };

  const saveCountDraft = async () => {
    if (!draftSession || !canCount || draftSaving || draftSession.status !== 'DRAFT') return;
    const counts = draftLines.filter(line => line.actual_qty !== '' && line.actual_qty != null).map(line => ({ batch_id: line.batch_id, actual_qty: String(line.actual_qty).trim() }));
    if (!counts.length) return toast.error('Nhập số thực tế cho ít nhất một lô.');
    setDraftSaving(true);
    try {
      const { error } = await supabase.rpc('fn_save_stocktake_counts', { p_session_id: draftSession.id, p_counts: counts });
      if (error) throw error;
      toast.success(`Đã lưu số đếm.`);
      await openCountDraft(draftSession); await loadDrafts();
    } catch (error) { toast.error(`Lỗi lưu: ${error.message}`); } finally { setDraftSaving(false); }
  };

  const submitDraft = async () => {
    if (!draftSession || !canCount || draftSaving) return;
    if (!window.confirm('Gửi duyệt phiếu này? Sau khi gửi sẽ không thể sửa.')) return;
    setDraftSaving(true);
    try {
      const { error } = await supabase.rpc('fn_submit_stocktake', { p_session_id: draftSession.id });
      if (error) throw error;
      toast.success('Đã gửi duyệt.'); await openCountDraft({ ...draftSession, status: 'SUBMITTED' }); await loadDrafts();
    } catch (error) { toast.error(`Lỗi: ${error.message}`); } finally { setDraftSaving(false); }
  };

  const approveDraft = async () => {
    if (!draftSession || !canApprove || draftSaving) return;
    if (!window.confirm('XÁC NHẬN CHỐT SỔ: Tồn kho sẽ được điều chỉnh theo số liệu thực đếm. Bạn không thể hoàn tác!')) return;
    setDraftSaving(true);
    try {
      const { error } = await supabase.rpc('fn_approve_stocktake', { p_session_id: draftSession.id });
      if (error) throw error;
      toast.success('Đã chốt sổ và điều chỉnh tồn kho!'); await openCountDraft({ ...draftSession, status: 'APPROVED' }); await loadDrafts();
    } catch (error) { toast.error(`Lỗi: ${error.message}`); } finally { setDraftSaving(false); }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'DRAFT': return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">Bản nháp</span>;
      case 'SUBMITTED': return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">Chờ duyệt</span>;
      case 'APPROVED': return <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">Đã chốt</span>;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ClipboardCheck className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho</h1>
          <p className="text-slate-500 mt-1 text-sm">Đối soát số lượng thực tế và chốt điều chỉnh tồn kho</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { fetchBatches(); loadDrafts(); }} disabled={loading} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới</button>
        </div>
      </div>

      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('SESSIONS')} className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'SESSIONS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}><ClipboardCheck size={18}/> Phiếu kiểm kê</button>
        <button onClick={() => setActiveTab('STOCK')} className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'STOCK' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}><Layers size={18}/> Tồn kho hệ thống</button>
      </div>

      {activeTab === 'SESSIONS' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* CỘT TRÁI: TẠO PHIẾU & DANH SÁCH */}
          <div className="lg:col-span-1 space-y-4">
            <form onSubmit={createCountDraft} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="font-bold text-slate-800 border-b pb-2">Tạo phiếu mới</h2>
              <div><label className="text-sm font-semibold">Kho</label><select required disabled={!canCount || batchLoading} value={selectedWarehouse} onChange={e => setSelectedWarehouse(e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-sm"><option value="">Chọn kho…</option>{warehouses.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              <div><label className="text-sm font-semibold">Mã phiếu</label><input required disabled={!canCount} value={draftCode} onChange={e => setDraftCode(e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-sm font-mono" /></div>
              <div><label className="text-sm font-semibold">Ngày</label><input required type="date" disabled={!canCount} value={draftDate} onChange={e => setDraftDate(e.target.value)} className="mt-1 w-full rounded-lg border p-2 text-sm" /></div>
              <button disabled={!canCount || draftSaving || !warehouses.length} className="w-full rounded-lg bg-blue-600 py-2 text-sm font-bold text-white disabled:opacity-50">{draftSaving ? 'Đang tạo…' : 'Tạo phiếu nháp'}</button>
            </form>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-bold text-slate-800 border-b pb-2 mb-3">Lịch sử gần đây</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {drafts.length === 0 ? <p className="text-sm text-slate-500">Chưa có phiếu nào.</p> : drafts.map(d => (
                  <button key={d.id} onClick={() => openCountDraft(d)} className={`w-full text-left p-3 rounded-lg border text-sm transition ${draftSession?.id === d.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <div className="font-bold text-slate-800 flex justify-between items-center">{d.stocktake_code} {getStatusBadge(d.status)}</div>
                    <div className="text-xs text-slate-500 mt-1">{d.warehouse} · {d.stocktake_date}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: CHI TIẾT PHIẾU ĐANG MỞ */}
          <div className="lg:col-span-2">
            {!draftSession ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 shadow-sm text-center flex flex-col items-center justify-center h-full text-slate-400"><ClipboardCheck size={48} className="mb-4 opacity-20" /><p>Chọn một phiếu bên trái để xem chi tiết và duyệt.</p></div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
                <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center">
                  <div><h3 className="font-bold text-lg">{draftSession.stocktake_code}</h3><p className="text-xs text-slate-300">{draftSession.warehouse} · {draftSession.stocktake_date}</p></div>
                  <div className="flex gap-2">
                    {draftSession.status === 'DRAFT' && canCount && <button onClick={submitDraft} disabled={draftSaving} className="rounded bg-amber-600 px-4 py-2 text-sm font-bold flex items-center gap-1 hover:bg-amber-700"><Send size={16}/> Gửi duyệt</button>}
                    {draftSession.status === 'SUBMITTED' && canApprove && <button onClick={approveDraft} disabled={draftSaving} className="rounded bg-emerald-600 px-4 py-2 text-sm font-bold flex items-center gap-1 hover:bg-emerald-700"><ShieldCheck size={16}/> Phê duyệt chốt kho</button>}
                  </div>
                </div>
                <div className="flex-1 overflow-x-auto p-4">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-600 text-xs uppercase"><tr><th className="p-2">Mã lô</th><th className="p-2">Nguyên liệu</th><th className="p-2 text-right">Tồn chụp</th><th className="p-2">Thực đếm</th><th className="p-2 text-right">Chênh lệch</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {draftLines.map(line => {
                        const entered = line.actual_qty === '' || line.actual_qty == null ? null : Number(line.actual_qty);
                        const delta = entered == null ? null : entered - Number(line.system_qty);
                        return (
                          <tr key={line.id} className="hover:bg-slate-50">
                            <td className="p-2 font-mono text-xs">{line.batch_code || line.batch_id}</td>
                            <td className="p-2 font-medium">{line.ingredient_name || line.ingredient_id}</td>
                            <td className="p-2 text-right">{formatNum(line.system_qty)}</td>
                            <td className="p-2"><input type="number" min="0" step="0.001" disabled={!canCount || draftSaving || draftSession.status !== 'DRAFT'} value={line.actual_qty ?? ''} onChange={e => setDraftLines(curr => curr.map(i => i.id === line.id ? { ...i, actual_qty: e.target.value } : i))} className="w-24 rounded border px-2 py-1 text-right" /></td>
                            <td className={`p-2 text-right font-bold ${delta == null ? '' : delta < 0 ? 'text-red-600' : delta > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{delta == null ? '—' : `${delta > 0 ? '+' : ''}${formatNum(delta)}`}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {draftSession.status === 'DRAFT' && (
                  <div className="p-4 border-t bg-slate-50 flex justify-end">
                    <button onClick={saveCountDraft} disabled={!canCount || draftSaving} className="rounded bg-blue-600 px-6 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-50">{draftSaving ? 'Đang lưu…' : 'Lưu số đếm'}</button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'STOCK' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b flex justify-between items-center bg-slate-50">
            <h2 className="font-bold text-slate-800">Tồn kho hiện tại theo lô</h2>
            <input type="text" placeholder="Tìm mã lô, NVL..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-64 rounded-lg border px-3 py-1.5 text-sm" />
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 sticky top-0"><tr><th className="p-3">Mã lô</th><th className="p-3">Nguyên liệu</th><th className="p-3">Kho</th><th className="p-3">Hạn SD</th><th className="p-3 text-right">Tồn</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {batchLoading ? <tr><td colSpan={5} className="p-8 text-center">Đang tải...</td></tr> : batches.filter(b => (b.batch_code || b.id).toLowerCase().includes(searchTerm.toLowerCase())).map(b => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono text-xs">{b.batch_code || b.id}</td><td className="p-3 font-medium">{b.ingredient_id}</td><td className="p-3">{b.warehouse}</td><td className="p-3">{b.expiry_date}</td><td className="p-3 text-right font-bold">{formatNum(b.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}