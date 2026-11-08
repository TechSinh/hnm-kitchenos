import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowRightLeft, Plus, Search, Eye, X, Save, RefreshCw, Trash2, Loader2, AlertCircle, Database } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { executeExport, recoverExport } from './exportRecovery.mjs';
import { resolveScannedBatch } from './batchScan.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';

const loadBatches = () => loadCompletePages(
  (from, to) => supabase.from('inventory_batches').select('*', { count: 'exact' })
    .gt('qty', 0).order('id').range(from, to),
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
  const randomStr = crypto.randomUUID().replace(/-/g, '').substring(0, 6);
  return `PX-${dateStr}-${randomStr}`;
};

const INITIAL_FORM = {
  export_code: '',
  export_date: new Date().toISOString().split('T')[0],
  export_type: 'INTERNAL_B1',
  warehouse: '',
  notes: '',
  items: [{ ingredient_id: '', quantity: '' }]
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
    catch (error) { return { request: null, error: `Không khôi phục được yêu cầu xuất kho: ${error.message}` }; }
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
  const [form, setForm] = useState(INITIAL_FORM);
  const [scanCode, setScanCode] = useState('');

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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const refreshBatches = async () => {
    setLoadingBatches(true);
    try {
      setBatches(await loadBatches());
      toast.success('Đã cập nhật dữ liệu Lô hàng mới nhất!');
    } catch (err) {
      toast.error('Lỗi làm mới Lô hàng: ' + err.message);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleOpenModal = () => {
    if (pending || storageError || !storageKey || inFlight.current) {
      toast.error('Cần xử lý yêu cầu đang chờ hoặc lỗi lưu trữ trước khi xuất kho.');
      return;
    }
    setForm({ ...INITIAL_FORM, export_date: vietnamDate(), export_code: generateExportCode() });
    refreshBatches();
    setShowModal(true);
  };

  const filteredExports = useMemo(() => {
    return exports.filter(e => String(e.export_code || '').toLowerCase().includes(searchTerm.toLowerCase()) || e.notes?.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [exports, searchTerm]);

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
      if (!ingredients.some(ingredient => ingredient.ingredient_id === batch.ingredient_id)) {
        throw new Error('Không tìm thấy nguyên liệu của lô trong danh mục.');
      }
      setForm(current => {
        if (current.items.some(item => item.ingredient_id === batch.ingredient_id)) return current;
        const items = [...current.items];
        const emptyIndex = items.findIndex(item => !item.ingredient_id && !item.quantity);
        if (emptyIndex >= 0) items[emptyIndex] = { ...items[emptyIndex], ingredient_id: batch.ingredient_id };
        else items.push({ ingredient_id: batch.ingredient_id, quantity: '' });
        return { ...current, items };
      });
      setScanCode('');
      toast.info('Đã chọn nguyên liệu. Máy chủ vẫn chọn lô xuất theo FEFO.');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const getIngInfo = (id) => ingredients.find(i => i.ingredient_id === id);
  const getTotalBatchQty = (ingId, exportDate = form.export_date) => {
    if (!exportDate) return 0;
    return batches
      .filter(b => b.ingredient_id === ingId && b.warehouse === form.warehouse
        && (!b.expiry_date || b.expiry_date >= (exportDate > vietnamDate() ? exportDate : vietnamDate())))
      .reduce((sum, b) => sum + Number(b.qty || 0), 0);
  };

  const submitExport = async (request, isRetry) => {
    if (inFlight.current || storageError || !storageKey) return;
    inFlight.current = true;
    setSaving(true);
    setPending(request);
    try {
      await executeExport({
        storage: sessionStorage, storageKey, request, isRetry,
        send: async saved => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session?.user?.id !== userId) throw new Error('Tài khoản đã thay đổi; đăng nhập lại đúng tài khoản.');
          return supabase.rpc('fn_process_export_fefo_v2', {
            p_idempotency_key: saved.key, p_export_code: saved.code, p_export_date: saved.date,
            p_export_type: saved.type, p_notes: saved.notes, p_items: saved.items,
            p_warehouses: saved.warehouses,
          });
        },
      });
      setPending(null);
      setShowModal(false);
      toast.success('Xuất kho FEFO thành công.');
      await fetchData();
    } catch (error) {
      try {
        const saved = recoverExport(sessionStorage, storageKey);
        setPending(saved);
        if (saved) setShowModal(false);
      } catch (failure) {
        setStorageError(`Không đọc được yêu cầu xuất kho đang chờ: ${failure.message}`);
        setShowModal(false);
      }
      toast.error(`Không xác nhận được xuất kho: ${error.message || 'Lỗi không xác định'}. Kiểm tra yêu cầu đang chờ trước khi tiếp tục.`);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (pending || storageError || !storageKey || inFlight.current) return;
    if (!form.export_code || form.export_code.trim() === '') return toast.warning('Mã phiếu xuất không được để trống!');
    if (!form.export_date) return toast.warning('Ngày xuất không được để trống!');
    if (!form.warehouse) return toast.warning('Chọn kho xuất.');
    if (form.items.some(i => !i.ingredient_id || !i.quantity || !Number.isFinite(Number(i.quantity)) || Number(i.quantity) <= 0)) return toast.warning('Vui lòng chọn nguyên liệu và nhập số lượng hợp lệ!');
    await submitExport({ key: crypto.randomUUID(), code: form.export_code.trim(), date: form.export_date,
      type: form.export_type, notes: form.notes, warehouses: [form.warehouse],
      items: form.items.map(item => ({ ingredient_id: item.ingredient_id, quantity: Number(item.quantity) })) }, false);
  };

  // ... (Phần JSX return giữ nguyên giao diện như cũ, tôi rút gọn ở đây để bạn dễ nhìn, nhưng khi copy nhớ copy toàn bộ file)
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER & SEARCH & TABLE (Giữ nguyên như phiên bản trước) */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ArrowRightLeft className="w-7 h-7 text-blue-600" /> Xuất Kho & Điều chuyển</h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý phiếu xuất kho tự động theo Lô (FEFO)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới</button>
          <button onClick={handleOpenModal} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Tạo Phiếu Xuất</button>
        </div>
      </div>

      <p className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">Hiện tại: tạo phiếu xuất thủ công, chọn kho và nguyên liệu; máy chủ phân bổ lô theo FEFO. Xuất tự động từ định mức BOM hoặc lệnh sản xuất chưa được kết nối, cần đối chiếu định mức trước khi ghi phiếu.</p>

      {(pending || storageError || !storageKey) && <div role="alert" className="mb-4 rounded border border-amber-400 bg-amber-50 p-4 text-sm">
        {storageError || (!storageKey ? 'Không xác định được tài khoản xuất kho.' : 'Yêu cầu xuất kho chưa được xác nhận. Gửi lại cùng yêu cầu trước khi tạo phiếu khác.')}
        <p>Yêu cầu chỉ được lưu trong tab này; nếu đóng tab hoặc đổi thiết bị cần đối soát trước khi xuất lại.</p>
        {pending && !storageError && <button type="button" disabled={saving} onClick={() => submitExport(pending, true)} className="mt-2 rounded border border-amber-700 bg-white px-3 py-2 font-bold disabled:opacity-50">Gửi lại yêu cầu đang chờ</button>}
      </div>}

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã phiếu..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Xuất</th>
                <th className="px-4 py-3 font-semibold">Loại Xuất</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="6" className="text-center py-8 text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto"/></td></tr> : filteredExports.map(ex => {
                const type = EXPORT_TYPES[ex.export_type] || EXPORT_TYPES.INTERNAL_B1;
                return (
                  <tr key={ex.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{ex.export_code}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(ex.export_date)}</td>
                    <td className="px-4 py-3"><span className={`px-2.5 py-1 rounded-md text-xs font-bold ${type.color}`}>{type.label}</span></td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{ex.notes || '-'}</td>
                    <td className="px-4 py-3 text-center"><span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">Hoàn thành</span></td>
                    <td className="px-4 py-3 text-right"><button onClick={() => setViewExport(ex)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto"><Eye className="w-3.5 h-3.5"/> Chi tiết</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ArrowRightLeft className="w-5 h-5 text-blue-400"/> Tạo Phiếu Xuất Kho</h3>
              <button disabled={saving} onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>

            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Kho xuất <span className="text-red-500">*</span></label>
              <select disabled={saving || Boolean(pending)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.warehouse} onChange={e => setForm({ ...form, warehouse: e.target.value })}>
                <option value="">-- Chọn kho --</option>
                {[...new Set(batches.map(batch => batch.warehouse).filter(value => typeof value === 'string' && value.trim()))].sort().map(warehouse => <option key={warehouse} value={warehouse}>{warehouse}</option>)}
              </select>
              <p className="mt-1 text-xs text-slate-500">Tồn hiển thị chỉ tham khảo; máy chủ kiểm tra và khóa lô khi xuất.</p>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-sm text-blue-800 flex items-start gap-2 justify-between">
                 <div className="flex items-start gap-2"><AlertCircle className="w-5 h-5 shrink-0" /><p>Hệ thống đang áp dụng nguyên tắc <strong>FEFO</strong>.</p></div>
                 <button onClick={refreshBatches} disabled={loadingBatches} className="px-2 py-1 bg-white border border-blue-300 rounded text-xs font-bold hover:bg-blue-100 flex items-center gap-1 shrink-0"><Database className="w-3 h-3" /> {loadingBatches ? 'Đang tải...' : 'Cập nhật Lô'}</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu xuất <span className="text-red-500">*</span></label><input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-700" value={form.export_code} onChange={e => setForm({...form, export_code: e.target.value})} /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày xuất</label><input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.export_date} onChange={e => setForm({...form, export_date: e.target.value})} /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại xuất</label><select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.export_type} onChange={e => setForm({...form, export_type: e.target.value})}>{Object.entries(EXPORT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
              </div>

              <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label><input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Xuất nguyên liệu cho ca trưa..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>

              <div className="border-t border-slate-200 pt-4">
                <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="fefo-batch-scan">Quét mã lô hoặc UUID</label>
                <div className="flex gap-2 mb-1">
                  <input id="fefo-batch-scan" value={scanCode} disabled={saving || Boolean(pending)}
                    onChange={event => setScanCode(event.target.value)}
                    onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); handleScan(); } }}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <button type="button" disabled={saving || Boolean(pending)} onClick={handleScan} className="rounded-lg bg-slate-700 px-3 text-sm font-bold text-white">Chọn nguyên liệu</button>
                </div>
                <p className="mb-3 text-xs text-slate-500">Quét để nhận diện nguyên liệu, không chỉ định lô: máy chủ xuất theo FEFO.</p>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách hàng xuất</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100"><Plus className="w-3.5 h-3.5"/> Thêm dòng</button>
                </div>

                <div className="space-y-3">
                  {form.items.map((item, idx) => {
                    const selectedIng = getIngInfo(item.ingredient_id);
                    const availableLôQty = getTotalBatchQty(item.ingredient_id);
                    return (
                      <div key={idx} className="flex flex-col gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <div className="flex gap-2 items-start">
                          <div className="flex-1">
                            <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={item.ingredient_id} onChange={e => handleItemChange(idx, 'ingredient_id', e.target.value)}>
                              <option value="">-- Chọn mặt hàng --</option>
                              {ingredients.map(inv => {
                                const batchQty = getTotalBatchQty(inv.ingredient_id);
                                return <option key={inv.ingredient_id} value={inv.ingredient_id} disabled={batchQty <= 0} className={batchQty <= 0 ? 'text-slate-400' : ''}>{inv.item_name} {batchQty > 0 ? `(Khả dụng: ${batchQty} ${inv.unit})` : '(Chưa có Lô)'}</option>;
                              })}
                            </select>
                          </div>
                          <div className="w-32"><input type="number" min="0.1" step="0.1" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-600" placeholder="Số lượng" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} /></div>
                          <div className="w-16 pt-2"><span className="text-sm font-bold text-slate-600">{selectedIng ? selectedIng.unit : '...'}</span></div>
                          <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                        </div>
                        {item.ingredient_id && Number(item.quantity) > availableLôQty && <p className="text-xs text-red-600 font-bold ml-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Số lượng xuất vượt quá tồn kho khả dụng!</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button disabled={saving} onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Đóng</button>
              <button onClick={handleSave} disabled={saving || Boolean(pending) || Boolean(storageError)} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận Xuất kho
              </button>
            </div>
          </div>
        </div>
      )}

      {viewExport && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewExport.export_code}</h3>
              <button onClick={() => setViewExport(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày xuất:</span> <span className="font-bold">{formatDate(viewExport.export_date)}</span></div>
                <div><span className="text-slate-500">Loại:</span> <span className="font-bold">{EXPORT_TYPES[viewExport.export_type]?.label}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewExport.notes || '-'}</span></div>
              </div>
              <p className="text-center text-slate-500 italic text-sm mt-4">(Chi tiết các mặt hàng đã xuất được lưu trong Database)</p>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button onClick={() => setViewExport(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}