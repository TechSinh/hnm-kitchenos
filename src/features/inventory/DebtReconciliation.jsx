import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Banknote, FileText, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { toast } from 'sonner';

export default function DebtReconciliation() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'payables' ? 'PAYABLES' : 'SUMMARY';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [debts, setDebts] = useState({});
  const [payables, setPayables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ supplier_name: '', amount: '', notes: '' });
  const paymentRequest = useRef(null);

  const switchTab = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'PAYABLES') {
      setSearchParams({ tab: 'payables' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: pos, error: poErr }, { data: pays, error: payErr }, { data: payableRows, error: payableErr }] =
        await Promise.all([
          supabase.from('hnm_purchase_orders').select('supplier_name, total_amount'),
          supabase.from('hnm_supplier_payments').select('supplier_name, amount'),
          supabase.from('supplier_payables').select('*').order('created_at', { ascending: false }),
        ]);

      if (poErr) throw poErr;
      if (payErr) throw payErr;

      const map = {};
      (pos || []).forEach((p) => {
        if (!map[p.supplier_name]) map[p.supplier_name] = { po: 0, paid: 0 };
        map[p.supplier_name].po += Number(p.total_amount || 0);
      });
      (pays || []).forEach((p) => {
        if (!map[p.supplier_name]) map[p.supplier_name] = { po: 0, paid: 0 };
        map[p.supplier_name].paid += Number(p.amount || 0);
      });
      setDebts(map);

      if (!payableErr) {
        setPayables(payableRows || []);
      }
    } catch (err) {
      toast.error('Lỗi tải dữ liệu công nợ: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handlePayment = async () => {
    if (!form.supplier_name || !form.amount) return toast.warning('Nhập đủ NCC và số tiền!');
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return toast.warning('Số tiền thanh toán phải lớn hơn 0!');

    // Bấm lại cùng một khoản (ví dụ sau lỗi mạng) dùng lại khóa cũ để máy chủ không ghi trùng
    const signature = JSON.stringify([form.supplier_name, amount, form.notes]);
    if (paymentRequest.current?.signature !== signature) {
      paymentRequest.current = { signature, key: newIdempotencyKey() };
    }

    setLoading(true);
    try {
      const { error } = await supabase.rpc('fn_record_hnm_supplier_payment', {
        p_supplier_name: form.supplier_name,
        p_amount: amount,
        p_notes: form.notes,
        p_idempotency_key: paymentRequest.current.key,
      });
      if (error) throw error;
      paymentRequest.current = null;
      toast.success('Đã ghi nhận thanh toán!');
      setForm({ supplier_name: '', amount: '', notes: '' });
      await fetchAll();
    } catch (err) {
      toast.error(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Banknote className="text-emerald-600" /> Đối soát &amp; Công nợ Nhà cung cấp
        </h1>
        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          className="max-md:min-h-11 inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-xs mb-6">
        <button
          type="button"
          onClick={() => switchTab('SUMMARY')}
          className={`max-md:min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'SUMMARY'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Banknote className="w-4 h-4" /> Tổng hợp theo NCC
        </button>
        <button
          type="button"
          onClick={() => switchTab('PAYABLES')}
          className={`max-md:min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'PAYABLES'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" /> Phải trả theo PO ({payables.length})
        </button>
      </div>

      {activeTab === 'SUMMARY' && (
        <>
          <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
            <h2 className="font-bold mb-4">Ghi nhận Thanh toán mới</h2>
            <div className="flex flex-wrap gap-4">
              <select aria-label="Chọn giá trị lọc"
                value={form.supplier_name}
                onChange={(e) => setForm({ ...form, supplier_name: e.target.value })}
                className="flex-1 min-w-[220px] p-2 border rounded-lg"
              >
                <option value="">-- Chọn NCC --</option>
                {Object.keys(debts).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-48 p-2 border rounded-lg"
                placeholder="Số tiền (VNĐ)"
              />
              <button
                onClick={handlePayment}
                disabled={loading}
                className="max-md:min-h-11 px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                Thanh toán
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="p-4">Nhà Cung Cấp</th>
                  <th className="p-4 text-right">Tổng Tiền Mua (PO)</th>
                  <th className="p-4 text-right">Đã Thanh Toán</th>
                  <th className="p-4 text-right">Còn Nợ Lại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="text-center py-8">
                      <Loader2 className="animate-spin mx-auto" />
                    </td>
                  </tr>
                ) : Object.keys(debts).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-slate-500">
                      Chưa có dữ liệu công nợ.
                    </td>
                  </tr>
                ) : (
                  Object.entries(debts).map(([name, d]) => {
                    const no = d.po - d.paid;
                    return (
                      <tr key={name} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-800">{name}</td>
                        <td className="p-4 text-right">{d.po.toLocaleString('vi-VN')} đ</td>
                        <td className="p-4 text-right text-emerald-600">
                          {d.paid.toLocaleString('vi-VN')} đ
                        </td>
                        <td
                          className={`p-4 text-right font-black ${
                            no > 0 ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        >
                          {no.toLocaleString('vi-VN')} đ
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'PAYABLES' && (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 text-left">Mã PO</th>
                <th className="px-4 py-3 text-left">Mã NCC</th>
                <th className="px-4 py-3 text-right">Số Tiền</th>
                <th className="px-4 py-3 text-left">Trạng Thái</th>
                <th className="px-4 py-3 text-left">Trạng Thái Giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8">
                    <Loader2 className="animate-spin mx-auto" />
                  </td>
                </tr>
              ) : payables.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-slate-500">
                    Chưa có công nợ phải trả theo PO.
                  </td>
                </tr>
              ) : (
                payables.map((item) => (
                  <tr key={item.payable_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{item.po_id}</td>
                    <td className="px-4 py-3">{item.supplier_id}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {Number(item.amount || 0).toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          item.status === 'OPEN'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{item.price_check_status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
