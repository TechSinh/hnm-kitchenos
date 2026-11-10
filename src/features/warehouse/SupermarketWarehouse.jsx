import React, { useState, useEffect, useMemo } from 'react';
import { 
  PackagePlus, History, Search, RefreshCw, 
  ArrowDownToLine, ArrowUpFromLine, FileText, ShieldAlert, Truck
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function SupermarketWarehouse() {
  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'history'
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // State Form Nhập/Xuất
  const [form, setForm] = useState({
    product_id: '',
    transaction_type: 'IN',
    quantity: 1,
    note: '',
    supplier_id: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
      setIsAdmin(data?.role === 'ADMIN');
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách sản phẩm
      const { data: prodData, error: prodErr } = await supabase
        .from('products')
        .select('id, name, sku, stock_quantity, unit')
        .order('name', { ascending: true });
      if (prodErr) throw prodErr;
      setProducts(prodData || []);

      // 2. Lấy danh sách nhà cung cấp (Dùng đúng tên cột supplier_id, supplier_name)
      const { data: supData, error: supErr } = await supabase
        .from('suppliers')
        .select('supplier_id, supplier_name')
        .order('supplier_name', { ascending: true });
      if (supErr) console.warn("Lỗi tải NCC:", supErr);
      setSuppliers(supData || []);

      // 3. Lấy lịch sử giao dịch (Join với bảng suppliers qua cột supplier_name)
      const { data: transData, error: transErr } = await supabase
        .from('hnm_inventory_transactions')
        .select(`
          *,
          products (name, unit, sku),
          suppliers (supplier_name)
        `)
        .order('created_at', { ascending: false })
        .limit(100);
      
      if (transErr) throw transErr;
      setTransactions(transData || []);
      
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAdmin();
    fetchData();
  }, []);

  const handleSubmitTransaction = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền lập phiếu Kho!");
    if (!form.product_id) return toast.error("Vui lòng chọn sản phẩm!");
    if (form.transaction_type === 'IN' && !form.supplier_id) return toast.error("Vui lòng chọn Nhà cung cấp cho phiếu Nhập!");
    if (form.quantity <= 0) return toast.error("Số lượng phải lớn hơn 0!");

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('hnm_inventory_transactions').insert([{
        product_id: form.product_id,
        transaction_type: form.transaction_type,
        quantity: Number(form.quantity),
        note: form.note,
        supplier_id: form.transaction_type === 'IN' ? form.supplier_id : null
      }]);

      if (error) throw error;

      toast.success(`Đã lập phiếu ${form.transaction_type === 'IN' ? 'NHẬP' : 'XUẤT'} kho thành công!`);
      
      setForm({ ...form, product_id: '', quantity: 1, note: '', supplier_id: '' });
      fetchData();
      
    } catch (err) {
      toast.error("Lỗi lập phiếu: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => 
      t.products?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.products?.sku?.includes(searchTerm) ||
      t.suppliers?.supplier_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.note?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [transactions, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <PackagePlus className="w-7 h-7 text-blue-600" /> Quản trị Kho Siêu thị
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý hàng hóa mua bán (FMCG) - Nhập từ NCC, Xuất bán/Chuyển kho</p>
        </div>
        {isAdmin && (
          <div className="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Chế độ Admin (Toàn quyền Kho)
          </div>
        )}
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'transactions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileText className="w-4 h-4" /> Lập Phiếu Nhập / Xuất
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <History className="w-4 h-4" /> Lịch sử Thẻ Kho
        </button>
      </div>

      {/* TAB 1: LẬP PHIẾU NHẬP/XUẤT */}
      {activeTab === 'transactions' && (
        <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="bg-slate-800 px-6 py-4 text-white font-bold flex items-center gap-2">
            <RefreshCw className="w-5 h-5" /> Tạo Giao dịch Kho
          </div>
          
          <form onSubmit={handleSubmitTransaction} className="p-6 space-y-6">
            
            {/* Chọn Loại Giao Dịch */}
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setForm({ ...form, transaction_type: 'IN' })}
                className={`py-3 rounded-xl border-2 font-bold flex items-center justify-center gap-2 transition-all ${
                  form.transaction_type === 'IN' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'border-slate-200 text-slate-500 hover:border-emerald-300'
                }`}
              >
                <ArrowDownToLine className="w-5 h-5" /> NHẬP KHO (Tăng tồn)
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, transaction_type: 'OUT' })}
                className={`py-3 rounded-xl border-2 font-bold flex items-center justify-center gap-2 transition-all ${
                  form.transaction_type === 'OUT' ? 'bg-rose-50 border-rose-500 text-rose-700' : 'border-slate-200 text-slate-500 hover:border-rose-300'
                }`}
              >
                <ArrowUpFromLine className="w-5 h-5" /> XUẤT KHO (Giảm tồn)
              </button>
            </div>

            {/* KHUNG CHỌN NHÀ CUNG CẤP (CHỈ HIỆN KHI NHẬP KHO) */}
            {form.transaction_type === 'IN' && (
              <div className="animate-fadeIn bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
                <label className="block text-sm font-bold text-emerald-800 mb-2 flex items-center gap-2">
                  <Truck className="w-4 h-4" /> Nhà cung cấp <span className="text-red-500">*</span>
                </label>
                <select 
                  required={form.transaction_type === 'IN'}
                  value={form.supplier_id}
                  onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}
                  className="w-full px-4 py-3 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium"
                >
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map(s => (
                    <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Chọn Sản Phẩm */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Chọn Sản phẩm <span className="text-red-500">*</span></label>
              <select 
                required
                value={form.product_id}
                onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
              >
                <option value="">-- Tìm và chọn sản phẩm --</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Tồn: {p.stock_quantity} {p.unit})
                  </option>
                ))}
              </select>
            </div>

            {/* Số lượng & Ghi chú */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Số lượng <span className="text-red-500">*</span></label>
                <input 
                  type="number" 
                  min="1"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-lg text-center" 
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-slate-700 mb-2">Lý do / Ghi chú</label>
                <input 
                  type="text" 
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder={form.transaction_type === 'IN' ? 'VD: Nhập hàng đợt 1...' : 'VD: Hàng hỏng, chuyển qua POS...'}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                />
              </div>
            </div>

            {/* Nút Submit */}
            <div className="pt-4 border-t">
              <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full py-4 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5 ${
                  form.transaction_type === 'IN' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isSubmitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                {isSubmitting ? 'Đang xử lý...' : `Xác nhận lập phiếu ${form.transaction_type === 'IN' ? 'NHẬP' : 'XUẤT'}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: LỊCH SỬ THẺ KHO */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Kho (50 phiếu gần nhất)</h3>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm SP, NCC, Lý do..." 
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
              />
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 font-semibold">Loại</th>
                  <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                  <th className="px-4 py-3 font-semibold">Đối tác (NCC)</th>
                  <th className="px-4 py-3 font-semibold text-center">Số lượng</th>
                  <th className="px-4 py-3 font-semibold">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr><td colSpan="6" className="p-8 text-center text-slate-500">Chưa có giao dịch kho nào.</td></tr>
                ) : (
                  filteredTransactions.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-600 font-mono text-xs">
                        {new Date(t.created_at).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-3">
                        {t.transaction_type === 'IN' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-bold"><ArrowDownToLine className="w-3 h-3"/> NHẬP</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-rose-100 text-rose-700 rounded text-xs font-bold"><ArrowUpFromLine className="w-3 h-3"/> XUẤT</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{t.products?.name}</div>
                        <div className="text-xs text-slate-500 font-mono">{t.products?.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium text-xs">
                        {/* 🟢 ĐỔI THÀNH supplier_name */}
                        {t.suppliers?.supplier_name || (t.transaction_type === 'IN' ? 'N/A (Phiếu cũ)' : '---')}
                      </td>
                      <td className={`px-4 py-3 text-center font-bold text-lg ${t.transaction_type === 'IN' ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {t.transaction_type === 'IN' ? '+' : '-'}{t.quantity} <span className="text-sm text-slate-500 font-normal">{t.products?.unit}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 italic text-xs max-w-xs truncate" title={t.note}>{t.note || '---'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}