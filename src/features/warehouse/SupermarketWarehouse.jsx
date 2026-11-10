import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  PackagePlus, History, Search, RefreshCw, 
  ArrowDownToLine, ArrowUpFromLine, FileText, ShieldAlert, Truck, CheckCircle, AlertTriangle 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { TableSkeleton } from '../../components/ui/Skeleton';

export default function SupermarketWarehouse() {
  const { role } = useAuth();
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';
  
  const [activeTab, setActiveTab] = useState('receive_po'); // 'receive_po' | 'transactions' | 'history'
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState({ product_id: '', transaction_type: 'IN', quantity: 1, note: '', supplier_id: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  // ==========================================
  // 🟢 1. LẤY DỮ LIỆU (CÁCH 2 BƯỚC - TRÁNH LỖI CACHE)
  // ==========================================
  const { data: pendingPos = [], isLoading: loadingPos, refetch: refetchPos, error: errorPos } = useQuery({
    queryKey: ['pending-pos'],
    queryFn: async () => {
      // Bước 1: Lấy danh sách PO
      const { data: pos, error: posError } = await supabase
        .from('purchase_orders')
        .select(`po_id, supplier_id, order_date, total_amount, status, suppliers (supplier_name)`)
        .eq('status', 'PENDING_RECEIPT');
        
      if (posError) throw new Error(posError.message);
      if (!pos || pos.length === 0) return [];

      // Bước 2: Lấy toàn bộ chi tiết PO (Không dùng .in() để tránh lỗi)
      const { data: items, error: itemsError } = await supabase
        .from('purchase_order_items')
        .select(`po_id, quantity, unit_price, product_id, products(name, unit, sku)`);

      if (itemsError) throw new Error(itemsError.message);

      // Bước 3: Gộp chi tiết vào từng PO
      return pos.map(po => ({
        ...po,
        purchase_order_items: (items || []).filter(item => item.po_id === po.po_id)
      }));
    },
    refetchOnMount: 'always',
  });

  const { data: products = [] } = useQuery({
    queryKey: ['warehouse-products'],
    queryFn: async () => {
      const { data } = await supabase.from('products').select('id, name, sku, stock_quantity, unit').order('name');
      return data || [];
    }
  });
  
  const { data: suppliers = [] } = useQuery({
    queryKey: ['warehouse-suppliers'],
    queryFn: async () => {
      const { data } = await supabase.from('suppliers').select('supplier_id, supplier_name').order('supplier_name');
      return data || [];
    }
  });

  const { data: transactions = [], isLoading: loadingTrans } = useQuery({
    queryKey: ['inventory-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hnm_inventory_transactions')
        .select(`*, products (name, unit, sku), suppliers (supplier_name)`)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    }
  });

  // ==========================================
  // 🟢 2. CÁC HÀM XỬ LÝ (MUTATIONS)
  // ==========================================
  const receivePoMutation = useMutation({
    mutationFn: async (po) => {
      const itemsData = po.purchase_order_items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }));

      const { data, error } = await supabase.rpc('fn_receive_po_and_create_debt', {
        p_po_id: po.po_id,
        p_supplier_id: po.supplier_id,
        p_total_amount: po.total_amount,
        p_items: itemsData,
        p_warehouse: 'Kho Siêu thị T1'
      });

      if (error) throw error;
      if (data && data.success === false) throw new Error(data.message);
    },
    onSuccess: () => {
      toast.success('Đã nhập kho và tạo công nợ!');
      queryClient.invalidateQueries({ queryKey: ['pending-pos'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['warehouse-products'] });
    },
    onError: (err) => toast.error('Lỗi nhập kho: ' + err.message)
  });

  const handleSubmitTransaction = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền lập phiếu Kho!");
    if (!form.product_id) return toast.error("Vui lòng chọn sản phẩm!");
    if (form.transaction_type === 'IN' && !form.supplier_id) return toast.error("Vui lòng chọn Nhà cung cấp!");
    
    setIsSubmitting(true);
    try {
      await supabase.from('hnm_inventory_transactions').insert([{
        product_id: form.product_id,
        transaction_type: form.transaction_type,
        quantity: Number(form.quantity),
        note: form.note,
        supplier_id: form.transaction_type === 'IN' ? form.supplier_id : null
      }]);
      toast.success(`Đã lập phiếu thành công!`);
      setForm({ ...form, product_id: '', quantity: 1, note: '' });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['warehouse-products'] });
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally { setIsSubmitting(false); }
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => 
      t.products?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.suppliers?.supplier_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.note?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [transactions, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <PackagePlus className="w-7 h-7 text-blue-600" /> Quản trị Kho Siêu thị
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Nhập hàng từ NCC, Xuất bán và Theo dõi Công nợ</p>
        </div>
        {isAdmin && (
          <div className="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" /> Chế độ Admin
          </div>
        )}
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('receive_po')} className={`px-6 py-3 font-semibold text-sm border-b-2 flex items-center gap-2 ${activeTab === 'receive_po' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <Truck className="w-4 h-4" /> Nhập hàng theo PO ({pendingPos.length})
        </button>
        <button onClick={() => setActiveTab('transactions')} className={`px-6 py-3 font-semibold text-sm border-b-2 flex items-center gap-2 ${activeTab === 'transactions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <FileText className="w-4 h-4" /> Lập Phiếu Thủ công
        </button>
        <button onClick={() => setActiveTab('history')} className={`px-6 py-3 font-semibold text-sm border-b-2 flex items-center gap-2 ${activeTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <History className="w-4 h-4" /> Lịch sử Thẻ Kho
        </button>
      </div>

      {/* 🟢 TAB 1: NHẬN HÀNG THEO PO */}
      {activeTab === 'receive_po' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex justify-end">
             <Button variant="secondary" onClick={() => refetchPos()} isLoading={loadingPos}>
                <RefreshCw size={16} className="mr-2"/> Tải lại danh sách PO
             </Button>
          </div>

          {errorPos && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200 flex items-center gap-2">
               <AlertTriangle /> Lỗi tải dữ liệu: {errorPos.message}
            </div>
          )}

          {loadingPos ? <TableSkeleton rows={3} /> : pendingPos.length === 0 ? (
            <div className="bg-white p-10 rounded-xl border text-center text-slate-500">
              <CheckCircle size={48} className="mx-auto mb-4 text-emerald-400 opacity-50" />
              <p className="text-lg font-medium">Không có Đơn mua hàng nào đang chờ nhận.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingPos.map(po => (
                <div key={po.po_id} className="bg-white p-5 rounded-xl border shadow-sm hover:border-emerald-400 transition">
                  <div className="flex justify-between items-start border-b pb-3 mb-3">
                    <div>
                      <h3 className="font-bold text-lg text-slate-800">Mã PO: {po.po_id.substring(0, 8)}...</h3>
                      <p className="text-sm text-slate-500">NCC: <span className="font-semibold text-blue-600">{po.suppliers?.supplier_name || 'N/A'}</span></p>
                      <p className="text-xs text-slate-400 mt-1">Ngày lập: {new Date(po.order_date).toLocaleDateString('vi-VN')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500 font-bold uppercase">Tổng tiền</p>
                      <p className="font-bold text-emerald-600 text-lg">{Number(po.total_amount).toLocaleString('vi-VN')} đ</p>
                    </div>
                  </div>
                  <div className="space-y-1 mb-4 max-h-32 overflow-y-auto bg-slate-50 p-2 rounded">
                    {po.purchase_order_items && po.purchase_order_items.length > 0 ? (
                      po.purchase_order_items.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-slate-700 font-medium">{item.products?.name || 'Sản phẩm không xác định'} (x{item.quantity})</span>
                          <span className="text-slate-500">{Number(item.unit_price).toLocaleString('vi-VN')} đ</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-red-500 italic">Lỗi: Đơn hàng này chưa có chi tiết mặt hàng!</p>
                    )}
                  </div>
                  <Button 
                    variant="success" 
                    className="w-full bg-emerald-600 hover:bg-emerald-700" 
                    onClick={() => { if(window.confirm('Xác nhận nhập kho và ghi nhận công nợ cho PO này?')) receivePoMutation.mutate(po); }} 
                    isLoading={receivePoMutation.isPending}
                  >
                    <ArrowDownToLine size={16} className="mr-2"/> Xác nhận Nhập Kho
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 🟢 TAB 2: LẬP PHIẾU THỦ CÔNG */}
      {activeTab === 'transactions' && (
        <div className="max-w-3xl mx-auto bg-white rounded-xl border shadow-sm overflow-hidden animate-fadeIn">
          <div className="bg-slate-800 px-6 py-4 text-white font-bold flex items-center gap-2">
            <RefreshCw className="w-5 h-5" /> Tạo Giao dịch Kho Thủ công
          </div>
          <form onSubmit={handleSubmitTransaction} className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <button type="button" onClick={() => setForm({ ...form, transaction_type: 'IN' })} className={`py-3 rounded-xl border-2 font-bold flex items-center justify-center gap-2 transition ${form.transaction_type === 'IN' ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'border-slate-200 text-slate-500'}`}><ArrowDownToLine className="w-5 h-5" /> NHẬP KHO</button>
              <button type="button" onClick={() => setForm({ ...form, transaction_type: 'OUT' })} className={`py-3 rounded-xl border-2 font-bold flex items-center justify-center gap-2 transition ${form.transaction_type === 'OUT' ? 'bg-rose-50 border-rose-500 text-rose-700' : 'border-slate-200 text-slate-500'}`}><ArrowUpFromLine className="w-5 h-5" /> XUẤT KHO</button>
            </div>
            {form.transaction_type === 'IN' && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Nhà cung cấp</label>
                <select required value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-medium">
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Chọn Sản phẩm</label>
              <select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium">
                <option value="">-- Chọn sản phẩm --</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} (Tồn: {p.stock_quantity} {p.unit})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div><label className="block text-sm font-bold mb-2">Số lượng</label><input type="number" min="1" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full px-4 py-3 border rounded-lg font-bold text-center" /></div>
              <div className="col-span-2"><label className="block text-sm font-bold mb-2">Ghi chú</label><input type="text" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full px-4 py-3 border rounded-lg" placeholder="VD: Nhập hàng..." /></div>
            </div>
            <Button type="submit" className={`w-full py-4 text-lg font-bold ${form.transaction_type === 'IN' ? 'bg-emerald-600' : 'bg-rose-600'}`} isLoading={isSubmitting}>
               Xác nhận lập phiếu {form.transaction_type === 'IN' ? 'NHẬP' : 'XUẤT'}
            </Button>
          </form>
        </div>
      )}

      {/* 🟢 TAB 3: LỊCH SỬ THẺ KHO */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Kho</h3>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Tìm SP, NCC, Lý do..." className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr><th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Loại</th><th className="px-4 py-3">Sản phẩm</th><th className="px-4 py-3">Đối tác (NCC)</th><th className="px-4 py-3 text-center">Số lượng</th><th className="px-4 py-3">Ghi chú</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingTrans ? <tr><td colSpan="6"><TableSkeleton rows={5}/></td></tr> : filteredTransactions.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{new Date(t.created_at).toLocaleString('vi-VN')}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-1 rounded text-xs font-bold ${t.transaction_type === 'IN' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{t.transaction_type}</span></td>
                    <td className="px-4 py-3"><div className="font-bold text-slate-800">{t.products?.name}</div><div className="text-xs text-slate-500 font-mono">{t.products?.sku}</div></td>
                    <td className="px-4 py-3 text-slate-600 font-medium text-xs">{t.suppliers?.supplier_name || '---'}</td>
                    <td className={`px-4 py-3 text-center font-bold text-lg ${t.transaction_type === 'IN' ? 'text-emerald-600' : 'text-rose-600'}`}>{t.transaction_type === 'IN' ? '+' : '-'}{t.quantity} <span className="text-sm font-normal">{t.products?.unit}</span></td>
                    <td className="px-4 py-3 text-slate-500 italic text-xs">{t.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}