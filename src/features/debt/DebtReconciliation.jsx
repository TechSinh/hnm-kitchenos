import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, AlertCircle, Building2, RefreshCw, 
  Search, CreditCard, History, Download, X, CheckCircle2
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function DebtReconciliation() {
  const [loading, setLoading] = useState(true);
  const [debts, setDebts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // State cho Modal Thanh toán
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Chuyển khoản');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hàm tự động dò tìm ID của Nhà cung cấp (đề phòng DB dùng supplier_id hoặc uuid)
  const getSupplierId = (s) => s.id || s.supplier_id || s.uuid || s.code;
  
  // Hàm tự động dò tìm cột tiền
  const getAmount = (obj) => {
    if (!obj) return 0;
    const keys = ['total_amount', 'amount', 'total_price', 'total', 'value', 'final_amount', 'paid_amount'];
    for (let key of keys) {
      if (obj[key] !== undefined && obj[key] !== null) return Number(obj[key]);
    }
    return 0;
  };

  const fetchDebtData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách Nhà cung cấp (Dùng select('*') để tránh lỗi sai tên cột)
      const { data: suppliers, error: supError } = await supabase.from('suppliers').select('*');
      if (supError) throw supError;

      // 2. Lấy Đơn mua hàng
      const { data: pos, error: poError } = await supabase.from('purchase_orders').select('*');
      if (poError) throw poError;

      // 3. Lấy Phiếu thanh toán
      const { data: payments, error: payError } = await supabase.from('supplier_payments').select('*');
      if (payError) throw payError;

      // 4. TÍNH TOÁN CÔNG NỢ
      const calculatedDebts = suppliers.map(supplier => {
        const sId = getSupplierId(supplier);
        
        // Tính tổng mua
        const supplierPOs = pos.filter(po => (po.supplier_id === sId || po.supplier_code === sId));
        const totalPurchase = supplierPOs.reduce((sum, po) => sum + getAmount(po), 0);

        // Tính tổng đã trả
        const supplierPayments = payments.filter(pay => (pay.supplier_id === sId || pay.supplier_code === sId));
        const totalPaid = supplierPayments.reduce((sum, pay) => sum + getAmount(pay), 0);

        const currentDebt = totalPurchase - totalPaid;

        // Tính tuổi nợ (Aging)
        let overdueDays = 0;
        if (currentDebt > 0 && supplierPOs.length > 0) {
          // Lấy ngày tạo PO cũ nhất để tính tuổi nợ
          const oldestPO = supplierPOs.reduce((oldest, current) => {
            return new Date(current.created_at) < new Date(oldest.created_at) ? current : oldest;
          });
          const today = new Date();
          const poDate = new Date(oldestPO.created_at);
          const diffTime = Math.abs(today - poDate);
          overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }

        return {
          id: sId,
          name: supplier.name || supplier.supplier_name || 'Không xác định',
          phone: supplier.phone || supplier.phone_number,
          totalPurchase,
          totalPaid,
          currentDebt,
          overdueDays
        };
      })
      .filter(item => item.currentDebt > 0) // Chỉ lấy NCC đang nợ
      .sort((a, b) => b.currentDebt - a.currentDebt);

      setDebts(calculatedDebts);
    } catch (err) {
      console.error("Lỗi tải dữ liệu công nợ:", err.message);
      toast.error("Không thể tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebtData();
  }, []);

  // Xử lý thanh toán
  const handlePayment = async (e) => {
    e.preventDefault();
    if (!paymentAmount || Number(paymentAmount) <= 0) {
      return toast.error("Vui lòng nhập số tiền thanh toán hợp lệ!");
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('supplier_payments').insert([{
        supplier_id: selectedSupplier.id, // Lưu ID NCC
        amount: Number(paymentAmount),
        payment_method: paymentMethod,
        payment_date: new Date().toISOString(),
        notes: `Thanh toán công nợ cho ${selectedSupplier.name}`
      }]);

      if (error) throw error;

      toast.success(`Đã thanh toán ${formatVND(Number(paymentAmount))} cho ${selectedSupplier.name}`);
      setIsPayModalOpen(false);
      setPaymentAmount('');
      fetchDebtData(); // Tải lại bảng
    } catch (err) {
      toast.error("Lỗi khi thanh toán: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatVND = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  // Thống kê tổng quan
  const stats = useMemo(() => {
    const totalDebt = debts.reduce((sum, item) => sum + item.currentDebt, 0);
    
    // Phân tích tuổi nợ
    let inTerm = 0, over30 = 0, over60 = 0;
    debts.forEach(d => {
      if (d.overdueDays <= 30) inTerm += d.currentDebt;
      else if (d.overdueDays <= 60) over30 += d.currentDebt;
      else over60 += d.currentDebt;
    });

    return { totalDebt, suppliersCount: debts.length, inTerm, over30, over60 };
  }, [debts]);

  // Dữ liệu biểu đồ tuổi nợ
  const agingChartData = [
    { name: 'Trong hạn (<30 ngày)', amount: stats.inTerm, color: '#22c55e' },
    { name: 'Quá hạn 30-60 ngày', amount: stats.over30, color: '#f59e0b' },
    { name: 'Quá hạn >60 ngày', amount: stats.over60, color: '#ef4444' },
  ];

  const filteredDebts = debts.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.phone?.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-7 h-7 text-blue-600" /> Đối soát Công nợ
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý thanh toán và công nợ Nhà cung cấp</p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button onClick={fetchDebtData} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors">
            <RefreshCw className="w-4 h-4" /> Làm mới
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500 relative overflow-hidden">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TỔNG NỢ HIỆN TẠI <CreditCard className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600">{formatVND(stats.totalDebt)}</div>
          <div className="text-xs text-slate-500 mt-2">Từ {stats.suppliersCount} nhà cung cấp</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500 relative overflow-hidden">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            NỢ QUÁ HẠN NGUY HIỂM <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{formatVND(stats.over30 + stats.over60)}</div>
          <div className="text-xs text-red-500 mt-2">Cần ưu tiên xử lý ngay</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Biểu đồ tuổi nợ</h3>
          <div className="h-20 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agingChartData} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" hide />
                <Tooltip formatter={(value) => formatVND(value)} />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {agingChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-1">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Trong hạn</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>30-60 ngày</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>&gt;60 ngày</span>
          </div>
        </div>
      </div>

      {/* FILTER & TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row justify-between gap-4 bg-slate-50">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm tên nhà cung cấp, SĐT..." 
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
                <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng mua</th>
                <th className="px-4 py-3 font-semibold text-right">Đã thanh toán</th>
                <th className="px-4 py-3 font-semibold text-right">Còn nợ</th>
                <th className="px-4 py-3 font-semibold w-48">Tiến độ thanh toán</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Đang tính toán công nợ...</td></tr>
              ) : filteredDebts.length === 0 ? (
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Tuyệt vời! Không có nhà cung cấp nào đang nợ.</td></tr>
              ) : (
                filteredDebts.map((debt) => {
                  // Tính % đã thanh toán
                  const paidPercent = debt.totalPurchase > 0 
                    ? Math.min(100, Math.round((debt.totalPaid / debt.totalPurchase) * 100)) 
                    : 0;

                  return (
                    <tr key={debt.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400" /> {debt.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 ml-6">{debt.phone || 'Chưa có SĐT'}</div>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 font-medium">
                        {formatVND(debt.totalPurchase)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 font-medium">
                        {formatVND(debt.totalPaid)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-red-600 text-base">
                        {formatVND(debt.currentDebt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500" style={{ width: `${paidPercent}%` }}></div>
                          </div>
                          <span className="text-xs font-semibold text-slate-500 w-8">{paidPercent}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {debt.overdueDays > 60 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-red-100 text-red-700"><AlertCircle className="w-3 h-3"/> Nợ xấu ({debt.overdueDays} ngày)</span>
                        ) : debt.overdueDays > 30 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-amber-100 text-amber-700"><AlertCircle className="w-3 h-3"/> Quá hạn {debt.overdueDays} ngày</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 className="w-3 h-3"/> Trong hạn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button className="px-2 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors" title="Lịch sử giao dịch">
                            <History className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => { setSelectedSupplier(debt); setIsPayModalOpen(true); }}
                            className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1 transition-colors shadow-sm"
                          >
                            <CreditCard className="w-3 h-3" /> Trả tiền
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THANH TOÁN */}
      {isPayModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-blue-400"/> Thanh toán Công nợ
              </h3>
              <button onClick={() => setIsPayModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handlePayment} className="p-5 space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs text-slate-500 uppercase font-semibold">Nhà cung cấp</div>
                <div className="font-bold text-slate-800 text-lg">{selectedSupplier.name}</div>
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-slate-500">Đang nợ:</span>
                  <span className="font-bold text-red-600">{formatVND(selectedSupplier.currentDebt)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tiền thanh toán (VNĐ)</label>
                <input 
                  type="number" 
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Nhập số tiền..."
                  max={selectedSupplier.currentDebt}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-600 text-lg"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">* Không vượt quá số tiền đang nợ.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Hình thức thanh toán</label>
                <select 
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                >
                  <option value="Chuyển khoản">Chuyển khoản Ngân hàng</option>
                  <option value="Tiền mặt">Tiền mặt</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsPayModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm">
                  {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isSubmitting ? 'Đang xử lý...' : 'Xác nhận Trả tiền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}