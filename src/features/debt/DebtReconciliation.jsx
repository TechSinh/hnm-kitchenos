import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard, Search, Plus, TrendingDown, AlertTriangle,
  CheckCircle, X, Save, RefreshCw, Wallet, ArrowRight, Landmark
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

export default function DebtReconciliation() {
  const [suppliers, setSuppliers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals State
  const [showPaymentModal, setShowPaymentModal] = useState(null); // Chứa object supplier
  const [showHistoryModal, setShowHistoryModal] = useState(null);
  
  // Form State
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'BANK_TRANSFER',
    notes: ''
  });
  const [saving, setSaving] = useState(false);

  // Fetch Data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [resSup, resPay] = await Promise.all([
        supabase.from('suppliers').select('*').order('supplier_name'),
        supabase.from('supplier_payments').select('*').order('payment_date', { ascending: false })
      ]);
      if (resSup.error) throw resSup.error;
      if (resPay.error) throw resPay.error;
      
      setSuppliers(resSup.data || []);
      setPayments(resPay.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ==========================================
  // TÍNH TOÁN CÔNG NỢ (REAL-TIME)
  // ==========================================
  const debtData = useMemo(() => {
    return suppliers.map(sup => {
      // Tổng đã mua (Lấy từ mock_total_purchased hoặc tính từ phiếu nhập kho)
      const totalPurchased = sup.mock_total_purchased || 0;
      
      // Tổng đã thanh toán (Sum từ bảng supplier_payments)
      const totalPaid = payments
        .filter(p => p.supplier_id === sup.supplier_id)
        .reduce((sum, p) => sum + p.amount, 0);
      
      // Còn nợ
      const remainingDebt = totalPurchased - totalPaid;

      // Hạn thanh toán (ngày mua gần nhất + payment_term_days)
      // Giả lập ngày mua gần nhất là 15 ngày trước
      const mockLastPurchaseDate = new Date();
      mockLastPurchaseDate.setDate(mockLastPurchaseDate.getDate() - 15);
      const dueDate = new Date(mockLastPurchaseDate);
      dueDate.setDate(dueDate.getDate() + (sup.payment_term_days || 0));
      
      const today = new Date();
      const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

      return {
        ...sup,
        totalPurchased,
        totalPaid,
        remainingDebt,
        dueDate: dueDate.toISOString(),
        daysUntilDue
      };
    }).filter(s => s.remainingDebt > 0); // Chỉ hiện NCC đang nợ
  }, [suppliers, payments]);

  const filteredData = useMemo(() => {
    return debtData.filter(d => 
      d.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [debtData, searchTerm]);

  // KPIs
  const kpis = useMemo(() => {
    const totalDebt = filteredData.reduce((sum, d) => sum + d.remainingDebt, 0);
    const overdueDebt = filteredData.filter(d => d.daysUntilDue < 0).reduce((sum, d) => sum + d.remainingDebt, 0);
    const supplierCount = filteredData.length;
    return { totalDebt, overdueDebt, supplierCount };
  }, [filteredData]);

  // Xử lý Thanh toán
  const handlePayment = async () => {
    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      return alert('Vui lòng nhập số tiền thanh toán hợp lệ!');
    }
    if (Number(paymentForm.amount) > showPaymentModal.remainingDebt) {
      return alert(`Số tiền thanh toán không được vượt quá số nợ hiện tại (${formatMoney(showPaymentModal.remainingDebt)})`);
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('supplier_payments').insert([{
        supplier_id: showPaymentModal.supplier_id,
        amount: Number(paymentForm.amount),
        payment_date: paymentForm.payment_date,
        payment_method: paymentForm.payment_method,
        notes: paymentForm.notes
      }]);
      if (error) throw error;

      alert('Thanh toán thành công!');
      setShowPaymentModal(null);
      setPaymentForm({ amount: '', payment_date: new Date().toISOString().split('T')[0], payment_method: 'BANK_TRANSFER', notes: '' });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Render Lịch sử thanh toán của 1 NCC
  const supplierHistory = useMemo(() => {
    if (!showHistoryModal) return [];
    return payments.filter(p => p.supplier_id === showHistoryModal.supplier_id);
  }, [showHistoryModal, payments]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CreditCard className="w-7 h-7 text-blue-600" /> Đối soát Công nợ
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý thanh toán và công nợ Nhà cung cấp</p>
        </div>
        <button onClick={fetchData} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center justify-between">
            Tổng nợ hiện tại <Wallet className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">{formatMoney(kpis.totalDebt)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-red-600 uppercase flex items-center justify-between">
            Nợ quá hạn <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-black text-red-700 mt-1">{formatMoney(kpis.overdueDebt)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center justify-between">
            NCC đang nợ <Landmark className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">{kpis.supplierCount} <span className="text-sm font-normal">đối tác</span></div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm tên nhà cung cấp..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* BẢNG CÔNG NỢ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng mua</th>
                <th className="px-4 py-3 font-semibold text-right text-emerald-400">Đã thanh toán</th>
                <th className="px-4 py-3 font-semibold text-right text-rose-400">Còn nợ</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn thanh toán</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map(sup => {
                const isOverdue = sup.daysUntilDue < 0;
                const isDueSoon = sup.daysUntilDue >= 0 && sup.daysUntilDue <= 3;
                
                return (
                  <tr key={sup.supplier_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{sup.supplier_name}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-600">{formatMoney(sup.totalPurchased)}</td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatMoney(sup.totalPaid)}</td>
                    <td className="px-4 py-3 text-right font-black text-rose-600 text-base">{formatMoney(sup.remainingDebt)}</td>
                    <td className="px-4 py-3 text-center text-slate-600">
                      {formatDate(sup.dueDate)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md">
                          <AlertTriangle className="w-3.5 h-3.5" /> Quá hạn {Math.abs(sup.daysUntilDue)} ngày
                        </span>
                      ) : isDueSoon ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md">
                          Sắp đến hạn ({sup.daysUntilDue} ngày)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                          <CheckCircle className="w-3.5 h-3.5" /> Trong hạn ({sup.daysUntilDue} ngày)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setShowHistoryModal(sup)}
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold transition"
                        >
                          Lịch sử
                        </button>
                        <button 
                          onClick={() => { setShowPaymentModal(sup); setPaymentForm({...paymentForm, amount: sup.remainingDebt.toString()}); }}
                          className="px-2.5 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded text-xs font-bold transition flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Trả tiền
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredData.length === 0 && !loading && (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-500 italic">
                    Không có nhà cung cấp nào đang nợ.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: THANH TOÁN
      ========================================== */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-400"/> Thanh toán NCC</h3>
              <button onClick={() => setShowPaymentModal(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="text-sm text-slate-500">Nhà cung cấp:</div>
                <div className="font-bold text-slate-800 text-lg">{showPaymentModal.supplier_name}</div>
                <div className="flex justify-between mt-2 pt-2 border-t border-slate-200">
                  <span className="text-sm text-slate-500">Đang nợ:</span>
                  <span className="font-bold text-rose-600">{formatMoney(showPaymentModal.remainingDebt)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tiền thanh toán</label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xl font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={paymentForm.amount}
                  onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày thanh toán</label>
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    value={paymentForm.payment_date}
                    onChange={e => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phương thức</label>
                  <select 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={paymentForm.payment_method}
                    onChange={e => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  >
                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                    <option value="CASH">Tiền mặt</option>
                    <option value="CHEQUE">Séc</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <textarea 
                  rows="2" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="VD: Thanh toán đợt 1..."
                  value={paymentForm.notes}
                  onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})}
                ></textarea>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowPaymentModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handlePayment} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận thu chi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: LỊCH SỬ THANH TOÁN
      ========================================== */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><TrendingDown className="w-5 h-5 text-emerald-400"/> Lịch sử thanh toán</h3>
              <button onClick={() => setShowHistoryModal(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto">
              <div className="mb-4">
                <div className="text-sm text-slate-500">Nhà cung cấp:</div>
                <div className="font-bold text-slate-800 text-lg">{showHistoryModal.supplier_name}</div>
              </div>

              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Ngày</th>
                    <th className="px-3 py-2 font-semibold">Phương thức</th>
                    <th className="px-3 py-2 font-semibold">Ghi chú</th>
                    <th className="px-3 py-2 font-semibold text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supplierHistory.map(pay => (
                    <tr key={pay.payment_id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-medium">{formatDate(pay.payment_date)}</td>
                      <td className="px-3 py-2">
                        {pay.payment_method === 'BANK_TRANSFER' ? 'Chuyển khoản' : pay.payment_method === 'CASH' ? 'Tiền mặt' : 'Séc'}
                      </td>
                      <td className="px-3 py-2 text-slate-500 italic max-w-[200px] truncate">{pay.notes || '-'}</td>
                      <td className="px-3 py-2 text-right font-bold text-emerald-600">{formatMoney(pay.amount)}</td>
                    </tr>
                  ))}
                  {supplierHistory.length === 0 && (
                    <tr>
                      <td colSpan="4" className="px-3 py-6 text-center text-slate-500 italic">Chưa có giao dịch thanh toán nào.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="p-4 border-t bg-slate-50 shrink-0 text-right">
              <button onClick={() => setShowHistoryModal(null)} className="px-6 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 shadow-sm transition">Đóng</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}