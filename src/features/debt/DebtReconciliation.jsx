import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, Search, CreditCard, CheckCircle, AlertCircle, Loader2, Download, RefreshCw, X, Save
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { debtExportRows } from './debtExport.mjs';

const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

export default function DebtReconciliation() {
  const { role } = useAuth();
  const isAdmin = String(role || '').toUpperCase() === 'ADMIN';
  
  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState([]); 
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('ALL'); 

  // 🟢 STATE CHO MODAL THANH TOÁN
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Chuyển khoản');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ==========================================
  // FETCH VÀ TÍNH TOÁN CÔNG NỢ
  // ==========================================
  const fetchDebtData = async () => {
    setLoading(true);
    try {
      const { data: poData, error: poError } = await supabase
        .from('purchase_orders')
        .select(`*, suppliers (supplier_name, phone)`)
        .order('created_at', { ascending: false });
      if (poError) throw poError;

      const { data: payData, error: payError } = await supabase
        .from('supplier_payments')
        .select('*');
      if (payError) throw payError;

      const { data: payables } = await supabase
        .from('supplier_payables')
        .select('po_id, supplier_id, amount, status');

      const calculatedPOs = (poData || []).map(po => {
        let total = Number(po.total_amount || po.final_amount || po.total || 0);
        
        if (payables) {
          const poPayable = payables.find(p => String(p.po_id) === String(po.po_id) && p.status !== 'VOID');
          if (poPayable) total = Number(poPayable.amount || total);
        }

        const paid = (payData || [])
          .filter(pay => String(pay.po_id) === String(po.po_id) || String(pay.po_id) === String(po.id))
          .reduce((sum, pay) => sum + Number(pay.amount || pay.paid_amount || 0), 0);

        const debt = total - paid;
        let status = 'PENDING';
        if (total > 0 && paid >= total) status = 'PAID';
        else if (paid > 0) status = 'PARTIAL';

        return {
          ...po,
          total_amount: total,
          paid_amount: paid,
          debt_amount: debt > 0 ? debt : 0,
          payment_status: status,
          supplier_name: po.suppliers?.supplier_name || 'Không xác định',
          supplier_phone: po.suppliers?.phone || 'Chưa có SĐT'
        };
      });

      setPos(calculatedPOs);
    } catch (err) {
      console.error("Lỗi tải dữ liệu:", err.message);
      toast.error("Không thể tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDebtData(); }, []);

  // ==========================================
  // XỬ LÝ THANH TOÁN
  // ==========================================
  const openPayModal = (po) => {
    setSelectedPO(po);
    setPaymentAmount(po.debt_amount.toString()); // Gợi ý trả hết nợ
    setPaymentMethod('Chuyển khoản');
    setPaymentNotes('');
    setIsPayModalOpen(true);
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    if (!paymentAmount || Number(paymentAmount) <= 0) return toast.error("Số tiền thanh toán không hợp lệ!");
    if (Number(paymentAmount) > selectedPO.debt_amount) return toast.error("Số tiền vượt quá số nợ hiện tại!");

    setIsSubmitting(true);
    try {
      // Lưu vào bảng supplier_payments
      const { error } = await supabase.from('supplier_payments').insert([{
        po_id: selectedPO.po_id,
        supplier_id: selectedPO.supplier_id,
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        payment_date: new Date().toISOString(),
        notes: paymentNotes
      }]);

      if (error) throw error;
      
      toast.success("Đã ghi nhận thanh toán thành công!");
      setIsPayModalOpen(false);
      fetchDebtData(); // Load lại bảng
    } catch (err) {
      toast.error("Lỗi khi lưu thanh toán: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const totalPO = pos.reduce((sum, item) => sum + item.total_amount, 0);
    const totalPaid = pos.reduce((sum, item) => sum + item.paid_amount, 0);
    const totalDebt = pos.reduce((sum, item) => sum + item.debt_amount, 0);
    return { totalPO, totalPaid, totalDebt };
  }, [pos]);

  const filteredPOs = useMemo(() => {
    return pos.filter(item => {
      const matchSearch = item.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) || item.po_id?.toLowerCase().includes(searchTerm.toLowerCase());
      let matchTab = true;
      if (activeTab === 'PENDING') matchTab = item.payment_status === 'PENDING';
      if (activeTab === 'PARTIAL') matchTab = item.payment_status === 'PARTIAL';
      if (activeTab === 'PAID') matchTab = item.payment_status === 'PAID';
      return matchSearch && matchTab;
    });
  }, [pos, searchTerm, activeTab]);

  const exportDebts = async () => {
    if (loading) return;
    try {
      const XLSX = await import('xlsx');
      const exportData = filteredPOs.map(po => ({
        name: po.supplier_name,
        phone: po.supplier_phone,
        totalPurchase: po.total_amount,
        totalPaid: po.paid_amount,
        currentDebt: po.debt_amount,
        overdueDays: 0 
      }));
      const rows = debtExportRows(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'Công nợ');
      XLSX.writeFile(workbook, 'Cong_no_tam_tinh.xlsx');
    } catch (error) {
      toast.error(`Lỗi xuất Excel: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-7 h-7 text-blue-600" /> Đối soát Công nợ Nhà cung cấp
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý thanh toán và theo dõi công nợ phát sinh từ đơn mua hàng (PO)</p>
        </div>
        
        <div className="flex gap-3">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" placeholder="Tìm NCC hoặc Mã PO..." 
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm shadow-sm" 
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
          <button onClick={exportDebts} disabled={loading} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button onClick={fetchDebtData} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      {/* 3 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center"><CreditCard className="w-6 h-6" /></div>
          <div><div className="text-xs font-bold text-slate-500 uppercase">Tổng giá trị PO</div><div className="text-2xl font-bold text-slate-800 mt-1">{formatVND(stats.totalPO)}</div></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle className="w-6 h-6" /></div>
          <div><div className="text-xs font-bold text-slate-500 uppercase">Đã thanh toán</div><div className="text-2xl font-bold text-emerald-600 mt-1">{formatVND(stats.totalPaid)}</div></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center"><AlertCircle className="w-6 h-6" /></div>
          <div><div className="text-xs font-bold text-slate-500 uppercase">Còn nợ lại</div><div className="text-2xl font-bold text-rose-600 mt-1">{formatVND(stats.totalDebt)}</div></div>
        </div>
      </div>

      {/* TABS LỌC */}
      <div className="flex border-b border-slate-200 mb-6 gap-6">
        {[{ id: 'ALL', label: 'Tất cả' }, { id: 'PENDING', label: 'Chưa thanh toán' }, { id: 'PARTIAL', label: 'Thanh toán một phần' }, { id: 'PAID', label: 'Đã tất toán' }].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`pb-3 px-2 font-bold text-sm transition-colors border-b-2 ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{tab.label}</button>
        ))}
      </div>

      {/* BẢNG DỮ LIỆU */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b text-slate-600">
              <tr><th className="px-6 py-4 font-bold">Nhà cung cấp</th><th className="px-6 py-4 font-bold">Mã PO / Ngày</th><th className="px-6 py-4 font-bold text-right">Tổng tiền</th><th className="px-6 py-4 font-bold text-right">Đã trả</th><th className="px-6 py-4 font-bold text-right">Còn nợ</th><th className="px-6 py-4 font-bold text-center">Trạng thái</th><th className="px-6 py-4 font-bold text-right">Thao tác</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500 mb-2" /><span className="text-slate-500">Đang tải dữ liệu...</span></td></tr>
              ) : filteredPOs.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-12 text-slate-500 font-medium">Không tìm thấy dữ liệu công nợ phù hợp.</td></tr>
              ) : (
                filteredPOs.map((po) => (
                  <tr key={po.po_id || po.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4"><div className="font-bold text-slate-800">{po.supplier_name}</div><div className="text-xs text-slate-500 mt-0.5">{po.supplier_phone}</div></td>
                    <td className="px-6 py-4"><div className="font-semibold text-slate-700">{po.po_id}</div><div className="text-xs text-slate-500 mt-0.5">{new Date(po.created_at || po.order_date).toLocaleDateString('vi-VN')}</div></td>
                    <td className="px-6 py-4 text-right font-medium text-slate-700">{formatVND(po.total_amount)}</td>
                    <td className="px-6 py-4 text-right font-medium text-emerald-600">{formatVND(po.paid_amount)}</td>
                    <td className="px-6 py-4 text-right font-bold text-rose-600">{formatVND(po.debt_amount)}</td>
                    <td className="px-6 py-4 text-center">
                      {po.payment_status === 'PAID' && <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">Đã tất toán</span>}
                      {po.payment_status === 'PENDING' && <span className="inline-block px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">Chưa thanh toán</span>}
                      {po.payment_status === 'PARTIAL' && <span className="inline-block px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">Thanh toán 1 phần</span>}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => openPayModal(po)}
                        disabled={po.payment_status === 'PAID'} 
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                          po.payment_status === 'PAID' 
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                        }`}
                      >
                        Thanh toán
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 🟢 MODAL THANH TOÁN */}
      {isPayModalOpen && selectedPO && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-400"/> Thanh toán Công nợ
              </h3>
              <button onClick={() => setIsPayModalOpen(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <form onSubmit={handlePayment} className="p-5 space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1">
                <p><strong>Nhà cung cấp:</strong> {selectedPO.supplier_name}</p>
                <p><strong>Mã PO:</strong> {selectedPO.po_id}</p>
                <p className="text-rose-600 font-bold mt-2 text-base">Đang nợ: {formatVND(selectedPO.debt_amount)}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tiền thanh toán (VNĐ)</label>
                <input 
                  type="number" required
                  value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)}
                  max={selectedPO.debt_amount}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-600 text-lg" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Hình thức thanh toán</label>
                <select 
                  value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  <option value="Chuyển khoản">Chuyển khoản Ngân hàng</option>
                  <option value="Tiền mặt">Tiền mặt</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú (Tùy chọn)</label>
                <input 
                  type="text" placeholder="VD: Thanh toán đợt 1..."
                  value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                />
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsPayModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 shadow-sm disabled:opacity-50">
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>}
                  {isSubmitting ? 'Đang lưu...' : 'Xác nhận'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}