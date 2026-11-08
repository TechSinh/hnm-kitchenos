import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowRightLeft, Plus, Search, Eye, X, Save, RefreshCw, Trash2, Loader2, AlertCircle, Database, ScanLine } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { executeExport, recoverExport } from './exportRecovery.mjs';
import { resolveScannedBatch } from './batchScan.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';

const loadBatches = () => loadCompletePages(
  (from, to) => supabase.from('inventory_batches').select('*', { count: 'exact' }).gt('qty', 0).order('id').range(from, to),
  batch => batch.id,
);

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const EXPORT_TYPES = {
  INTERNAL_B1: { label: 'Xuất nội bộ B1', color: 'bg-blue-100 text-blue-700' },
  TRANSFER_T1: { label: 'Chuyển Siêu thị T1', color: 'bg-amber-100 text-amber-700' },
  TRANSFER_T4: { label: 'Chuyển Siêu thị T4', color: 'bg-purple-100 text-purple-700' },
  WASTE: { label: 'Hủy hàng / Hao hụt', color: 'bg-red-100 text-red-700' },
};

const generateExportCode = () => {
  const now = new Date();
  const dateStr = `${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`;
  return `PX-${dateStr}-${crypto.randomUUID().replace(/-/g, '').substring(0, 6)}`;
};

export default function ExportManager() {
  const { user } = useAuth();
  return <ExportPanel key={user?.id || 'anonymous'} userId={user?.id} />;
}

