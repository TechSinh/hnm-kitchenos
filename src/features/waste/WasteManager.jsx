import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity, Plus, Search, Trash2, X, Save,
  RefreshCw, AlertTriangle, Calculator, TrendingDown, FileText, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const REASONS = {
  ROTTEN: { label: 'Hỏng / Úa', color: 'bg-red-100 text-red-700' },
  LEFTOVER: { label: 'Thừa / Bỏ mứa', color: 'bg-amber-100 text-amber-700' },
  SPILLED: { label: 'Rơi vãi / Mất', color: 'bg-orange-100 text-orange-700' },
  OTHER: { label: 'Khác', color: 'bg-slate-100 text-slate-700' },
};

export default function WasteManager() {
  const [records, setRecords] = useState([]);
  const [ingredients, setIngredients] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    waste_date: new Date().toISOString().split('T')[0],
    ingredient_id: '',
    quantity: '',
    reason: 'ROTTEN',
    notes: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resRecords, resIngredients] = await Promise.all([
        supabase.from('waste_records').select('*').order('waste_date', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name')
      ]);
      
      if (resRecords.error) throw resRecords.error;
      if (resIngredients.error) throw resIngredients.error;

      setRecords(resRecords.data || []);
      setIngredients(resIngredients.data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const kpis = useMemo(() => {
    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    
    const monthlyRecords = records.filter(r => {
      const d = new Date(r.waste_date);
      return d.getMonth() === thisMonth && d.getFullYear() === thisYear;
    });

    const totalCost = monthlyRecords.reduce((sum, r) => sum + Number(r.estimated_cost || 0), 0);
    const totalItems = monthlyRecords.length;
    
    const counts = {};
    monthlyRecords.forEach(r => {
      counts[r.ingredient_id] = (counts[r.ingredient_id] || 0) + Number(r.estimated_cost || 0);
    });
    let topItem = '-';
    let maxCost = 0;
    Object.entries(counts).forEach(([id, cost]) => {
      if (cost > maxCost) { 
        maxCost = cost; 
        topItem = ingredients.find(i => i.ingredient_id === id)?.item_name || 'Không xác định'; 
      }
    });

    return { totalCost, totalItems, topItem };
  }, [records, ingredients]);

  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const ingName = ingredients.find(i => i.ingredient_id === r.ingredient_id)?.item_name || '';
      return ingName.toLowerCase().includes(searchTerm.toLowerCase()) || 
             r.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [records, searchTerm, ingredients]);

  const currentIngData = ingredients.find(i => i.ingredient_id === form.ingredient_id);
  
  const currentFormCost = useMemo(() => {
    if (!currentIngData || !form.quantity) return 0;
    return Number(form.quantity) * Number(currentIngData.standard_price || 0);
  }, [form.ingredient_id, form.quantity, currentIngData]);

  const handleSave = async () => {
    if (!form.ingredient_id || !form.quantity || Number(form.quantity) <= 0) {
      return toast.warning('Vui lòng chọn nguyên liệu và nhập số lượng hợp lệ!');
    }
    if (Number(form.quantity) > (currentIngData?.stock_quantity || 0)) {
      return toast.error(`Số lượng hủy vượt quá tồn kho hiện tại (${currentIngData?.stock_quantity || 0})!`);
    }

    setSaving(true);
    try {
      // Gọi RPC Function thay vì insert trực tiếp để tránh lỗi schema cache
      const { data, error } = await supabase.rpc('fn_create_waste_record', {
        p_ingredient_id: form.ingredient_id,
        p_quantity: Number(form.quantity),
        p_unit: currentIngData?.unit || '',
        p_reason: form.reason,
        p_estimated_cost: currentFormCost,
        p_notes: form.notes,
        p_waste_date: form.waste_date
      });

      if (error) throw error;
      
      // Kiểm tra kết quả trả về từ hàm RPC (nếu cần)
      if (data && data.status === 'error') {
        throw new Error(data.message);
      }

      toast.success('Đã ghi nhận hao hụt và tự động trừ kho!');
      setShowModal(false);
      setForm({ waste_date: new Date().toISOString().split('T')[0], ingredient_id: '', quantity: '', reason: 'ROTTEN', notes: '' });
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
            <Activity className="w-7 h-7 text-rose-600" /> Giám sát Hao hụt
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Ghi nhận nguyên liệu bỏ đi, tự động trừ tồn kho & Lô</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-semibold hover:bg-rose-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Ghi nhận Hao hụt
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-rose-600 uppercase flex justify-between">Tổng thiệt hại tháng này <TrendingDown className="w-4 h-4 text-rose-500"/></div>
          <div className="text-2xl font-black text-rose-700 mt-1">{formatMoney(kpis.totalCost)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Số lượt ghi nhận <FileText className="w-4 h-4 text-slate-400"/></div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{kpis.totalItems} <span className="text-sm font-normal">lượt</span></div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase flex justify-between">Hao hụt nặng nhất <AlertTriangle className="w-4 h-4 text-amber-500"/></div>
          <div className="text-lg font-bold text-amber-700 mt-1 truncate">{kpis.topItem}</div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm nguyên liệu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Ngày</th>
                <th className="px-4 py-3 font-semibold">Nguyên liệu</th>
                <th className="px-4 py-3 font-semibold text-right">Số lượng</th>
                <th className="px-4 py-3 font-semibold text-center">Lý do</th>
                <th className="px-4 py-3 font-semibold text-right">Thiệt hại (VNĐ)</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto"/></td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Chưa có dữ liệu hao hụt.</td></tr>
              ) : filteredRecords.map(r => {
                const ing = ingredients.find(i => i.ingredient_id === r.ingredient_id) || { item_name: 'Không xác định' };
                const reason = REASONS[r.reason] || REASONS.OTHER;
                return (
                  <tr key={r.waste_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 text-slate-600">{formatDate(r.waste_date)}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{ing.item_name}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-700">{r.quantity} {r.unit}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${reason.color}`}>{reason.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600">{formatMoney(r.estimated_cost)}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{r.notes || '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Activity className="w-5 h-5 text-rose-400"/> Ghi nhận Hao hụt</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.waste_date} onChange={e => setForm({...form, waste_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Lý do</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})}>
                    {Object.entries(REASONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nguyên liệu</label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.ingredient_id} onChange={e => setForm({...form, ingredient_id: e.target.value})}>
                    <option value="">-- Chọn nguyên liệu --</option>
                    {ingredients.map(ing => (
                      <option key={ing.ingredient_id} value={ing.ingredient_id}>
                        {ing.item_name} (Tồn: {ing.stock_quantity || 0} {ing.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số lượng</label>
                  <input type="number" step="0.1" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: 500" value={form.quantity} onChange={e => setForm({...form, quantity: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <textarea rows="2" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Rau bị úa do để quá lâu..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}></textarea>
              </div>

              <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg flex items-center justify-between animate-fadeIn">
                <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
                  <Calculator className="w-4 h-4" /> Chi phí thiệt hại ước tính:
                </div>
                <div className="text-xl font-black text-rose-600">- {formatMoney(currentFormCost)}</div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu phiếu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}