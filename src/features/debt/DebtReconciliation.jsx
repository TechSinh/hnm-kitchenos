import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  FileText, AlertCircle, Building2, RefreshCw, 
  Search, CreditCard, History, Download, X, CheckCircle2, Filter
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { debtExportRows } from './debtExport.mjs';

export default function DebtReconciliation() {
  const { role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const isAdmin = String(role || '').toUpperCase() === 'ADMIN';
  const legacyPayablesWarningShown = useRef(false);
  
  const [debts, setDebts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // State cho Modal Thanh toán
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Chuyển khoản');
  const [isSubmitting] = useState(false);

  // State cho Modal Lịch sử
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  // ==========================================
  // FETCH VÀ TÍNH TOÁN CÔNG NỢ
  // ==========================================
  const fetchDebtData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      // 2. Lấy dữ liệu từ 3 bảng
      const { data: suppliers, error: supError } = await supabase.from('suppliers').select('*');
      if (supError) throw supError;

      const { data: pos, error: poError } = await supabase.from('purchase_orders').select('*');
      if (poError) throw poError;

      const { data: payments, error: payError } = await supabase.from('supplier_payments').select('*');
      if (payError) throw payError;

      const { data: payables, error: payableError } = await supabase
        .from('supplier_payables')
        .select('po_id, supplier_id, amount, status');
      const payableTableMissing = payableError && (
        payableError.code === 'PGRST205'
        || payableError.code === '42P01'
        || (
          payableError.message?.includes('supplier_payables')
          && /schema cache|does not exist|not found/i.test(payableError.message)
        )
      );
      if (payableError && !payableTableMissing) throw payableError;
      if (payableTableMissing && !legacyPayablesWarningShown.current) {
        toast.warning('Chưa áp dụng migration công nợ PO; đang hiển thị số liệu theo PO hiện có.');
        legacyPayablesWarningShown.current = true;
      }

      if (!suppliers || suppliers.length === 0) {
        setDebts([]);
        setLoading(false);
        return;
      }

      // 3. Tính toán nợ cho từng NCC
      const calculatedDebts = suppliers.map(supplier => {
        const sId = supplier.id || supplier.supplier_id || supplier.code;

        // Chỉ PO đã nhận hàng mới được tính là khoản phải trả.
        const supplierPOs = pos.filter(po => 
          (po.supplier_id === sId || po.supplier_code === sId || po.supplier_uuid === sId)
          && ['RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED'].includes(po.status)
        );
        const supplierPayables = (payables || []).filter(payable =>
          String(payable.supplier_id) === String(sId) && payable.status !== 'VOID'
        );
        const payablePOIds = new Set(supplierPayables.map(payable => String(payable.po_id)));
        const legacyPurchase = supplierPOs
          .filter(po => !payablePOIds.has(String(po.po_id)))
          .reduce((sum, po) => {
            const amt = po.total_amount || po.final_amount || po.total || po.amount || 0;
            return sum + Number(amt);
          }, 0);
        const totalPurchase = legacyPurchase + supplierPayables.reduce(
          (sum, payable) => sum + Number(payable.amount || 0),
          0
        );

        // Tính tổng đã trả
        const supplierPayments = payments.filter(pay => 
          pay.supplier_id === sId || pay.supplier_code === sId || pay.supplier_uuid === sId
        );
        const totalPaid = supplierPayments.reduce((sum, pay) => sum + Number(pay.amount || pay.paid_amount || 0), 0);

        const currentDebt = totalPurchase - totalPaid;

        // Tính tuổi nợ (Giả sử hạn thanh toán là 30 ngày kể từ ngày tạo PO đã nhận)
        let overdueDays = 0;
        if (currentDebt > 0 && supplierPOs.length > 0) {
          const oldestPO = supplierPOs.reduce((oldest, current) => {
            return new Date(current.created_at) < new Date(oldest.created_at) ? current : oldest;
          });
          const today = new Date();
          const poDate = new Date(oldestPO.created_at);
          const diffTime = Math.abs(today - poDate);
          overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) - 30; // Trừ đi 30 ngày hạn mức
          if (overdueDays < 0) overdueDays = 0;
        }

        return {
          id: sId,
          name: supplier.name || supplier.supplier_name || supplier.company_name || 'Không xác định',
          phone: supplier.phone || supplier.phone_number,
          totalPurchase,
          totalPaid,
          currentDebt,
          overdueDays,
          paymentsList: supplierPayments // Lưu lại để xem lịch sử
        };
      })
      .filter(item => item.currentDebt > 0)
      .sort((a, b) => b.currentDebt - a.currentDebt);

      setDebts(calculatedDebts);
    } catch (err) {
      console.error("Lỗi tải dữ liệu công nợ:", err.message);
      setDebts([]);
      setLoadError(err.message);
      toast.error("Không thể tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebtData();
  }, []);

  // ==========================================
  // XỬ LÝ THANH TOÁN (CHỈ ADMIN)
  // ==========================================
  const handlePayment = async (e) => {
    e.preventDefault();
    toast.error('Chưa thể ghi thanh toán: cần RPC đối chiếu số dư và chống trùng trên máy chủ.');
  };

  const openHistory = (supplier) => {
    setSelectedSupplier(supplier);
    setHistoryData(supplier.paymentsList || []);
    setIsHistoryModalOpen(true);
  };

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  // ==========================================
  // TÍNH TOÁN THỐNG KÊ & BIỂU ĐỒ
  // ==========================================
  const stats = useMemo(() => {
    const totalDebt = debts.reduce((sum, item) => sum + item.currentDebt, 0);
    
    // Phân tích tuổi nợ
    let inTerm = 0, over30 = 0, over60 = 0;
    debts.forEach(d => {
      if (d.overdueDays === 0) inTerm += d.currentDebt;
      else if (d.overdueDays <= 30) over30 += d.currentDebt;
      else over60 += d.currentDebt;
    });

    return { totalDebt, suppliersCount: debts.length, inTerm, over30, over60 };
  }, [debts]);

  const agingChartData = [
    { name: 'Trong hạn', amount: stats.inTerm, color: '#10b981' }, // Xanh lá
    { name: 'Quá hạn 1-30 ngày', amount: stats.over30, color: '#f59e0b' }, // Vàng cam
    { name: 'Quá hạn >30 ngày', amount: stats.over60, color: '#ef4444' }, // Đỏ
  ];

  const filteredDebts = useMemo(() => {
    return debts.filter(d => {
      const matchSearch = d.name.toLowerCase().includes(searchTerm.toLowerCase()) || d.phone?.includes(searchTerm);
      let matchStatus = true;
      if (filterStatus === 'IN_TERM') matchStatus = d.overdueDays === 0;
      if (filterStatus === 'OVERDUE') matchStatus = d.overdueDays > 0;
      return matchSearch && matchStatus;
    });
  }, [debts, searchTerm, filterStatus]);

  const exportDebts = async () => {
    if (loading) return;
    try {
      const XLSX = await import('xlsx');
      const rows = debtExportRows(filteredDebts);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), 'Công nợ tạm tính');
      XLSX.writeFile(workbook, 'Cong_no_tam_tinh.xlsx');
    } catch (error) {
      toast.error(`Không thể xuất Excel: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <p role="alert" className="mb-4 rounded border border-amber-400 bg-amber-50 p-3 text-amber-900">Số công nợ bên dưới là số liệu tạm tính, chưa đối chiếu sổ thanh toán. Thanh toán đang khóa; không dùng số liệu này để quyết toán.</p>
      {loadError && <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">Không tải được công nợ: {loadError}</p>}
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-7 h-7 text-blue-600" /> Đối soát Công nợ
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý thanh toán và công nợ Nhà cung cấp</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportDebts} disabled={loading || Boolean(loadError)} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors disabled:opacity-50">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button onClick={fetchDebtData} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      {/* STATS CARDS & CHART */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500 flex flex-col justify-center">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TỔNG NỢ HIỆN TẠI <CreditCard className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600">{formatVND(stats.totalDebt)}</div>
          <div className="text-xs text-slate-500 mt-2">Từ {stats.suppliersCount} nhà cung cấp</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500 flex flex-col justify-center">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            NỢ QUÁ HẠN NGUY HIỂM <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{formatVND(stats.over30 + stats.over60)}</div>
          <div className="text-xs text-red-500 mt-2">Cần ưu tiên xử lý ngay</div>
        </div>

        {/* BIỂU ĐỒ TUỔI NỢ */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">Biểu đồ tuổi nợ</h3>
          <div className="h-24 w-full">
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
          <div className="flex justify-between text-[10px] text-slate-500 mt-2">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Trong hạn</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span>1-30 ngày</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>&gt;30 ngày</span>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" placeholder="Tìm tên nhà cung cấp, SĐT..." 
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select 
            value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm font-semibold"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="IN_TERM">Trong hạn</option>
            <option value="OVERDUE">Quá hạn</option>
          </select>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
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
                <tr><td colSpan="7" className="text-center py-8 text-slate-500">Không có dữ liệu nợ.</td></tr>
              ) : (
                filteredDebts.map((debt) => {
                  const paidPercent = debt.totalPurchase > 0 
                    ? Math.min(100, Math.round((debt.totalPaid / debt.totalPurchase) * 100)) 
                    : 0;

                  return (
                    <tr key={debt.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-slate-400" /> {debt.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{debt.phone || 'Chưa có SĐT'}</div>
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
                        {debt.overdueDays > 30 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-red-100 text-red-700"><AlertCircle className="w-3 h-3"/> Nợ xấu ({debt.overdueDays} ngày)</span>
                        ) : debt.overdueDays > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-amber-100 text-amber-700"><AlertCircle className="w-3 h-3"/> Quá hạn {debt.overdueDays} ngày</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 className="w-3 h-3"/> Trong hạn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openHistory(debt)} className="px-2 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors" title="Lịch sử">
                            <History className="w-4 h-4" />
                          </button>
                          
                          {/* CHỈ ADMIN MỚI THẤY NÚT TRẢ TIỀN */}
                          {isAdmin && (
                            <button
                              disabled
                              title="Chưa có RPC thanh toán an toàn"
                              className="px-3 py-1.5 text-xs font-bold text-white bg-slate-400 rounded flex items-center gap-1"
                            >
                              <CreditCard className="w-3 h-3" /> Trả tiền
                            </button>
                          )}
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
                  type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Nhập số tiền..." max={selectedSupplier.currentDebt}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none font-bold text-blue-600 text-lg" required
                />
                <p className="text-xs text-slate-500 mt-1">* Không vượt quá số tiền đang nợ.</p>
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

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsPayModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">Hủy</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm">
                  {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {isSubmitting ? 'Đang xử lý...' : 'Xác nhận Trả tiền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LỊCH SỬ THANH TOÁN */}
      {isHistoryModalOpen && selectedSupplier && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <History className="w-5 h-5 text-blue-400"/> Lịch sử thanh toán
              </h3>
              <button onClick={() => setIsHistoryModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5">
              <div className="mb-4 text-sm font-semibold text-slate-700">Nhà cung cấp: <span className="text-blue-600">{selectedSupplier.name}</span></div>
              
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2 font-semibold">Ngày trả</th>
                      <th className="px-4 py-2 font-semibold">Hình thức</th>
                      <th className="px-4 py-2 font-semibold text-right">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyData.length === 0 ? (
                      <tr><td colSpan="3" className="text-center py-6 text-slate-500">Chưa có giao dịch nào.</td></tr>
                    ) : (
                      historyData.map((pay, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 text-slate-600">{new Date(pay.payment_date || pay.created_at).toLocaleDateString('vi-VN')}</td>
                          <td className="px-4 py-2 text-slate-600">{pay.payment_method}</td>
                          <td className="px-4 py-2 text-right font-bold text-emerald-600">{formatVND(pay.amount || pay.paid_amount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}