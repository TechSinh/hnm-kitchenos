import React, { useState, useEffect, useMemo } from 'react';
import { Box, Search, Plus, Scale, Loader2, ArrowRight, Printer, Tag, AlertTriangle, Layers } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('INVENTORY'); // INVENTORY | PROCUREMENT
  const [loading, setLoading] = useState(true);
  
  const [pos, setPos] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [batches, setBatches] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resPos, resIng, resBatches] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name'),
        loadCompletePages((from, to) => supabase.from('inventory_batches').select('id,name,batch_code,warehouse,qty,unit,expiry_date', { count: 'exact' }).gt('qty', 0).order('id').range(from, to), batch => batch.id)
      ]);
      if (resPos.error) throw resPos.error;
      if (resIng.error) throw resIng.error;
      setPos(resPos.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length; 
    const totalInvValue = ingredients.reduce((sum, item) => sum + ((item.stock_quantity || 0) * item.standard_price), 0);
    const danger = ingredients.filter(i => (i.stock_quantity || 0) < 10).length;
    return { pendingValue, totalInvValue, danger };
  }, [pos, ingredients]);

  const filteredIngredients = useMemo(() => ingredients.filter(i => String(i.item_name || '').toLowerCase().includes(searchTerm.toLowerCase())), [ingredients, searchTerm]);

  const handlePrintBatch = batch => {
    try {
      printThermalLabel('TEM LÔ NGUYÊN LIỆU', [['Nguyên liệu', batch.name], ['Mã lô', batch.batch_code], ['Kho', batch.warehouse], ['HSD', batch.expiry_date]], batch.id);
    } catch (error) { toast.error(`Không mở được cửa sổ in: ${error.message}`); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Box className="w-7 h-7 text-blue-600" /> Quản trị Kho</h1>
          <p className="text-slate-500 mt-1 text-sm">Giám sát giá trị kho, đơn mua hàng và số lượng tồn thực tế</p>
        </div>
        <div className="flex gap-2">
          <Link to="/import" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 shadow-sm"><Plus size={16}/> Nhập Kho</Link>
          <Link to="/export" className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-900 shadow-sm"><ArrowRight size={16}/> Xuất Kho</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><Scale size={14}/> Tổng giá trị tồn kho</span>
           <div className="text-2xl font-bold text-blue-600 mt-2">{formatMoney(kpis.totalInvValue)}</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-5 shadow-sm">
           <span className="text-xs font-bold text-amber-700 uppercase flex items-center gap-1"><Box size={14}/> PO chờ kiểm định</span>
           <div className="text-2xl font-bold text-amber-700 mt-2">{kpis.pendingValue} <span className="text-sm font-normal">đơn</span></div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-5 shadow-sm">
           <span className="text-xs font-bold text-red-700 uppercase flex items-center gap-1"><AlertTriangle size={14}/> NVL sắp hết (Tồn &lt; 10)</span>
           <div className="text-2xl font-bold text-red-700 mt-2">{kpis.danger} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('INVENTORY')} className={`px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'INVENTORY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Tồn kho Thực tế</button>
        <button onClick={() => setActiveTab('PROCUREMENT')} className={`px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'PROCUREMENT' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Đơn mua hàng (PO)</button>
      </div>

      {activeTab === 'INVENTORY' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fadeIn">
          <div className="xl:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
                <h2 className="font-bold text-slate-800">Danh mục Nguyên vật liệu</h2>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" placeholder="Tìm NVL..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div className="overflow-x-auto max-h-[600px]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0"><tr><th className="p-3">Tên NVL</th><th className="p-3 text-right">Giá nhập</th><th className="p-3 text-right">Giá trị tồn</th><th className="p-3 text-right">Tồn kho</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? <tr><td colSpan="4" className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr> : filteredIngredients.map(i => (
                      <tr key={i.ingredient_id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-800">{i.item_name}</td>
                        <td className="p-3 text-right text-slate-600">{formatMoney(i.standard_price)}</td>
                        <td className="p-3 text-right font-semibold text-emerald-600">{formatMoney((i.stock_quantity || 0) * i.standard_price)}</td>
                        <td className="p-3 text-right"><span className={`px-2 py-1 rounded font-bold ${(i.stock_quantity || 0) < 10 ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>{formatNum(i.stock_quantity)} {i.unit}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="xl:col-span-1">
             <div className="bg-white rounded-xl border shadow-sm p-4">
               <h2 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Tag size={18} className="text-blue-600"/> In tem Lô đang tồn</h2>
               <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                 {batches.length === 0 && <p className="text-sm text-slate-500">Không có lô còn tồn.</p>}
                 {batches.map(batch => (
                   <div key={batch.id} className="flex justify-between items-center p-2 rounded border border-slate-100 bg-slate-50 text-sm">
                     <div className="min-w-0 pr-2">
                       <p className="font-bold text-slate-800 truncate">{batch.name}</p>
                       <p className="text-xs text-slate-500 font-mono">{batch.batch_code} · {batch.warehouse}</p>
                     </div>
                     <button onClick={() => handlePrintBatch(batch)} className="p-1.5 bg-white border rounded text-slate-600 hover:text-blue-600 shadow-sm"><Printer size={16} /></button>
                   </div>
                 ))}
               </div>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'PROCUREMENT' && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden animate-fadeIn">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 border-b text-slate-600"><tr><th className="p-3">Mã PO</th><th className="p-3">Ngày tạo</th><th className="p-3 text-center">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan="4" className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr> : pos.map(p => (
                  <tr key={p.po_id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{p.po_id}</td>
                    <td className="p-3 text-slate-500">{p.order_date ? new Date(p.order_date).toLocaleDateString('vi-VN') : '-'}</td>
                    <td className="p-3 text-center"><span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.status === 'PENDING_RECEIPT' ? 'Chờ nhận' : 'Đã nhận'}</span></td>
                    <td className="p-3 text-right">
                      <Link to="/po" className="px-3 py-1 bg-slate-100 rounded text-xs font-bold hover:bg-slate-200">Xem chi tiết</Link>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}