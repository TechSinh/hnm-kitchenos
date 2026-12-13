import React, { useState, useEffect, useMemo } from 'react';
import { ArrowRightLeft, Plus, Search, X, Save, Trash2, Loader2, ScanLine, Camera } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import { resolveScannedBatch } from './batchScan.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';
import BarcodeScanner from '../../components/BarcodeScanner'; // 🟢 Import Camera Scanner
import { promptAction } from '../../components/ui/ConfirmDialog';

// 🔁 Đổi sang hnm_inventory_batches. Nếu DB thật là inventory_batches → bỏ prefix.
const loadBatches = () => loadCompletePages(
  (from, to) => supabase.from('hnm_inventory_batches').select('*', { count: 'exact' }).gt('qty', 0).order('id').range(from, to),
  batch => batch.id,
);

const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes} - ${day}/${month}/${year}`;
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
  const [exports, setExports] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanCode, setScanCode] = useState('');
  const [showScanner, setShowScanner] = useState(false); // 🟢 State Camera

  // 🟢 MODAL CHI TIẾT
  const [viewExport, setViewExport] = useState(null);
  const [viewItems, setViewItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  
  // 🔴 STATE CHO TÍNH NĂNG HỦY PHIẾU
  const [cancellingId, setCancellingId] = useState(null);

  const [form, setForm] = useState({
    export_code: '', export_date: new Date().toISOString().split('T')[0], export_type: 'INTERNAL_B1',
    warehouse: '', notes: '', items: [{ ingredient_id: '', quantity: '' }],
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resExports, resIng, resBatches] = await Promise.all([
        supabase.from('hnm_stock_issues').select('*').order('created_at', { ascending: false }),
        supabase.from('hnm_ingredients').select('*').order('item_name'),
        loadBatches(),
      ]);
      if (resExports.error) throw resExports.error;
      if (resIng.error) throw resIng.error;
      setExports(resExports.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleOpenModal = () => {
    setForm({
      export_code: generateExportCode(), export_date: vietnamDate(), export_type: 'INTERNAL_B1',
      warehouse: '', notes: '', items: [{ ingredient_id: '', quantity: '' }],
    });
    setShowModal(true);
  };

  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_id: '', quantity: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    setForm({ ...form, items: newItems });
  };

  // 🟢 SỬA LẠI HÀM SCAN ĐỂ NHẬN THAM SỐ TRUYỀN VÀO TỪ CAMERA
  const handleScan = (codeToScan = scanCode) => {
    try {
      const batch = resolveScannedBatch(batches, form.warehouse, codeToScan);
      if (!ingredients.some(ing => ing.ingredient_id === batch.ingredient_id))
        throw new Error('Không tìm thấy nguyên liệu.');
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
    const relevantBatches = form.warehouse
      ? batches.filter(b => b.ingredient_id === ingId && b.warehouse === form.warehouse)
      : batches.filter(b => b.ingredient_id === ingId);
    return relevantBatches.reduce((sum, b) => sum + Number(b.qty || 0), 0);
  };

  // 🔁 GỌI RPC TẠO PHIẾU: fn_issue_ingredient_batch
  const handleSave = async () => {
    if (!form.export_code || !form.warehouse) return toast.warning('Vui lòng chọn Kho xuất!');
    if (form.items.some(i => !i.ingredient_id || Number(i.quantity) <= 0))
      return toast.warning('Nhập đủ NVL và số lượng > 0!');

    setSaving(true);
    try {
      const { data, error } = await supabase.rpc('fn_issue_ingredient_batch', {
        p_idempotency_key: crypto.randomUUID(),
        p_export_code: form.export_code.trim(),
        p_export_date: form.export_date,
        p_export_type: form.export_type,
        p_notes: form.notes,
        p_warehouse: form.warehouse,
        p_items: form.items.map(i => ({ ingredient_id: i.ingredient_id, quantity: Number(i.quantity) })),
      });

      if (error) throw error;
      if (data && data.success === false) throw new Error(data.message);
      if (!data || !data.export_code) throw new Error('Database không trả về mã phiếu!');

      toast.success(`Xuất kho FEFO thành công! Tổng giá vốn: ${Number(data.total_amount || 0).toLocaleString('vi-VN')} đ`);
      setShowModal(false);
      await fetchData();
    } catch (error) {
      console.error(error);
      toast.error(`Lỗi xuất kho: ${error.message}`);
    } finally { setSaving(false); }
  };

  // 🔴 GỌI RPC HỦY PHIẾU: fn_cancel_stock_issue
  const handleCancel = async (id) => {
    const reasonInput = await promptAction({
      title: 'Hủy phiếu xuất kho?',
      description: 'Tồn kho sẽ được hoàn lại theo phiếu này. Không hoàn tác được.',
      label: 'Lý do hủy phiếu (bắt buộc)',
      confirmLabel: 'Hủy phiếu',
      cancelLabel: 'Giữ phiếu',
      tone: 'danger',
    });
    if (reasonInput === null) return;
    const reason = reasonInput;

    setCancellingId(id);
    try {
      const { data, error } = await supabase.rpc('fn_cancel_stock_issue', {
        p_issue_id: id,
        p_reason: reason.trim()
      });

      if (error) throw error;
      if (data && data.success === false) throw new Error(data.message);

      toast.success("Đã hủy phiếu và hoàn tồn kho thành công!");
      setViewExport(null);
      await fetchData();
    } catch (err) {
      console.error(err);
      toast.error("Lỗi hủy phiếu: " + err.message);
    } finally {
      setCancellingId(null);
    }
  };

  // 🟢 Tải chi tiết khi mở modal
  const openView = async (ex) => {
    setViewExport(ex);
    setViewItems([]);
    setLoadingItems(true);
    try {
      const { data: lines, error } = await supabase
        .from('hnm_stock_issue_items')
        .select('id, ingredient_id, batch_id, quantity, unit_cost, total_cost')
        .eq('issue_id', ex.id);
      if (error) throw error;

      const ingIds = [...new Set((lines || []).map(x => x.ingredient_id).filter(Boolean))];
      const batchIds = [...new Set((lines || []).map(x => x.batch_id).filter(Boolean))];

      const [resIng, resBatch] = await Promise.all([
        ingIds.length
          ? supabase.from('hnm_ingredients').select('ingredient_id, item_name, unit').in('ingredient_id', ingIds)
          : Promise.resolve({ data: [] }),
        batchIds.length
          ? supabase.from('hnm_inventory_batches').select('id, batch_code, expiry_date').in('id', batchIds)
          : Promise.resolve({ data: [] }),
      ]);

      const ingMap = Object.fromEntries((resIng.data || []).map(i => [i.ingredient_id, i]));
      const batchMap = Object.fromEntries((resBatch.data || []).map(b => [b.id, b]));

      setViewItems((lines || []).map(li => ({
        ...li,
        item_name: ingMap[li.ingredient_id]?.item_name || li.ingredient_id,
        unit: ingMap[li.ingredient_id]?.unit || '',
        batch_code: batchMap[li.batch_id]?.batch_code || '—',
        expiry_date: batchMap[li.batch_id]?.expiry_date || null,
      })));
    } catch (e) {
      toast.error('Lỗi tải chi tiết: ' + e.message);
    } finally { setLoadingItems(false); }
  };

  const filteredExports = useMemo(
    () => exports.filter(e => String(e.export_code || '').toLowerCase().includes(searchTerm.toLowerCase())),
    [exports, searchTerm],
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ArrowRightLeft className="w-7 h-7 text-blue-600" /> Quản lý Xuất Kho</h1>
          <p className="text-slate-500 mt-1 text-sm">Lập phiếu xuất kho theo lô (FEFO)</p>
        </div>
        <button onClick={handleOpenModal} className="min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Tạo Phiếu Xuất</button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Tìm mã phiếu..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 border-b text-slate-600"><tr><th className="px-4 py-3">Mã Phiếu</th><th className="px-4 py-3">Thời Gian Xuất</th><th className="px-4 py-3">Loại Xuất</th><th className="px-4 py-3">Ghi chú</th><th className="px-4 py-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr>
              ) : filteredExports.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500 font-medium">Chưa có phiếu xuất kho nào. Hãy bấm "Tạo Phiếu Xuất" để bắt đầu.</td></tr>
              ) : (
                filteredExports.map(ex => (
                  <tr key={ex.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800">{ex.export_code}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(ex.created_at || ex.export_date)}</td>
                    <td className="px-4 py-3">
                      {ex.export_type === 'CANCELLED' ? (
                        <span className="px-2 py-1 rounded text-xs font-bold bg-slate-200 text-slate-500 line-through">Đã Hủy</span>
                      ) : (
                        <span className={`px-2 py-1 rounded text-xs font-bold ${EXPORT_TYPES[ex.export_type]?.color || 'bg-slate-100 text-slate-700'}`}>
                          {EXPORT_TYPES[ex.export_type]?.label || ex.export_type || '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate" title={ex.notes}>{ex.notes || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openView(ex)} className="max-md:min-h-11 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold">Chi tiết</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU XUẤT */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ArrowRightLeft className="w-5 h-5 text-blue-400"/> Tạo Phiếu Xuất Kho</h3>
              <button disabled={saving} onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border">
                <div><label className="text-xs font-bold text-slate-500 uppercase">Mã phiếu</label><input aria-label="Mã phiếu" type="text" disabled value={form.export_code} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm bg-slate-200 font-bold" /></div>
                <div><label className="text-xs font-bold text-slate-500 uppercase">Ngày xuất</label><input aria-label="Ngày xuất" type="date" value={form.export_date} onChange={e => setForm({...form, export_date: e.target.value})} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm" /></div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Kho xuất (*)</label>
                  <select aria-label="Kho xuất (*)" value={form.warehouse} onChange={e => setForm({...form, warehouse: e.target.value})} className="mt-1 w-full px-3 py-2 border rounded-lg text-sm font-bold text-blue-600">
                    <option value="">-- Chọn kho --</option>
                    {[...new Set(batches.map(b => b.warehouse))].filter(Boolean).sort().map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
              </div>

              {/* 🟢 KHU VỰC QUÉT MÃ ĐÃ TÍCH HỢP CAMERA */}
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Quét mã lô (FEFO)</label>
                <div className="flex gap-2 mt-1">
                  <div className="relative flex-1">
                    <ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                    <input 
                      value={scanCode} 
                      onChange={e => setScanCode(e.target.value)} 
                      onKeyDown={e => { if(e.key === 'Enter') { e.preventDefault(); handleScan(); } }} 
                      placeholder="Nhập hoặc quét mã lô..." 
                      className="w-full pl-10 pr-3 py-2 border rounded-lg text-sm" 
                    />
                  </div>
                  <button type="button" onClick={() => setShowScanner(true)} className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-700">
                    <Camera size={16} /> Quét Camera
                  </button>
                  <button type="button" onClick={() => handleScan()} className="max-md:min-h-11 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-300">
                    Chọn
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {form.items.map((item, idx) => {
                  const selectedIng = ingredients.find(i => i.ingredient_id === item.ingredient_id);
                  return (
                    <div key={idx} className="flex gap-2 items-start bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <div className="flex-1">
                        <select aria-label="Chọn giá trị lọc" className="w-full px-3 py-2 border rounded-lg text-sm" value={item.ingredient_id} onChange={e => handleItemChange(idx, 'ingredient_id', e.target.value)}>
                          <option value="">-- Chọn NVL --</option>
                          {ingredients.map(ing => (
                            <option key={ing.ingredient_id} value={ing.ingredient_id} disabled={getTotalBatchQty(ing.ingredient_id) <= 0}>
                              {ing.item_name} (Tồn: {getTotalBatchQty(ing.ingredient_id)} {ing.unit || ''})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-32"><input type="number" min="0.1" step="0.1" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} placeholder="Số lượng" className="w-full px-3 py-2 border rounded-lg text-sm font-bold text-right" /></div>
                      <div className="w-12 pt-2 text-sm font-bold text-slate-500">{selectedIng?.unit || '...'}</div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="max-md:min-h-11 max-md:min-w-11 p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  );
                })}
                <button onClick={handleAddItem} className="max-md:min-h-11 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-sm font-bold flex items-center gap-1 hover:bg-blue-100"><Plus className="w-4 h-4"/> Thêm dòng</button>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <span className="text-sm font-semibold text-slate-500">Hệ thống tự động trừ lô theo FEFO</span>
              <div className="flex gap-2">
                <button disabled={saving} onClick={() => setShowModal(false)} className="max-md:min-h-11 px-4 py-2 border rounded-lg font-semibold text-slate-600 hover:bg-slate-100">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="max-md:min-h-11 px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận Xuất
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 🟢 MODAL CHI TIẾT PHIẾU XUẤT */}
      {viewExport && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0 rounded-t-2xl">
              <h3 className="font-bold text-lg flex items-center gap-2">Chi Tiết Phiếu Xuất</h3>
              <button onClick={() => setViewExport(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>

            <div className="p-5 overflow-y-auto">
              <div className="mb-4 text-sm text-slate-600 space-y-1">
                <p><strong className="text-slate-800">Mã phiếu:</strong> {viewExport.export_code}</p>
                <p><strong className="text-slate-800">Thời gian tạo:</strong> {formatDateTime(viewExport.created_at || viewExport.export_date)}</p>
                <p><strong className="text-slate-800">Ghi chú:</strong> {viewExport.notes || 'Không có'}</p>
                {viewExport.total_amount != null && (
                  <p><strong className="text-slate-800">Tổng giá vốn:</strong> <span className="text-blue-600 font-bold">{Number(viewExport.total_amount).toLocaleString('vi-VN')} đ</span></p>
                )}
              </div>

              <table className="w-full text-left text-sm border-t">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="py-2 px-2">Nguyên liệu</th>
                    <th className="py-2 px-2">Lô</th>
                    <th className="py-2 px-2 text-right">SL</th>
                    <th className="py-2 px-2 text-right">Giá vốn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingItems ? (
                    <tr><td colSpan="4" className="text-center py-4"><Loader2 className="w-5 h-5 animate-spin mx-auto text-blue-500"/></td></tr>
                  ) : viewItems.length > 0 ? (
                    viewItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 px-2 font-medium text-slate-800">{item.item_name}</td>
                        <td className="py-2 px-2 text-slate-500 text-xs">{item.batch_code}</td>
                        <td className="py-2 px-2 text-right font-bold text-blue-600">{item.quantity} {item.unit || ''}</td>
                        <td className="py-2 px-2 text-right text-slate-700">{Number(item.total_cost || 0).toLocaleString('vi-VN')} đ</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="4" className="text-center py-4 text-slate-500 italic">Không có chi tiết.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0 rounded-b-2xl">
              {viewExport.export_type !== 'CANCELLED' && viewExport.export_type !== 'WASTE' ? (
                <button 
                  onClick={() => handleCancel(viewExport.id)} 
                  disabled={cancellingId === viewExport.id}
                  className="max-md:min-h-11 px-4 py-2 bg-red-50 text-red-600 rounded-lg font-bold hover:bg-red-100 flex items-center gap-2 disabled:opacity-50"
                >
                  {cancellingId === viewExport.id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4"/>} Hủy phiếu
                </button>
              ) : (
                <div>
                  {viewExport.export_type === 'WASTE' && (
                    <span className="text-sm font-bold text-rose-600 italic">* Phiếu xuất hủy (Không thể hoàn kho)</span>
                  )}
                </div>
              )}
              
              <button onClick={() => setViewExport(null)} className="max-md:min-h-11 px-5 py-2 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-700">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* 🟢 MODAL CAMERA QUÉT MÃ VẠCH */}
      {showScanner && (
        <BarcodeScanner 
          onScanSuccess={(text) => {
            setScanCode(text);
            setShowScanner(false);
            toast.success("Đã quét mã: " + text);
            handleScan(text); // Tự động gọi hàm chọn nguyên liệu
          }}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}