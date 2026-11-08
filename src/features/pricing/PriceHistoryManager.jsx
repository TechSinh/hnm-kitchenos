import React, { useState, useEffect, useMemo } from 'react';
import {
  Tag, Plus, LineChart as LineChartIcon, RefreshCw, X, Save
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/erpContextValue';
import { assertSupplierPriceWriteAvailable, supplierPriceWriteBlockedMessage } from './supplierPriceGuard.mjs';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

export default function PriceHistoryManager() {
  const { ingredientPrices } = useERP();
  const [suppliers, setSuppliers] = useState([]);
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);

  // State cho Form
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ supplier_id: '', ingredient_key: '', price: '', effective_date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);

  // State cho Biểu đồ
  const [selectedIngredient, setSelectedIngredient] = useState('thit_nac');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resSup, resPrice] = await Promise.all([
        supabase.from('suppliers').select('*'),
        supabase.from('supplier_prices').select('*').order('effective_date', { ascending: true })
      ]);
      if (resSup.error) throw resSup.error;
      if (resPrice.error) throw resPrice.error;
      setSuppliers(resSup.data || []);
      setPrices(resPrice.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Xử lý dữ liệu cho Biểu đồ
  const chartData = useMemo(() => {
    const filtered = prices.filter(p => p.ingredient_key === selectedIngredient);
    const groupedByDate = {};
    
    filtered.forEach(p => {
      if (!groupedByDate[p.effective_date]) groupedByDate[p.effective_date] = { date: p.effective_date };
      const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
      if (sup) {
        groupedByDate[p.effective_date][sup.supplier_name] = p.price;
      }
    });

    return Object.values(groupedByDate).map(item => ({
      ...item,
      date: formatDate(item.date)
    }));
  }, [prices, selectedIngredient, suppliers]);

  const uniqueSuppliers = useMemo(() => {
    const supplierNames = new Set();
    prices.filter(p => p.ingredient_key === selectedIngredient).forEach(p => {
      const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
      if (sup) supplierNames.add(sup.supplier_name);
    });
    return Array.from(supplierNames);
  }, [prices, selectedIngredient, suppliers]);

  const handleSave = async () => {
    try { await assertSupplierPriceWriteAvailable(supabase); } catch (error) { alert(error.message); return; }
    if (!form.supplier_id || !form.ingredient_key || !form.price) {
      return alert('Vui lòng nhập đầy đủ thông tin!');
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('supplier_prices').insert([{
        supplier_id: form.supplier_id,
        ingredient_key: form.ingredient_key,
        price: Number(form.price),
        effective_date: form.effective_date
      }]);
      if (error) throw error;
      alert('Thêm báo giá thành công!');
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Tag className="w-7 h-7 text-blue-600" /> Bảng Báo giá & Biến động
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Theo dõi lịch sử giá mua của từng Nhà cung cấp</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={async () => { try { await assertSupplierPriceWriteAvailable(supabase); setShowModal(true); } catch (error) { alert(error.message); } }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Báo giá
          </button>
        </div>
      </div>

      <p role="status" className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{supplierPriceWriteBlockedMessage}</p>

      {/* BIỂU ĐỒ BIẾN ĐỘNG GIÁ */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <LineChartIcon className="w-5 h-5 text-blue-600" /> Biểu đồ biến động giá
          </h3>
          <select 
            className="mt-2 md:mt-0 px-4 py-2 border border-slate-300 rounded-lg text-sm font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedIngredient}
            onChange={e => setSelectedIngredient(e.target.value)}
          >
            {Object.entries(ingredientPrices).map(([key, ing]) => (
              <option key={key} value={key}>{ing.name}</option>
            ))}
          </select>
        </div>
        
        <div className="h-80 w-full">
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-full text-slate-400 italic">Chưa có dữ liệu báo giá cho mặt hàng này.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(val) => val / 1000 + 'k'} />
                <Tooltip formatter={(value) => formatMoney(value)} />
                <Legend />
                {uniqueSuppliers.map((supName, idx) => (
                  <Line 
                    key={supName} 
                    type="monotone" 
                    dataKey={supName} 
                    stroke={COLORS[idx % COLORS.length]} 
                    strokeWidth={3}
                    dot={{ r: 4 }} 
                    activeDot={{ r: 8 }} 
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* MODAL THÊM BÁO GIÁ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Tag className="w-5 h-5 text-blue-400"/> Ghi nhận Báo giá</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                  <option value="">-- Chọn NCC --</option>
                  {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nguyên liệu</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.ingredient_key} onChange={e => setForm({...form, ingredient_key: e.target.value})}>
                  <option value="">-- Chọn mặt hàng --</option>
                  {Object.entries(ingredientPrices).map(([key, ing]) => (
                    <option key={key} value={key}>{ing.name} ({ing.unit})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Đơn giá (VNĐ)</label>
                  <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày áp dụng</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.effective_date} onChange={e => setForm({...form, effective_date: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}