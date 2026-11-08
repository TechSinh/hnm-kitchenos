import React, { useState, useEffect, useMemo } from 'react';
import { Box, Search, Plus, Scale, Loader2, ArrowRight, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('INVENTORY');
  const [loading, setLoading] = useState(true);
  
  const [pos, setPos] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [batches, setBatches] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showInspectModal, setShowInspectModal] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Lấy đơn mua hàng (PO) và Danh mục nguyên liệu thật
      const [resPos, resIng, resBatches] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name'),
        loadCompletePages((from, to) => supabase.from('inventory_batches')
          .select('id,name,batch_code,warehouse,qty,unit,expiry_date', { count: 'exact' })
          .gt('qty', 0).order('id').range(from, to), batch => batch.id)
      ]);
      
      if (resPos.error) throw resPos.error;
      if (resIng.error) throw resIng.error;
      
      setPos(resPos.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Cập nhật trạng thái PO (Kiểm định xong -> COMPLETED)
  const handleInspect = async () => {
    try {
      const { data, error } = await supabase.from('purchase_orders')
        .update({ status: 'COMPLETED' })
        .eq('po_id', showInspectModal.po_id)
        .select('po_id')
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Không tìm thấy hoặc không có quyền cập nhật đơn mua hàng.');
      toast.success('Đã hoàn tất kiểm định đơn hàng!');
      setShowInspectModal(null);
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    }
  };

  // Tính toán KPIs thật
  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length; 
    const totalInvValue = ingredients.reduce((sum, item) => sum + ((item.stock_quantity || 0) * item.standard_price), 0);
    const danger = ingredients.filter(i => (i.stock_quantity || 0) < 10).length; // Giả định dưới 10 là cảnh báo
    return { pendingValue, totalInvValue, danger };
  }, [pos, ingredients]);

  // Lọc nguyên liệu tìm kiếm
  const filteredIngredients = ingredients.filter(i => 
    String(i.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(i.ingredient_code || i.ingredient_id || '').toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handlePrintBatch = batch => {
    try {
      printThermalLabel('TEM LÔ NGUYÊN LIỆU', [
        ['Nguyên liệu', batch.name], ['Mã lô', batch.batch_code], ['UUID lô', batch.id],
        ['Kho', batch.warehouse], ['Hạn sử dụng', batch.expiry_date], ['Đơn vị', batch.unit],
      ], batch.id);
    } catch (error) {
      toast.error(`Không mở được cửa sổ in: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Box className="w-7 h-7 text-blue-600" /> Tổng quan Tồn kho
        </h1>
        <p className="text-slate-500 mt-1 text-sm">Giám sát giá trị kho, đơn mua hàng và số lượng tồn thực tế</p>
      </div>

      {/* KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">PO chờ kiểm định</span>
           <div className="text-2xl font-bold text-amber-600 mt-1">{kpis.pendingValue} <span className="text-sm font-normal text-slate-500">đơn</span></div>
        </div>
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">Tổng giá trị tồn kho</span>
           <div className="text-2xl font-bold text-blue-600 mt-1">{formatMoney(kpis.totalInvValue)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
           <span className="text-xs font-bold text-red-600 uppercase">Mặt hàng sắp hết (Tồn &lt; 10)</span>
           <div className="text-2xl font-bold text-red-700 mt-1">{kpis.danger} <span className="text-sm font-normal text-red-500">mặt hàng</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-300 mb-6 space-x-1">
        {['INVENTORY', 'PROCUREMENT'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-3 text-sm font-bold border-b-2 transition ${activeTab === t ? 'border-blue-600 text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-100'}`}>
            {t === 'INVENTORY' ? 'Tồn kho Thực tế' : 'Đơn mua hàng (PO)'}
          </button>
        ))}
      </div>

      {/* TAB 1: TỒN KHO THỰC TẾ */}
      {activeTab === 'INVENTORY' && (
        <div className="space-y-4">
          <div className="rounded-xl border bg-white p-4">
            <h2 className="mb-2 font-bold text-slate-800">Tem lô nguyên liệu còn tồn</h2>
            {batches.length === 0 && !loading && <p className="text-sm text-slate-500">Không có lô còn tồn.</p>}
            <div className="max-h-64 overflow-auto">
              {batches.map(batch => <div key={batch.id} className="flex items-center justify-between gap-3 border-t py-2 text-sm">
                <span>{batch.name} — {batch.batch_code || batch.id} — {batch.warehouse} — HSD {batch.expiry_date || 'chưa có'}</span>
                <button type="button" onClick={() => handlePrintBatch(batch)} className="flex shrink-0 items-center gap-1 rounded border px-3 py-1"><Printer size={15} /> In tem</button>
              </div>)}
            </div>
          </div>
          <div className="bg-white rounded-xl border shadow-sm p-4 flex justify-between items-center">
             <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Tìm mã hoặc tên nguyên liệu..." 
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Link to="/import" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-emerald-700">
                  <Plus size={16}/> Nhập Kho
                </Link>
                <Link to="/export" className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-900">
                  <ArrowRight size={16}/> Xuất Kho
                </Link>
              </div>
          </div>

          <div className="bg-white rounded-xl border shadow-sm overflow-x-auto">
             <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 border-b text-slate-600">
                <tr>
                  <th className="p-4">Mã NVL</th>
                  <th className="p-4">Tên nguyên liệu</th>
                  <th className="p-4 text-right">Giá nhập gần nhất</th>
                  <th className="p-4 text-right">Giá trị tồn</th>
                  <th className="p-4 text-center">Đơn vị</th>
                  <th className="p-4 text-right text-blue-700">Tồn kho</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr><td colSpan="6" className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr>
                ) : filteredIngredients.map(i => (
                  <tr key={i.ingredient_id} className="hover:bg-slate-50">
                    <td className="p-4 text-xs font-mono text-slate-500">{i.ingredient_code || i.ingredient_id}</td>
                    <td className="p-4 font-bold text-slate-800">{i.item_name}</td>
                    <td className="p-4 text-right text-slate-600">{formatMoney(i.standard_price)}</td>
                    <td className="p-4 text-right font-semibold text-emerald-600">{formatMoney((i.stock_quantity || 0) * i.standard_price)}</td>
                    <td className="p-4 text-center text-slate-500">{i.unit}</td>
                    <td className="p-4 text-right">
                       <span className={`px-3 py-1 rounded-md font-black ${(i.stock_quantity || 0) < 10 ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                          {i.stock_quantity || 0}
                       </span>
                    </td>
                  </tr>
                ))}
              </tbody>
             </table>
          </div>
        </div>
      )}

      {/* TAB 2: ĐƠN MUA HÀNG */}
      {activeTab === 'PROCUREMENT' && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="p-3">Mã PO</th>
                <th className="p-3">Ngày tạo</th>
                <th className="p-3 text-center">Trạng thái</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="4" className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr>
              ) : pos.length === 0 ? (
                <tr><td colSpan="4" className="p-8 text-center text-slate-500 italic">Chưa có đơn mua hàng nào.</td></tr>
              ) : pos.map(p => (
                  <tr key={p.po_id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{p.po_id}</td>
                    <td className="p-3 text-slate-500">{p.order_date ? formatDate(p.order_date) : '-'}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {p.status === 'PENDING_RECEIPT' ? 'Chờ nhận hàng' : 'Đã hoàn tất'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      {p.status === 'PENDING_RECEIPT' && (
                        <button onClick={() => setShowInspectModal(p)} className="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded text-xs flex gap-1 ml-auto hover:bg-emerald-200"><Scale className="w-3 h-3"/> Duyệt nhận</button>
                      )}
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODALS */}
      {showInspectModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="font-bold mb-2 text-xl text-slate-800">Duyệt nhận hàng</h3>
            <p className="text-sm text-slate-500 mb-4">Xác nhận đơn hàng <strong>{showInspectModal.po_id}</strong> đã được giao đến và kiểm định đạt chuẩn.</p>
            <div className="flex justify-end gap-2 mt-6">
              <button onClick={() => setShowInspectModal(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-bold text-slate-600 hover:bg-slate-50">Hủy</button>
              <button onClick={handleInspect} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700">Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}