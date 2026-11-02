import React, { useState, useEffect, useMemo } from 'react';
import { ArrowRightLeft, Plus, Search, Eye, X, Save, RefreshCw, Trash2, Loader2, AlertCircle, Database } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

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
  notes: '',
  items: [{ ingredient_id: '', quantity: '' }]
};

export default function ExportManager() {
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

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resExports, resIng, resBatches] = await Promise.all([
        supabase.from('stock_exports').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name'),
        supabase.from('inventory_batches').select('*').gt('qty', 0) 
      ]);
      if (resExports.error) throw resExports.error;
      if (resIng.error) throw resIng.error;
      if (resBatches.error) throw resBatches.error;
      setExports(resExports.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches.data || []);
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
      const { data, error } = await supabase.from('inventory_batches').select('*').gt('qty', 0);
      if (error) throw error;
      setBatches(data || []);
      toast.success('Đã cập nhật dữ liệu Lô hàng mới nhất!');
    } catch (err) {
      toast.error('Lỗi làm mới Lô hàng: ' + err.message);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleOpenModal = () => {
    setForm({ ...INITIAL_FORM, export_code: generateExportCode() });
    refreshBatches();
    setShowModal(true);
  };

  const filteredExports = useMemo(() => {
    return exports.filter(e => e.export_code.toLowerCase().includes(searchTerm.toLowerCase()) || e.notes?.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [exports, searchTerm]);

  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_id: '', quantity: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    setForm({ ...form, items: newItems });
  };

  const getIngInfo = (id) => ingredients.find(i => i.ingredient_id === id);
  const getTotalBatchQty = (ingId) => batches.filter(b => b.ingredient_id === ingId).reduce((sum, b) => sum + Number(b.qty || 0), 0);

  const handleSave = async () => {
    if (!form.export_code || form.export_code.trim() === '') return toast.warning('Mã phiếu xuất không được để trống!');
    if (form.items.some(i => !i.ingredient_id || !i.quantity || Number(i.quantity) <= 0)) return toast.warning('Vui lòng chọn nguyên liệu và nhập số lượng hợp lệ!');

    // Kiểm tra tổng tồn kho Lô trước khi xuất (để báo lỗi sớm)
    for (const item of form.items) {
      const ing = getIngInfo(item.ingredient_id);
      const availableQty = getTotalBatchQty(item.ingredient_id);
      if (availableQty < Number(item.quantity)) {
        return toast.error(`Không đủ số lượng Lô để xuất cho "${ing.item_name}"! (Khả dụng: ${availableQty} ${ing.unit})`);
      }
    }

    setSaving(true);
    try {
      // Chuẩn bị dữ liệu mảng JSON để gửi xuống RPC
      const itemsPayload = form.items.map(i => ({
        ingredient_id: i.ingredient_id,
        quantity: Number(i.quantity)
      }));

      // GỌI RPC XỬ LÝ TRỌN GÓI (TẠO PHIẾU + TRỪ LÔ FEFO + TRỪ TỔNG)
      const { data, error } = await supabase.rpc('fn_process_export', {
        p_export_code: form.export_code.trim(),
        p_export_date: form.export_date,
        p_export_type: form.export_type,
        p_notes: form.notes,
        p_items: itemsPayload
      });

      if (error) {
        if (error.code === '23505') throw new Error('Lỗi trùng mã phiếu. Vui lòng thử lại!');
        throw error;
      }

      toast.success('Xuất kho thành công! Đã tự động trừ Lô (FEFO) và Tồn kho tổng.');
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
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
                  <tr key={ex.export_id} className="hover:bg-slate-50 transition">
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
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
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
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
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