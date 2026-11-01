import React, { useState, useEffect, useMemo } from 'react';
import {
  Package, Plus, Search, Edit2, Trash2, X, Save,
  AlertTriangle, RefreshCw, Calendar, Barcode, DollarSign
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const CATEGORIES = {
  DRINK: { label: 'Nước ngọt', color: 'bg-blue-100 text-blue-700' },
  SNACK: { label: 'Bánh kẹo', color: 'bg-amber-100 text-amber-700' },
  DAIRY: { label: 'Sữa & Từ sữa', color: 'bg-emerald-100 text-emerald-700' },
  FMCG: { label: 'Đồ khô / Gia vị', color: 'bg-slate-200 text-slate-700' },
};

const EMPTY_FORM = {
  sku: '', product_name: '', category: 'DRINK', unit: 'Lon',
  import_price: '', selling_price: '', stock_quantity: '', min_stock: '10',
  expiry_date: '', status: 'ACTIVE'
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function ProductManager() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Fetch Data
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  // Filters
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = filterCat === 'ALL' || p.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, searchTerm, filterCat]);

  // KPIs
  const kpis = useMemo(() => {
    const totalValue = products.reduce((sum, p) => sum + (p.stock_quantity * p.import_price), 0);
    const lowStockCount = products.filter(p => p.stock_quantity <= p.min_stock).length;
    
    // Cảnh báo cận Date (Dưới 30 ngày)
    const today = new Date();
    const nearExpiryCount = products.filter(p => {
      if (!p.expiry_date) return false;
      const exp = new Date(p.expiry_date);
      const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    }).length;

    return { totalValue, lowStockCount, nearExpiryCount, totalProducts: products.length };
  }, [products]);

  // Actions
  const handleSave = async () => {
    if (!form.sku || !form.product_name || !form.selling_price) {
      return alert('Vui lòng nhập Mã SKU, Tên hàng và Giá bán!');
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        import_price: Number(form.import_price) || 0,
        selling_price: Number(form.selling_price) || 0,
        stock_quantity: Number(form.stock_quantity) || 0,
        min_stock: Number(form.min_stock) || 10,
        expiry_date: form.expiry_date || null,
      };

      if (editingId) {
        const { error } = await supabase.from('products').update(payload).eq('product_id', editingId);
        if (error) throw error;
        alert('Cập nhật hàng hóa thành công!');
      } else {
        const { error } = await supabase.from('products').insert([payload]);
        if (error) throw error;
        alert('Thêm hàng hóa thành công!');
      }
      
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const { error } = await supabase.from('products').delete().eq('product_id', deleteTarget.product_id);
      if (error) throw error;
      alert('Đã xóa hàng hóa!');
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      alert("Lỗi khi xóa: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-7 h-7 text-blue-600" /> Hàng hóa Siêu thị
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý danh mục FMCG, Đồ uống & Bánh kẹo cho POS T1 & T4</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchProducts} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 disabled:opacity-50 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button 
            onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowModal(true); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Thêm Hàng hóa
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Tổng mặt hàng <Package className="w-4 h-4 text-slate-400"/></div>
          <div className="text-2xl font-bold text-slate-800 mt-1">{kpis.totalProducts}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex justify-between">Giá trị tồn kho <DollarSign className="w-4 h-4 text-blue-500"/></div>
          <div className="text-xl font-bold text-blue-600 mt-1">{formatMoney(kpis.totalValue)}</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase flex justify-between">Sắp hết hàng <AlertTriangle className="w-4 h-4 text-amber-500"/></div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{kpis.lowStockCount} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          {/* ĐÃ SỬA LỖI PARSE TẠI ĐÂY: &lt;30 ngày */}
          <div className="text-xs font-bold text-rose-600 uppercase flex justify-between">Cận Date (&lt;30 ngày) <Calendar className="w-4 h-4 text-rose-500"/></div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{kpis.nearExpiryCount} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto">
          <button onClick={() => setFilterCat('ALL')} className={`px-4 py-1.5 rounded-md text-sm font-bold whitespace-nowrap transition ${filterCat === 'ALL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Tất cả</button>
          {Object.entries(CATEGORIES).map(([key, val]) => (
            <button key={key} onClick={() => setFilterCat(key)} className={`px-4 py-1.5 rounded-md text-sm font-bold whitespace-nowrap transition ${filterCat === key ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>
              {val.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm theo Tên hoặc Mã vạch (SKU)..." 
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
                <th className="px-4 py-3 font-semibold">Mã vạch (SKU)</th>
                <th className="px-4 py-3 font-semibold">Tên hàng hóa</th>
                <th className="px-4 py-3 font-semibold">Phân loại</th>
                <th className="px-4 py-3 font-semibold text-right">Giá nhập</th>
                <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                <th className="px-4 py-3 font-semibold text-center">Tồn kho</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn sử dụng</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="8" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredProducts.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-8 text-slate-500">Không tìm thấy hàng hóa nào.</td></tr>
              ) : filteredProducts.map(p => {
                const cat = CATEGORIES[p.category] || CATEGORIES.FMCG;
                const isLowStock = p.stock_quantity <= p.min_stock;
                
                // Check expiry
                let expiryColor = 'text-slate-600';
                let isNearExpiry = false;
                if (p.expiry_date) {
                  const daysLeft = Math.ceil((new Date(p.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                  if (daysLeft <= 30) { expiryColor = 'text-rose-600 font-bold'; isNearExpiry = true; }
                  else if (daysLeft <= 60) { expiryColor = 'text-amber-600 font-bold'; }
                }

                return (
                  <tr key={p.product_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 flex items-center gap-1">
                      <Barcode className="w-3.5 h-3.5"/> {p.sku}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">{p.product_name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${cat.color}`}>{cat.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatMoney(p.import_price)}</td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(p.selling_price)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-md text-xs font-bold ${isLowStock ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                        {p.stock_quantity} {p.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs ${expiryColor} ${isNearExpiry ? 'bg-rose-50 px-2 py-1 rounded border border-rose-200' : ''}`}>
                        {p.expiry_date ? formatDate(p.expiry_date) : '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setForm(p); setEditingId(p.product_id); setShowModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit2 className="w-4 h-4"/></button>
                      <button onClick={() => setDeleteTarget(p)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Package className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Hàng hóa' : 'Thêm Hàng hóa Mới'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã vạch / SKU <span className="text-red-500">*</span></label>
                <input type="text" className={INPUT_CLS} value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} placeholder="VD: 893500110001" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên hàng hóa <span className="text-red-500">*</span></label>
                <input type="text" className={INPUT_CLS} value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} placeholder="VD: Nước ngọt Coca" />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                <select className={INPUT_CLS} value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                  {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Đơn vị tính</label>
                <input type="text" className={INPUT_CLS} value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} placeholder="VD: Lon, Chai, Hộp, Gói" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá nhập (VNĐ)</label>
                <input type="number" className={INPUT_CLS} value={form.import_price} onChange={e => setForm({...form, import_price: e.target.value})} placeholder="VD: 7500" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ) <span className="text-red-500">*</span></label>
                <input type="number" className={INPUT_CLS} value={form.selling_price} onChange={e => setForm({...form, selling_price: e.target.value})} placeholder="VD: 10000" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số lượng tồn kho</label>
                <input type="number" className={INPUT_CLS} value={form.stock_quantity} onChange={e => setForm({...form, stock_quantity: e.target.value})} placeholder="VD: 100" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tồn kho tối thiểu (Cảnh báo)</label>
                <input type="number" className={INPUT_CLS} value={form.min_stock} onChange={e => setForm({...form, min_stock: e.target.value})} placeholder="VD: 10" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Hạn sử dụng</label>
                <input type="date" className={INPUT_CLS} value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} />
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} {editingId ? 'Cập nhật' : 'Thêm mới'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-fadeIn">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Xóa hàng hóa?</h3>
            <p className="text-sm text-slate-600 mb-6">Bạn có chắc muốn xóa <strong>{deleteTarget.product_name}</strong> khỏi hệ thống?</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}