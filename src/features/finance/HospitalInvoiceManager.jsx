// src/features/finance/HospitalInvoiceManager.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getIdempotencyKey, clearIdempotencyKey } from '../../lib/idempotencyKey';
import { Landmark, Plus, Search, CheckCircle, Clock, FileText, X, Save, Receipt, FileSpreadsheet } from 'lucide-react';
// Sửa đường dẫn lùi 3 cấp
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatVND = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(amount) || 0);

export default function HospitalInvoiceManager() {
  const now = new Date();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedMonth, setSelectedMonth] = useState(() => now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(() => now.getFullYear());
  const [generatingMonthly, setGeneratingMonthly] = useState(false);

  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [invoiceForm, setInvoiceForm] = useState({ invoice_number: '', billing_period: '', total_amount: '' });
  const [paymentForm, setPaymentForm] = useState({ amount: '', reference_number: '' });
  const paymentRequest = useRef(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const { data, error } = await supabase
        .from('hnm_hospital_invoices')
        .select('*, hnm_hospital_payments (amount)')
        .order('invoice_date', { ascending: false });

      if (error) throw new Error(error.message);

      const formatted = (data || []).map((inv) => {
        const paid = (inv.hnm_hospital_payments || []).reduce(
          (sum, p) => sum + (Number(p?.amount) || 0),
          0
        );
        const total = Number(inv.total_amount) || 0;
        return { ...inv, total_amount: total, paid_amount: paid, debt_amount: total - paid };
      });
      setInvoices(formatted);
    } catch (err) {
      setFetchError(err?.message || 'Không thể tải danh sách hóa đơn');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleGenerateMonthlyInvoice = async () => {
    setGeneratingMonthly(true);
    try {
      const { data: authData, error: authErr } = await supabase.auth.getUser();
      const currentUserId = authData?.user?.id || null;

      if (authErr || !currentUserId) {
        toast.error('Không xác định được tài khoản người dùng đang đăng nhập.');
        return;
      }

      const monthNum = Number(selectedMonth);
      const yearNum = Number(selectedYear);

      const { data, error } = await supabase.rpc('fn_generate_hospital_monthly_invoice', {
        p_month: monthNum,
        p_year: yearNum,
        p_created_by: currentUserId,
      });

      if (error) throw new Error(error.message);

      const resultMsg =
        (typeof data === 'object' && data !== null && data.message) ||
        `Đã lập bảng kê & hóa đơn B2B kỳ ${String(monthNum).padStart(2, '0')}/${yearNum}!`;

      toast.success(resultMsg);
      await fetchInvoices();
    } catch (err) {
      toast.error('Lỗi lập bảng kê & hóa đơn tháng: ' + (err?.message || 'Không xác định'));
    } finally {
      setGeneratingMonthly(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('hnm_hospital_invoices').insert([
      {
        invoice_number: invoiceForm.invoice_number,
        billing_period: invoiceForm.billing_period,
        total_amount: Number(invoiceForm.total_amount),
        invoice_date: new Date().toISOString().split('T')[0],
        status: 'SENT',
      },
    ]);

    if (error) toast.error(error.message);
    else {
      toast.success('Đã tạo hóa đơn mới!');
      setShowInvoiceModal(false);
      setInvoiceForm({ invoice_number: '', billing_period: '', total_amount: '' });
      fetchInvoices();
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    // Khoá ổn định theo nội dung: bấm lại/thử lại -> cùng khoá, server không ghi lần hai.
    const key = getIdempotencyKey(
      paymentRequest,
      `${selectedInvoice.id}|${Number(paymentForm.amount)}|${paymentForm.reference_number || ''}`
    );
    const { error } = await supabase.rpc('record_hospital_payment_v2', {
      p_invoice_id: selectedInvoice.id,
      p_amount: Number(paymentForm.amount),
      p_payment_date: new Date().toISOString().split('T')[0],
      p_method: 'TRANSFER',
      p_reference: paymentForm.reference_number,
      p_idempotency_key: key,
    });

    if (error) toast.error(error.message);
    else {
      clearIdempotencyKey(paymentRequest);
      toast.success('Đã ghi nhận thanh toán!');
      setShowPaymentModal(false);
      setPaymentForm({ amount: '', reference_number: '' });
      fetchInvoices();
    }
  };

  const normalizedSearch = String(searchTerm || '').trim().toLowerCase();
  const filteredInvoices = invoices.filter((i) => {
    if (!normalizedSearch) return true;
    const invNum = String(i.invoice_number || '').toLowerCase();
    const period = String(i.billing_period || '').toLowerCase();
    return invNum.includes(normalizedSearch) || period.includes(normalizedSearch);
  });

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Landmark className="w-7 h-7 text-blue-600" /> Quản lý Hóa đơn B2B (Bệnh viện)
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Đối soát công nợ và ghi nhận thanh toán</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <select
                aria-label="Chọn tháng"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="text-sm font-semibold text-slate-700 bg-transparent outline-none"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {String(m).padStart(2, '0')}
                  </option>
                ))}
              </select>
              <span className="text-slate-300">/</span>
              <input
                type="number"
                aria-label="Chọn năm"
                min={2020}
                max={2100}
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-20 text-sm font-semibold text-slate-700 bg-transparent outline-none"
              />
            </div>

            <button
              type="button"
              disabled={generatingMonthly}
              onClick={handleGenerateMonthlyInvoice}
              className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 shadow-sm transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              {generatingMonthly ? 'Đang lập bảng kê...' : 'Lập Bảng kê & Hóa đơn B2B Tháng'}
            </button>

            <button
              type="button"
              onClick={() => setShowInvoiceModal(true)}
              className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Tạo Hóa đơn mới
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm số hóa đơn, kỳ..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {fetchError ? (
          <ErrorState
            title="Không thể tải danh sách hóa đơn"
            message={fetchError}
            onRetry={fetchInvoices}
            className="bg-white rounded-xl border-slate-200 shadow-sm"
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Số Hóa Đơn / Kỳ</th>
                  <th className="px-4 py-3 font-semibold">Ngày xuất</th>
                  <th className="px-4 py-3 font-semibold text-right">Tổng tiền</th>
                  <th className="px-4 py-3 font-semibold text-right">Đã thu</th>
                  <th className="px-4 py-3 font-semibold text-right">Còn nợ</th>
                  <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="p-8">
                      <LoadingState rows={5} variant="row" label="Đang tải danh sách hóa đơn..." />
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-12">
                      <EmptyState
                        icon={Receipt}
                        title="Chưa có hóa đơn nào"
                        description={
                          searchTerm
                            ? 'Không tìm thấy hóa đơn phù hợp.'
                            : "Bấm 'Lập Bảng kê & Hóa đơn B2B Tháng' hoặc 'Tạo Hóa đơn mới' để bắt đầu."
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{inv.invoice_number}</div>
                        <div className="text-xs text-blue-600 font-semibold">Kỳ: {inv.billing_period}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {inv.invoice_date ? new Date(inv.invoice_date).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {formatVND(inv.total_amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                        {formatVND(inv.paid_amount)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600">
                        {formatVND(inv.debt_amount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {inv.status === 'PAID' && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700">
                            <CheckCircle size={14} /> Đã thu đủ
                          </span>
                        )}
                        {inv.status === 'PARTIAL' && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700">
                            <Clock size={14} /> Thu 1 phần
                          </span>
                        )}
                        {inv.status === 'SENT' && (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-2 py-1 text-xs font-bold text-rose-700">
                            <FileText size={14} /> Chưa thanh toán
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {inv.status !== 'PAID' && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInvoice(inv);
                              setPaymentForm({ amount: inv.debt_amount, reference_number: '' });
                              setShowPaymentModal(true);
                            }}
                            className="max-md:min-h-11 px-3 py-1.5 bg-blue-50 text-blue-600 font-semibold rounded-lg hover:bg-blue-100 transition"
                          >
                            Thu tiền
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {showInvoiceModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-slate-900 px-4 py-3 flex justify-between text-white">
                <h3 className="font-bold">Tạo Hóa đơn mới</h3>
                <button type="button" onClick={() => setShowInvoiceModal(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleCreateInvoice} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Số hóa đơn</label>
                  <input aria-label="Số hóa đơn"
                    required
                    type="text"
                    className="w-full px-3 py-2 border rounded-lg"
                    value={invoiceForm.invoice_number}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_number: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Kỳ thanh toán</label>
                  <input aria-label="Kỳ thanh toán"
                    required
                    type="text"
                    className="w-full px-3 py-2 border rounded-lg"
                    value={invoiceForm.billing_period}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, billing_period: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tổng tiền (VNĐ)</label>
                  <input aria-label="Tổng tiền (VNĐ)"
                    required
                    type="number"
                    className="w-full px-3 py-2 border rounded-lg font-bold text-blue-600"
                    value={invoiceForm.total_amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, total_amount: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="max-md:min-h-11 w-full py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 flex justify-center items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Hóa Đơn
                </button>
              </form>
            </div>
          </div>
        )}

        {showPaymentModal && selectedInvoice && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-slate-900 px-4 py-3 flex justify-between text-white">
                <h3 className="font-bold">Thu tiền: {selectedInvoice.invoice_number}</h3>
                <button type="button" onClick={() => setShowPaymentModal(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handlePayment} className="p-5 space-y-4">
                <div className="bg-rose-50 text-rose-700 p-3 rounded-lg text-sm mb-4">
                  Số tiền còn nợ: <strong>{formatVND(selectedInvoice.debt_amount)}</strong>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Số tiền thu (VNĐ)</label>
                  <input aria-label="Số tiền thu (VNĐ)"
                    required
                    type="number"
                    className="w-full px-3 py-2 border rounded-lg font-bold text-emerald-600"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Mã giao dịch ngân hàng (UNC)</label>
                  <input aria-label="Mã giao dịch ngân hàng (UNC)"
                    type="text"
                    className="w-full px-3 py-2 border rounded-lg"
                    value={paymentForm.reference_number}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  className="max-md:min-h-11 w-full py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 flex justify-center items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" /> Xác nhận Thu tiền
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}