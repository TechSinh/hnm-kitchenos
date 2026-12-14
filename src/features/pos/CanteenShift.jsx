import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Play, Square, AlertTriangle, CheckCircle, ReceiptText, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { usePosOutbox } from '../../hooks/usePosOutbox';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatMoney = (val) => `${Math.round(Number(val) || 0).toLocaleString('vi-VN')} đ`;

export default function CanteenShift() {
  const { user } = useAuth();
  const userId = user?.id;
  // Đơn tiền mặt còn nằm trong hàng đợi của máy này chưa có trong sổ: đóng ca bây giờ sẽ chốt thiếu doanh thu.
  const { pendingCount: outboxPending, needsReviewCount: outboxNeedsReview } = usePosOutbox();
  const [currentShift, setCurrentShift] = useState(null);
  const [pastShifts, setPastShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);

  const [startingCash, setStartingCash] = useState('');
  const [actualCash, setActualCash] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchShiftData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setFetchError(null);
    try {
      const { data: openData, error: openError } = await supabase
        .from('hnm_canteen_shifts')
        .select('*')
        .eq('cashier_id', userId)
        .eq('status', 'OPEN')
        .order('opening_time', { ascending: false })
        .limit(1);

      if (openError) throw openError;
      setCurrentShift(openData?.[0] || null);

      const { data: historyData, error: historyError } = await supabase
        .from('hnm_canteen_shifts')
        .select('*')
        .eq('cashier_id', userId)
        .eq('status', 'CLOSED')
        .order('closing_time', { ascending: false })
        .limit(10);

      if (historyError) throw historyError;
      setPastShifts(historyData || []);
    } catch (err) {
      setFetchError(err.message || 'Không thể tải dữ liệu ca làm việc');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      fetchShiftData();
    } else {
      setLoading(false);
    }
  }, [userId, fetchShiftData]);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    if (processing || !userId) return;
    setProcessing(true);
    try {
      const shiftCode = `CA-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;
      const openCash = Math.max(0, Number(startingCash) || 0);

      const { error } = await supabase.from('hnm_canteen_shifts').insert([
        {
          shift_code: shiftCode,
          cashier_id: userId,
          starting_cash: openCash,
          status: 'OPEN',
        },
      ]);

      if (error) throw error;
      toast.success(`Đã mở ca ${shiftCode}!`);
      setShowOpenModal(false);
      setStartingCash('');
      await fetchShiftData();
    } catch (err) {
      toast.error(`Lỗi mở ca: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    if (processing || !currentShift?.id || !user?.id) return;
    if (outboxPending > 0) {
      toast.error(
        outboxNeedsReview > 0
          ? `Còn ${outboxPending} giao dịch chưa lên máy chủ (${outboxNeedsReview} bị từ chối). Báo quản lý đối soát trước khi đóng ca.`
          : `Còn ${outboxPending} giao dịch tiền mặt chưa đồng bộ. Kết nối mạng và đồng bộ xong rồi mới đóng ca.`,
      );
      return;
    }
    setProcessing(true);
    try {
      const { data: shiftSales, error: salesError } = await supabase
        .from('sales_transactions')
        .select('amount_collected, method')
        .or(`shift_id.eq.${currentShift.id},canteen_shift_id.eq.${currentShift.id}`);

      if (salesError) throw salesError;

      let salesRows = shiftSales || [];
      if (salesRows.length === 0 && currentShift.opening_time) {
        const { data: fallbackSales, error: fallbackError } = await supabase
          .from('sales_transactions')
          .select('amount_collected, method')
          .gte('created_at', currentShift.opening_time);

        if (fallbackError) throw fallbackError;
        salesRows = fallbackSales || [];
      }

      const totalCashSales = salesRows
        .filter((tx) => !tx.method || tx.method === 'CASH')
        .reduce((sum, tx) => sum + (Number(tx.amount_collected) || 0), 0);

      const expectedCash = Number(currentShift.starting_cash || 0) + totalCashSales;
      const actual = Math.max(0, Number(actualCash) || 0);
      const variance = actual - expectedCash;

      const { error: updateShiftError } = await supabase
        .from('hnm_canteen_shifts')
        .update({
          closing_time: new Date().toISOString(),
          expected_cash: expectedCash,
          actual_cash: actual,
          variance,
          notes: shiftNotes.trim() || null,
          status: 'CLOSED',
        })
        .eq('id', currentShift.id);

      if (updateShiftError) throw updateShiftError;

      const { data: backflushRes, error: backflushError } = await supabase.rpc(
        'fn_backflush_shift_inventory',
        {
          p_shift_id: currentShift.id,
          p_created_by: user.id,
        }
      );

      if (backflushError) {
        toast.warning(`Đã đóng ca nhưng có cảnh báo cấn trừ kho FEFO: ${backflushError.message}`);
      } else {
        const count =
          backflushRes?.processed_ingredients ??
          backflushRes?.processed_items ??
          backflushRes?.count ??
          0;
        toast.success(`Đã đóng ca và tự động cấn trừ kho FEFO (${count} danh mục nguyên liệu)!`);
      }

      setCurrentShift(null);
      setShowCloseModal(false);
      setActualCash('');
      setShiftNotes('');
      await fetchShiftData();
    } catch (err) {
      toast.error(`Lỗi đóng ca: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <LoadingState rows={3} variant="card" label="Đang tải dữ liệu ca..." className="p-6" />;
  }

  if (fetchError) {
    return (
      <div className="p-6">
        <ErrorState title="Lỗi tải dữ liệu ca làm việc" message={fetchError} onRetry={fetchShiftData} />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Clock className="w-7 h-7 text-blue-600" /> Quản lý Ca làm việc POS
              </h1>
              <p className="text-slate-500 mt-1 text-sm">
                Mở ca, đối soát tiền mặt cuối ca và tự động cấn trừ kho FEFO theo định mức BOM
              </p>
            </div>

            {!currentShift && (
              <button
                type="button"
                onClick={() => setShowOpenModal(true)}
                className="min-h-11 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 flex items-center gap-2 shadow-lg shadow-blue-200 transition-all hover:-translate-y-0.5"
              >
                <Play className="w-4 h-4 fill-white" /> Mở ca mới
              </button>
            )}
          </div>

          {currentShift ? (
            <div className="bg-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Clock size={120} />
              </div>

              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                  </span>
                  <h2 className="text-lg font-bold text-emerald-400 uppercase tracking-widest">Ca đang mở</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Mã ca</p>
                    <p className="font-mono text-xl font-bold text-blue-300">{currentShift.shift_code}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Giờ mở ca</p>
                    <p className="font-bold text-lg">
                      {currentShift.opening_time
                        ? new Date(currentShift.opening_time).toLocaleTimeString('vi-VN')
                        : '-'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {currentShift.opening_time
                        ? new Date(currentShift.opening_time).toLocaleDateString('vi-VN')
                        : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm mb-1">Tiền mặt đầu ca</p>
                    <p className="font-bold text-xl text-emerald-400">
                      {formatMoney(currentShift.starting_cash)}
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-700/50 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCloseModal(true)}
                    className="max-md:min-h-11 px-6 py-2.5 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-lg shadow-rose-900/50 transition-all hover:-translate-y-0.5"
                  >
                    <Square className="w-4 h-4 fill-white" /> Kết thúc & Đóng ca
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center text-center">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <Clock size={40} className="text-slate-300" />
              </div>
              <h3 className="text-lg font-bold text-slate-700">Bạn chưa mở ca làm việc</h3>
              <p className="text-slate-500 max-w-md mt-2">
                Vui lòng bấm &ldquo;Mở ca mới&rdquo; và nhập tiền mặt đầu ca để bắt đầu bán hàng.
              </p>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-8">
            <div className="p-4 border-b bg-slate-50 flex items-center gap-2">
              <ReceiptText size={18} className="text-slate-500" />
              <h2 className="font-bold text-slate-800">Lịch sử 10 ca gần nhất</h2>
            </div>

            {pastShifts.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="Chưa có lịch sử ca"
                description="Bạn chưa hoàn thành ca làm việc nào."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-100 text-slate-600 border-b">
                    <tr>
                      <th className="p-3 font-semibold">Mã Ca / Ngày</th>
                      <th className="p-3 font-semibold text-right">Tiền Đầu Ca</th>
                      <th className="p-3 font-semibold text-right">Tiền Hệ Thống</th>
                      <th className="p-3 font-semibold text-right">Tiền Thực Đếm</th>
                      <th className="p-3 font-semibold text-center">Chênh Lệch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pastShifts.map((shift) => {
                      const diff = Number(shift.variance) || 0;
                      const hasVariance = diff !== 0;
                      return (
                        <tr key={shift.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3">
                            <div className="font-mono font-bold text-blue-700">{shift.shift_code}</div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {shift.closing_time
                                ? new Date(shift.closing_time).toLocaleString('vi-VN')
                                : '-'}
                            </div>
                          </td>
                          <td className="p-3 text-right font-semibold text-slate-600">
                            {formatMoney(shift.starting_cash)}
                          </td>
                          <td className="p-3 text-right font-semibold text-slate-600">
                            {formatMoney(shift.expected_cash)}
                          </td>
                          <td className="p-3 text-right font-bold text-slate-800">
                            {formatMoney(shift.actual_cash)}
                          </td>
                          <td className="p-3 text-center">
                            {hasVariance ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                                  diff > 0
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                <AlertTriangle size={12} /> {diff > 0 ? 'Thừa' : 'Thiếu'}{' '}
                                {formatMoney(Math.abs(diff))}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-100 text-emerald-700 text-xs font-bold">
                                <CheckCircle size={12} /> Khớp
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {showOpenModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2">
                <Play className="w-4 h-4 text-emerald-400" /> Mở ca làm việc
              </h3>
              <button type="button" onClick={() => setShowOpenModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleOpenShift} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tiền mặt đầu ca (VNĐ)
                </label>
                <input aria-label="Tiền mặt đầu ca (VNĐ)"
                  required
                  type="number"
                  min="0"
                  step="1000"
                  value={startingCash}
                  onChange={(e) => setStartingCash(e.target.value)}
                  placeholder="VD: 500000"
                  className="w-full px-4 py-3 border rounded-xl font-bold text-lg text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Nhập số tiền mặt hiện có trong két để đối soát cuối ca.
                </p>
              </div>
              <button
                type="submit"
                disabled={processing}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {processing ? 'Đang xử lý...' : 'Bắt đầu bán hàng'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showCloseModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold flex items-center gap-2">
                <Square className="w-4 h-4 text-rose-400" /> Kết thúc ca
              </h3>
              <button type="button" onClick={() => setShowCloseModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCloseShift} className="p-5 space-y-4">
              <div className="bg-amber-50 text-amber-800 p-3 rounded-lg text-sm border border-amber-200 flex items-start gap-2">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <p>
                  Hệ thống sẽ tính toán tiền mặt kỳ vọng và tự động cấn trừ kho FEFO theo định mức BOM.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tiền mặt thực tế đếm được (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input aria-label="Tiền mặt thực tế đếm được (VNĐ)"
                  required
                  type="number"
                  min="0"
                  step="1000"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  placeholder="Nhập tổng tiền mặt trong két..."
                  className="w-full px-4 py-3 border rounded-xl font-bold text-lg text-emerald-600 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Ghi chú (Nếu có chênh lệch)
                </label>
                <textarea aria-label="Ghi chú (Nếu có chênh lệch)"
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                  rows={2}
                  placeholder="Lý do thừa/thiếu tiền..."
                  className="w-full px-3 py-2 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-3 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 disabled:opacity-50 transition"
              >
                {processing ? 'Đang đối soát & trừ kho FEFO...' : 'Chốt ca & Đóng ca'}
              </button>
            </form>
          </div>
        </div>
      )}
    </ErrorBoundary>
  );
}