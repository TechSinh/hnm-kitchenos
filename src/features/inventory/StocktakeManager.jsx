import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck, Plus, Search, Eye, X, Save,
  RefreshCw, CheckCircle, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const generateStocktakeCode = () => {
  const now = new Date();
  const dateStr = `${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`;
  const randomStr = crypto.randomUUID().replace(/-/g, '').substring(0, 6);
  return `KK-${dateStr}-${randomStr}`;
};

export default function StocktakeManager() {
  const [stocktakes, setStocktakes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewStocktake, setViewStocktake] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    stocktake_code: '',
    stocktake_date: new Date().toISOString().split('T')[0],
    notes: '',
    items: [] 
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resStocktakes, resIngredients] = await Promise.all([
        supabase.from('stocktakes').select('*').order('stocktake_date', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name')
      ]);

      if (resStocktakes.error) throw resStocktakes.error;
      if (resIngredients.error) throw resIngredients.error;

      setStocktakes(resStocktakes.data || []);
      setIngredients(resIngredients.data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredStocktakes = useMemo(() => {
    return stocktakes.filter(s => 
      s.stocktake_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [stocktakes, searchTerm]);

  const openNewStocktake = () => {
    const initialItems = ingredients.map(ing => ({
      ingredient_id: ing.ingredient_id,
      name: ing.item_name,
      system_qty: ing.stock_quantity || 0,
      actual_qty: ing.stock_quantity || 0,
      unit: ing.unit,
      price: ing.standard_price || 0
    }));

    setForm({
      stocktake_code: generateStocktakeCode(),
      stocktake_date: new Date().toISOString().split('T')[0],
      notes: '',
      items: initialItems
    });
    setShowModal(true);
  };

  const handleActualQtyChange = (index, val) => {
    const newItems = [...form.items];
    newItems[index].actual_qty = val;
    setForm({ ...form, items: newItems });
  };

  // Tính toán chênh lệch & Thiệt hại real-time
  const calculatedResult = useMemo(() => {
    let totalLossValue = 0;
    let missingCount = 0;
    let excessCount = 0;

    const processedItems = form.items.map(item => {
      const actual = item.actual_qty === '' ? item.system_qty : Number(item.actual_qty);
      const variance = actual - item.system_qty;
      
      if (variance < 0) {
        missingCount++;
        totalLossValue += Math.abs(variance) * item.price;
      } else if (variance > 0) {
        excessCount++;
      }

      return { ...item, actual_qty: actual, variance };
    });

    return { processedItems, totalLossValue, missingCount, excessCount };
  }, [form.items]);

  const handleSave = async () => {
    if (!form.stocktake_code) return toast.warning('Vui lòng nhập Mã phiếu!');
    if (form.items.some(i => i.actual_qty === '')) {
      return toast.warning('Vui lòng nhập số lượng thực tế cho tất cả các mặt hàng!');
    }

    setSaving(true);
    try {
      let finalCode = form.stocktake_code;
      let headerData = null;
      let success = false;

      // Vòng lặp thử lại tối đa 3 lần nếu mã phiếu bị trùng
      for (let attempt = 1; attempt <= 3; attempt++) {
        const { data, error } = await supabase
          .from('stocktakes')
          .upsert({
            stocktake_code: finalCode,
            stocktake_date: form.stocktake_date,
            notes: form.notes,
            status: 'COMPLETED'
          }, { onConflict: 'stocktake_code' })
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            finalCode = generateStocktakeCode();
            continue;
          }
          throw error;
        }

        headerData = data;
        success = true;
        break;
      }

      if (!success) throw new Error('Không thể tạo mã phiếu duy nhất sau nhiều lần thử. Vui lòng thử lại.');

      // 2. Lưu Details (Chi tiết kiểm kê)
      const detailsPayload = calculatedResult.processedItems.map(item => ({
        stocktake_id: headerData.stocktake_id,
        ingredient_id: item.ingredient_id,
        system_qty: item.system_qty,
        actual_qty: Number(item.actual_qty),
        variance: item.variance,
        unit: item.unit
      }));

      await supabase.from('stocktake_details').delete().eq('stocktake_id', headerData.stocktake_id);
      const { error: detailError } = await supabase.from('stocktake_details').insert(detailsPayload);
      if (detailError) throw detailError;

      // 3. CẬP NHẬT TỒN KHO THỰC TẾ VÀO BẢNG NGUYÊN LIỆU VÀ ĐỒNG BỘ LÔ
      const itemsToUpdate = calculatedResult.processedItems.filter(item => item.variance !== 0);
      
      for (const item of itemsToUpdate) {
        // 3.1 Cập nhật Tồn Kho Tổng
        const { error: updateError } = await supabase
          .from('ingredients')
          .update({ stock_quantity: Number(item.actual_qty) })
          .eq('ingredient_id', item.ingredient_id);
          
        if (updateError) throw updateError;

        // 3.2 Đồng bộ dữ liệu Lô (Batch)
        if (item.variance < 0) {
          // Thiếu hụt -> Trừ lùi vào các lô (FEFO)
          const { error: rpcError } = await supabase.rpc('fn_deduct_batches_fefo', {
            p_ingredient_id: item.ingredient_id,
            p_qty_to_deduct: Math.abs(item.variance)
          });
          if (rpcError) throw rpcError;
        } else if (item.variance > 0) {
          // Thừa -> Tạo một Lô Điều chỉnh mới (Hạn 30 ngày kể từ hôm nay)
          const defaultExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          
          const { error: rpcError } = await supabase.rpc('fn_insert_inventory_batch', {
            p_ingredient_id: item.ingredient_id,
            p_name: item.name,
            p_batch_code: `ADJ-${Date.now().toString().slice(-6)}`,
            p_qty: item.variance,
            p_unit: item.unit,
            p_cost: item.price,
            p_expiry_date: defaultExpiry,
            p_warehouse: 'Hầm B1'
          });
          if (rpcError) throw rpcError;
        }
      }

      toast.success(`Đã chốt kiểm kê và đồng bộ tồn kho Lô thành công!`);
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardCheck className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Đối soát số lượng thực tế và xác định thất thoát</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={openNewStocktake} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Phiếu Kiểm Kê
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã phiếu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE DANH SÁCH PHIẾU */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Kiểm Kê</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto"/></td></tr>
              ) : filteredStocktakes.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Chưa có phiếu kiểm kê nào.</td></tr>
              ) : filteredStocktakes.map(st => (
                <tr key={st.stocktake_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-bold text-slate-800">{st.stocktake_code}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(st.stocktake_date)}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{st.notes || '-'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                      <CheckCircle className="w-3.5 h-3.5"/> Đã chốt
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setViewStocktake(st)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                      <Eye className="w-3.5 h-3.5"/> Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU KIỂM KÊ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-blue-400"/> Lập Biên Bản Kiểm Kê</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu</label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-600" value={form.stocktake_code} onChange={e => setForm({...form, stocktake_code: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày kiểm kê</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.stocktake_date} onChange={e => setForm({...form, stocktake_date: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Kiểm kê định kỳ cuối tháng..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden mt-4">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                      <th className="px-3 py-2 text-right font-semibold">Tồn Hệ Thống</th>
                      <th className="px-3 py-2 text-center font-semibold bg-blue-50 text-blue-700">Thực Tế (Nhập)</th>
                      <th className="px-3 py-2 text-center font-semibold">Chênh Lệch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calculatedResult.processedItems.map((item, idx) => (
                      <tr key={item.ingredient_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                        <td className="px-3 py-2 text-right text-slate-500">{formatNum(item.system_qty)} {item.unit}</td>
                        <td className="px-3 py-2 text-center bg-blue-50/30">
                          <input 
                            type="number" 
                            step="0.1"
                            className="w-24 px-2 py-1 border border-slate-300 rounded text-center font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                            value={item.actual_qty}
                            onChange={e => handleActualQtyChange(idx, e.target.value)}
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          {item.variance !== 0 && (
                            <span className={`font-bold ${item.variance < 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                              {item.variance > 0 ? '+' : ''}{formatNum(item.variance)} {item.unit}
                            </span>
                          )}
                          {item.variance === 0 && <span className="text-emerald-500 font-bold">Khớp</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="flex gap-4">
                <div className="text-sm">
                  <span className="text-slate-500">Thiếu hụt: </span>
                  <span className="font-bold text-rose-600">{calculatedResult.missingCount} mặt hàng</span>
                </div>
                <div className="text-sm">
                  <span className="text-slate-500">Thừa: </span>
                  <span className="font-bold text-amber-600">{calculatedResult.excessCount} mặt hàng</span>
                </div>
                <div className="text-sm border-l pl-4 border-slate-300">
                  <span className="text-slate-500">Tổng thiệt hại: </span>
                  <span className="font-black text-rose-600 text-lg">{formatMoney(calculatedResult.totalLossValue)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Chốt Kiểm Kê
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT (Rút gọn) */}
      {viewStocktake && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[80vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewStocktake.stocktake_code}</h3>
              <button onClick={() => setViewStocktake(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày kiểm kê:</span> <span className="font-bold">{formatDate(viewStocktake.stocktake_date)}</span></div>
                <div><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewStocktake.notes || '-'}</span></div>
              </div>
              
              <p className="text-center text-slate-500 italic text-sm mt-4">(Chi tiết các mặt hàng được lưu trong Database)</p>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setViewStocktake(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}