import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle, Search, RefreshCw,
  ShieldAlert, CheckCircle, Clock, Trash2, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const getDaysLeft = (expiryDateStr) => {
  if (!expiryDateStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [year, month, day] = expiryDateStr.split('-');
  const expiry = new Date(year, month - 1, day);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};

const getItemValue = (item) => {
  const price = Number(item.unit_cost) || Number(item.hnm_ingredients?.standard_price) || 0;
  const qty = Number(item.qty) || 0;
  return qty * price;
};

export default function ExpiryWarningManager() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [deletingId, setDeletingId] = useState(null);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      // 🟢 Đã đổi sang bảng hnm_inventory_batches và join lấy tên NVL
      const { data, error } = await supabase
        .from('hnm_inventory_batches')
        .select('*, hnm_ingredients(item_name, standard_price)')
        .gt('qty', 0)
        .not('expiry_date', 'is', null)
        .order('expiry_date', { ascending: true });
      
      if (error) throw error;
      setInventory(data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchInventory(); }, []);

  const handleDeleteBatch = async (batch) => {
    const itemName = batch.hnm_ingredients?.item_name || batch.ingredient_id;
    if (!(await confirmAction(`Bạn có chắc chắn muốn xả/hủy lô hàng "${itemName}" (Mã: ${batch.batch_code})?\nThao tác này sẽ xóa vĩnh viễn lô hàng khỏi kho.`))) return;
    
    setDeletingId(batch.id);
    try {
      // 🟢 Xóa trên bảng mới
      const { error } = await supabase
        .from('hnm_inventory_batches')
        .delete()
        .eq('id', batch.id);
        
      if (error) throw error;
      toast.success(`Đã xả hàng lô ${batch.batch_code} thành công!`);
      fetchInventory(); 
    } catch (err) {
      toast.error("Lỗi xả hàng: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const kpis = useMemo(() => {
    let totalDangerValue = 0;
    let totalWarningValue = 0;
    let dangerCount = 0;
    let warningCount = 0;

    inventory.forEach(item => {
      const daysLeft = getDaysLeft(item.expiry_date);
      const val = getItemValue(item);
      
      if (daysLeft <= 3) {
        dangerCount++;
        totalDangerValue += val;
      } else if (daysLeft <= 7) {
        warningCount++;
        totalWarningValue += val;
      }
    });

    return { dangerCount, totalDangerValue, warningCount, totalWarningValue };
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const name = item.hnm_ingredients?.item_name || item.ingredient_id || '';
      const matchSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.batch_code?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const daysLeft = getDaysLeft(item.expiry_date);
      let matchLevel = true;
      
      if (filterLevel === 'DANGER') matchLevel = daysLeft <= 3;
      if (filterLevel === 'WARNING') matchLevel = daysLeft > 3 && daysLeft <= 7;

      return matchSearch && matchLevel;
    });
  }, [inventory, searchTerm, filterLevel]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans animate-fadeIn">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-7 h-7 text-rose-600" /> Cảnh báo Hạn sử dụng
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý hàng cận Date (Nguyên tắc FEFO - Hết hạn trước, xuất trước)</p>
        </div>
        <button onClick={fetchInventory} disabled={loading} className="max-md:min-h-11 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs font-bold text-red-600 uppercase flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" /> Nguy hiểm (≤ 3 ngày)
              </div>
              <div className="text-3xl font-black text-red-700 mt-1">{kpis.dangerCount} <span className="text-sm font-normal">lô hàng</span></div>
            </div>
            <div className="text-right">
              <div className="text-xs text-red-500 font-semibold uppercase">Giá trị rủi ro</div>
              <div className="text-lg font-bold text-red-700">{formatMoney(kpis.totalDangerValue)}</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-red-600 bg-red-100/50 p-2 rounded border border-red-100">
            ⚠️ Cần ưu tiên nấu hoặc xả hàng giảm giá ngay hôm nay!
          </div>
        </div>

        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-xs font-bold text-amber-600 uppercase flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" /> Cảnh báo (4 - 7 ngày)
              </div>
              <div className="text-3xl font-black text-amber-700 mt-1">{kpis.warningCount} <span className="text-sm font-normal">lô hàng</span></div>
            </div>
            <div className="text-right">
              <div className="text-xs text-amber-500 font-semibold uppercase">Giá trị tồn</div>
              <div className="text-lg font-bold text-amber-700">{formatMoney(kpis.totalWarningValue)}</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-amber-600 bg-amber-100/50 p-2 rounded border border-amber-100">
            💡 Lên kế hoạch đưa vào thực đơn tuần này để giải phóng kho.
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setFilterLevel('ALL')} className={`max-md:min-h-11 px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'ALL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Tất cả</button>
          <button onClick={() => setFilterLevel('DANGER')} className={`max-md:min-h-11 px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'DANGER' ? 'bg-white shadow-sm text-red-600' : 'text-slate-500'}`}>Nguy hiểm</button>
          <button onClick={() => setFilterLevel('WARNING')} className={`max-md:min-h-11 px-4 py-1.5 rounded-md text-sm font-bold transition ${filterLevel === 'WARNING' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500'}`}>Cảnh báo</button>
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm tên hàng hoặc Mã lô..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Tên hàng / Mã Lô</th>
                <th className="px-4 py-3 font-semibold">Vị trí</th>
                <th className="px-4 py-3 font-semibold text-right">Số lượng tồn</th>
                <th className="px-4 py-3 font-semibold text-right">Giá trị</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn sử dụng</th>
                <th className="px-4 py-3 font-semibold text-center">Còn lại</th>
                <th className="px-4 py-3 font-semibold text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr>
              ) : filteredInventory.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Không có mặt hàng nào sắp hết hạn.</td></tr>
              ) : filteredInventory.map(item => {
                const daysLeft = getDaysLeft(item.expiry_date);
                const itemValue = getItemValue(item); 
                const itemName = item.hnm_ingredients?.item_name || item.ingredient_id;
                const unit = item.hnm_ingredients?.unit || '';
                
                let colorCls = 'bg-emerald-100 text-emerald-700';
                let icon = <CheckCircle className="w-3.5 h-3.5" />;
                if (daysLeft <= 3) {
                  colorCls = 'bg-red-100 text-red-700 font-black';
                  icon = <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />;
                } else if (daysLeft <= 7) {
                  colorCls = 'bg-amber-100 text-amber-700';
                  icon = <Clock className="w-3.5 h-3.5" />;
                }

                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{itemName}</div>
                      <div className="text-xs text-slate-500 font-mono">{item.batch_code}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded border border-slate-200 text-xs font-bold">
                        {item.warehouse}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-800">
                      {item.qty} <span className="text-xs font-normal text-slate-500">{unit}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatMoney(itemValue)}</td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700">
                      {formatDate(item.expiry_date)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs ${colorCls}`}>
                        {icon} {daysLeft < 0 ? 'Đã hỏng' : `${daysLeft} ngày`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button 
                        onClick={() => handleDeleteBatch(item)}
                        disabled={deletingId === item.id}
                        className="max-md:min-h-11 px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg text-xs font-bold transition flex items-center gap-1 ml-auto border border-rose-200 disabled:opacity-50"
                      >
                        {deletingId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Trash2 className="w-3.5 h-3.5"/>} 
                        {deletingId === item.id ? 'Đang xóa...' : 'Xả hàng / Hủy'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}