function ExportPanel({ userId }) {
  const storageKey = userId ? `hnm.fefo-export.pending.${userId}` : '';
  const [recovery] = useState(() => {
    if (!storageKey) return { request: null, error: '' };
    try { return { request: recoverExport(sessionStorage, storageKey), error: '' }; }
    catch (error) { return { request: null, error: `Lỗi khôi phục: ${error.message}` }; }
  });
  const [pending, setPending] = useState(recovery.request);
  const [storageError, setStorageError] = useState(recovery.error);
  const inFlight = useRef(false);

  const [exports, setExports] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [batches, setBatches] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [viewExport, setViewExport] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [scanCode, setScanCode] = useState('');

  const [form, setForm] = useState({
    export_code: '', export_date: new Date().toISOString().split('T')[0], export_type: 'INTERNAL_B1', warehouse: '', notes: '', items: [{ ingredient_id: '', quantity: '' }]
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resExports, resIng, resBatches] = await Promise.all([
        supabase.from('stock_exports').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name'),
        loadBatches()
      ]);
      if (resExports.error) throw resExports.error;
      if (resIng.error) throw resIng.error;
      setExports(resExports.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleOpenModal = () => {
    if (pending || storageError || !storageKey) return toast.error('Vui lòng xử lý yêu cầu đang chờ trước khi tạo phiếu mới.');
    setForm({ export_code: generateExportCode(), export_date: vietnamDate(), export_type: 'INTERNAL_B1', warehouse: '', notes: '', items: [{ ingredient_id: '', quantity: '' }] });
    setShowModal(true);
  };

  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_id: '', quantity: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    setForm({ ...form, items: newItems });
  };

  const handleScan = () => {
    try {
      const batch = resolveScannedBatch(batches, form.warehouse, scanCode);
      if (!ingredients.some(ing => ing.ingredient_id === batch.ingredient_id)) throw new Error('Không tìm thấy nguyên liệu.');
      setForm(current => {
        if (current.items.some(item => item.ingredient_id === batch.ingredient_id)) return current;
        const items = [...current.items];
        const emptyIdx = items.findIndex(i => !i.ingredient_id);
        if (emptyIdx >= 0) items[emptyIdx] = { ...items[emptyIdx], ingredient_id: batch.ingredient_id };
        else items.push({ ingredient_id: batch.ingredient_id, quantity: '' });
        return { ...current, items };
      });
      setScanCode('');
      toast.info('Đã chọn nguyên liệu từ mã lô quét.');
    } catch (error) { toast.error(error.message); }
  };

  const getTotalBatchQty = (ingId) => {
    if (!form.warehouse) return 0;
    return batches.filter(b => b.ingredient_id === ingId && b.warehouse === form.warehouse).reduce((sum, b) => sum + Number(b.qty || 0), 0);
  };

  const handleSave = async () => {
    if (!form.export_code || !form.warehouse) return toast.warning('Nhập mã phiếu và chọn kho!');
    if (form.items.some(i => !i.ingredient_id || Number(i.quantity) <= 0)) return toast.warning('Nhập đủ NVL và số lượng > 0!');

    const request = {
      key: crypto.randomUUID(), code: form.export_code.trim(), date: form.export_date, type: form.export_type, notes: form.notes,
      warehouses: [form.warehouse], items: form.items.map(item => ({ ingredient_id: item.ingredient_id, quantity: Number(item.quantity) }))
    };

    setSaving(true);
    try {
      await executeExport({
        storage: sessionStorage, storageKey, request, isRetry: false,
        send: async (saved) => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session?.user?.id !== userId) throw new Error('Tài khoản thay đổi.');
          return supabase.rpc('fn_process_export_fefo_v2', {
            p_idempotency_key: saved.key, p_export_code: saved.code, p_export_date: saved.date,
            p_export_type: saved.type, p_notes: saved.notes, p_items: saved.items, p_warehouses: saved.warehouses,
          });
        },
      });
      setPending(null); setShowModal(false); toast.success('Xuất kho FEFO thành công!'); await fetchData();
    } catch (error) {
      try { setPending(recoverExport(sessionStorage, storageKey)); setShowModal(false); } catch (e) { setStorageError(e.message); }
      toast.error(`Lỗi xuất kho: ${error.message}`);
    } finally { setSaving(false); }
  };

  const filteredExports = useMemo(() => exports.filter(e => String(e.export_code || '').toLowerCase().includes(searchTerm.toLowerCase())), [exports, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ArrowRightLeft className="w-7 h-7 text-blue-600" /> Quản lý Xuất Kho</h1>
          <p className="text-slate-500 mt-1 text-sm">Lập phiếu xuất kho theo lô (FEFO)</p>
        </div>
        <button onClick={handleOpenModal} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Tạo Phiếu Xuất</button>
      </div>

      {(pending || storageError || !storageKey) && (
        <div role="alert" className="mb-4 rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm flex justify-between items-center">
          <div><strong className="text-amber-800">Lưu ý:</strong> Yêu cầu xuất kho trước đó chưa hoàn tất. Vui lòng đồng bộ hoặc liên hệ Admin.</div>
          {pending && !storageError && <button type="button" disabled={saving} onClick={() => { /* logic retry */ }} className="rounded border border-amber-700 bg-white px-3 py-1.5 font-bold hover:bg-amber-100">Gửi lại</button>}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Tìm mã phiếu..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 border-b text-slate-600"><tr><th className="px-4 py-3">Mã Phiếu</th><th className="px-4 py-3">Ngày Xuất</th><th className="px-4 py-3">Loại Xuất</th><th className="px-4 py-3">Ghi chú</th><th className="px-4 py-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="5" className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr> : filteredExports.map(ex => (
                <tr key={ex.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{ex.export_code}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(ex.export_date)}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs font-bold ${EXPORT_TYPES[ex.export_type]?.color}`}>{EXPORT_TYPES[ex.export_type]?.label}</span></td>
                  <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{ex.notes || '-'}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => setViewExport(ex)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold">Chi tiết</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ArrowRightLeft className="w-5 h-5 text-blue-400"/> Tạo Phiếu Xuất Kho</h3>
              <button disabled={saving} onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border">
                <div><label className="text-xs font-bold text-slate-500 uppercase">Mã phiếu</label><input type="text" disabled value={form.export_code} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm bg-slate-200 font-bold" /></div>
                <div><label className="text-xs font-bold text-slate-500 uppercase">Ngày xuất</label><input type="date" value={form.export_date} onChange={e => setForm({...form, export_date: e.target.value})} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm" /></div>
                <div><label className="text-xs font-bold text-slate-500 uppercase">Kho xuất</label><select disabled={Boolean(pending)} value={form.warehouse} onChange={e => setForm({...form, warehouse: e.target.value})} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm font-bold text-blue-600"><option value="">-- Chọn kho --</option>{[...new Set(batches.map(b => b.warehouse))].filter(Boolean).sort().map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Quét mã lô (FEFO)</label>
                <div className="flex gap-2 mt-1">
                  <div className="relative flex-1"><ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/><input value={scanCode} onChange={e => setScanCode(e.target.value)} onKeyDown={e => { if(e.key === 'Enter') { e.preventDefault(); handleScan(); } }} placeholder="Quét mã lô để chọn NVL..." className="w-full pl-10 pr-3 py-2 border rounded-lg text-sm" /></div>
                  <button type="button" onClick={handleScan} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold">Chọn</button>
                </div>
              </div>

              <div className="space-y-3">
                {form.items.map((item, idx) => {
                  const selectedIng = ingredients.find(i => i.ingredient_id === item.ingredient_id);
                  const available = getTotalBatchQty(item.ingredient_id);
                  return (
                    <div key={idx} className="flex gap-2 items-start bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div className="flex-1">
                        <select className="w-full px-3 py-2 border rounded-lg text-sm" value={item.ingredient_id} onChange={e => handleItemChange(idx, 'ingredient_id', e.target.value)}>
                          <option value="">-- Chọn NVL --</option>
                          {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id} disabled={getTotalBatchQty(ing.ingredient_id) <= 0}>{ing.item_name} (Tồn: {getTotalBatchQty(ing.ingredient_id)})</option>)}
                        </select>
                      </div>
                      <div className="w-32"><input type="number" min="0.1" step="0.1" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} placeholder="Số lượng" className="w-full px-3 py-2 border rounded-lg text-sm font-bold text-right" /></div>
                      <div className="w-12 pt-2 text-sm font-bold text-slate-500">{selectedIng?.unit || '...'}</div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  );
                })}
                <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-blue-100"><Plus className="w-4 h-4"/> Thêm dòng</button>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <span className="text-sm font-semibold text-slate-500">Hệ thống tự động trừ lô theo FEFO</span>
              <div className="flex gap-2">
                <button disabled={saving} onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold text-slate-600 hover:bg-slate-100">Hủy</button>
                <button onClick={handleSave} disabled={saving || Boolean(pending)} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2"><Save className="w-4 h-4"/> Xác nhận Xuất</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}