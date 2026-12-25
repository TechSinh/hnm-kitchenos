import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, FileText, Loader2, PackagePlus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { executeReceipt, recoverReceipt } from './receiptRecovery.mjs';

export default function IngredientReceiptManager() {
  const { user } = useAuth();
  return <IngredientReceiptPanel key={user?.id || 'anonymous'} userId={user?.id} />;
}

function IngredientReceiptPanel({ userId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'history' ? 'RECEIPT_HISTORY' : 'RECEIPT_FORM'
  );
  const [receipts, setReceipts] = useState([]);
  const [loadingReceipts, setLoadingReceipts] = useState(false);

  const useSafeReceipt = import.meta.env.VITE_ATOMIC_INGREDIENT_RECEIPT === 'true';
  const storageKey = userId ? `hnm.ingredient-receipt.pending.${userId}` : '';
  const [recovery] = useState(() => {
    if (!storageKey) return { request: null, error: '' };
    try {
      return { request: recoverReceipt(sessionStorage, storageKey), error: '' };
    } catch (error) {
      return { request: null, error: `Không khôi phục được yêu cầu nhập kho: ${error.message}` };
    }
  });
  const [pending, setPending] = useState(recovery.request);
  const [storageError, setStorageError] = useState(recovery.error);
  const inFlight = useRef(false);
  const [ingredients, setIngredients] = useState([]);
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    ingredientId: '',
    batchCode: '',
    quantity: '',
    expiryDate: '',
    unitCost: '',
  });

  const fetchIngredients = async () => {
    setLoading(true);
    // 🟢 SỬA TÊN BẢNG THÀNH hnm_ingredients VÀ MAP LẠI CỘT
    const { data, error } = await supabase
      .from('hnm_ingredients')
      .select('ingredient_id, item_name, unit, stock_quantity, standard_price')
      .order('item_name');

    if (error) {
      toast.error(`Không tải được danh mục nguyên liệu: ${error.message}`);
    } else {
      setIngredients(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const fetchReceipts = useCallback(async () => {
    setLoadingReceipts(true);
    const { data, error } = await supabase
      .from('hnm_purchase_receipts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) {
      toast.error(`Không tải được lịch sử phiếu nhận hàng: ${error.message}`);
    } else {
      setReceipts(data || []);
    }
    setLoadingReceipts(false);
  }, []);

  useEffect(() => {
    if (activeTab === 'RECEIPT_HISTORY') {
      fetchReceipts();
    }
  }, [activeTab, fetchReceipts]);

  const switchTab = (nextTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'RECEIPT_HISTORY') {
      setSearchParams({ tab: 'history' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const submitSafeReceipt = async (request, isRetry) => {
    if (inFlight.current || storageError || !storageKey) return;
    inFlight.current = true;
    setSubmitting(true);
    setPending(request);
    try {
      await executeReceipt({
        storage: sessionStorage, storageKey, request, isRetry,
        send: async (saved) => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session?.user?.id !== userId) throw new Error('Tài khoản đã thay đổi; đăng nhập lại đúng tài khoản.');
          
          // 🟢 GỌI HÀM RPC MỚI
          return supabase.rpc('fn_receive_ingredient_batch_v2', {
            p_idempotency_key: saved.key,
            p_ingredient_id: saved.ingredientId,
            p_batch_code: saved.batchCode,
            p_quantity: saved.quantity,
            p_expiry_date: saved.expiryDate,
            p_unit_cost: saved.unitCost,
            p_received_at: saved.receivedAt,
          });
        },
      });
      setPending(null);
      setForm({ ingredientId: '', batchCode: '', quantity: '', expiryDate: '', unitCost: '' });
      toast.success('Đã nhập kho và cập nhật tồn nguyên liệu.');
      await fetchIngredients();
    } catch (error) {
      try {
        setPending(recoverReceipt(sessionStorage, storageKey));
      } catch (storageFailure) {
        setStorageError(`Không đọc được yêu cầu nhập kho đang chờ: ${storageFailure.message}`);
      }
      toast.error(`Không xác nhận được nhập kho: ${error.message || 'Lỗi không xác định'}. Kiểm tra yêu cầu đang chờ trước khi tiếp tục.`);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const quantity = Number(form.quantity);
    const unitCost = Number(form.unitCost || 0);
    if (!form.ingredientId || !Number.isFinite(quantity) || quantity <= 0
      || !Number.isFinite(unitCost) || unitCost < 0 || !form.expiryDate || !form.batchCode.trim()) {
      toast.error('Chọn nguyên liệu, nhập số lô, số lượng và hạn sử dụng');
      return;
    }
    if (!useSafeReceipt && (pending || storageError)) {
      toast.error('Có yêu cầu nhập kho chưa đối soát; không dùng luồng nhập cũ.');
      return;
    }
    if (useSafeReceipt) {
      if (pending || storageError || !storageKey || inFlight.current) {
        toast.error('Cần xử lý yêu cầu nhập kho đang chờ hoặc lỗi lưu trữ.');
        return;
      }
      await submitSafeReceipt({
        key: crypto.randomUUID(), ingredientId: form.ingredientId,
        batchCode: form.batchCode.trim(), quantity,
        expiryDate: form.expiryDate, unitCost, receivedAt: new Date().toISOString(),
      }, false);
      return;
    }

    // Luồng dự phòng nếu không dùng SafeReceipt
    setSubmitting(true);
    const { error } = await supabase.rpc('fn_receive_ingredient_batch_v2', {
      p_idempotency_key: crypto.randomUUID(),
      p_ingredient_id: form.ingredientId,
      p_batch_code: form.batchCode.trim(),
      p_quantity: quantity,
      p_expiry_date: form.expiryDate,
      p_unit_cost: unitCost,
      p_received_at: new Date().toISOString(),
    });

    if (error) {
      toast.error(`Không nhập kho được: ${error.message}`);
    } else {
      toast.success('Đã nhập kho và cập nhật tồn nguyên liệu');
      setForm({ ingredientId: '', batchCode: '', quantity: '', expiryDate: '', unitCost: '' });
      await fetchIngredients();
    }
    setSubmitting(false);
  };

  const selectedIngredient = ingredients.find(
    (ingredient) => ingredient.ingredient_id === form.ingredientId,
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <PackagePlus className="h-7 w-7 text-[#0284C7]" />
            Nhập kho nguyên liệu
          </h1>
          <p className="mt-1 text-sm text-slate-500">Nhận hàng theo lô và cập nhật tồn kho Hầm B1</p>
        </div>
        <button
          type="button"
          onClick={activeTab === 'RECEIPT_HISTORY' ? fetchReceipts : fetchIngredients}
          className="max-md:min-h-11 flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
        >
          <RefreshCw className="h-4 w-4" /> Làm mới
        </button>
      </div>

      <div className="mx-auto mb-5 flex max-w-4xl gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs w-fit">
        <button
          type="button"
          onClick={() => switchTab('RECEIPT_FORM')}
          className={`max-md:min-h-11 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            activeTab === 'RECEIPT_FORM'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <PackagePlus className="h-4 w-4" /> Lập phiếu nhập kho
        </button>
        <button
          type="button"
          onClick={() => switchTab('RECEIPT_HISTORY')}
          className={`max-md:min-h-11 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            activeTab === 'RECEIPT_HISTORY'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="h-4 w-4" /> Lịch sử Phiếu nhận hàng
        </button>
      </div>

      {activeTab === 'RECEIPT_HISTORY' ? (
        <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 text-left">Mã Phiếu</th>
                <th className="px-4 py-3 text-left">Mã NCC</th>
                <th className="px-4 py-3 text-right">Tổng Tiền</th>
                <th className="px-4 py-3 text-left">Ngày Nhận</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingReceipts ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-500" />
                  </td>
                </tr>
              ) : receipts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Chưa có phiếu nhận hàng nào.
                  </td>
                </tr>
              ) : (
                receipts.map((item) => (
                  <tr key={item.receipt_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{item.receipt_code}</td>
                    <td className="px-4 py-3">{item.supplier_id}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {item.total_amount != null
                        ? `${Number(item.total_amount).toLocaleString('vi-VN')} đ`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">{item.receipt_date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
      <>
      {(pending || storageError || (useSafeReceipt && !storageKey)) && (
        <div role="alert" className="mx-auto mb-4 max-w-4xl rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          {storageError || (!storageKey ? 'Không xác định được tài khoản.' : 'Yêu cầu nhập kho chưa được xác nhận. Gửi lại cùng yêu cầu trước khi tạo phiếu khác.')}
          <p>Yêu cầu chỉ được lưu trong tab này; nếu đóng tab hoặc đổi thiết bị cần đối soát trước khi nhập lại.</p>
          {pending && !storageError && useSafeReceipt && (
            <button type="button" disabled={submitting} onClick={() => submitSafeReceipt(pending, true)}
              className="max-md:min-h-11 mt-2 rounded-lg border border-amber-700 bg-white px-3 py-2 font-bold disabled:opacity-50">
              Gửi lại yêu cầu đang chờ
            </button>
          )}
          {pending && !useSafeReceipt && <p>Chế độ nhập có chống trùng đang tắt; cần bật lại để gửi đúng yêu cầu hoặc đối soát với quản trị viên.</p>}
        </div>
      )}
      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between rounded-t-xl bg-slate-800 px-6 py-4 font-bold text-white">
          <div className="flex items-center gap-2">
            <ArrowDownToLine className="h-5 w-5" /> Phiếu nhập nguyên liệu
          </div>
          {/* Badge phân luồng dốc hầm B1 theo SOP QT.39.HNM */}
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 font-black">
              🟡 Ô Vàng (05h-07h): Tươi sống
            </span>
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400 text-emerald-950 font-black">
              🟢 Ô Xanh (07h30-08h30): Đồ khô/Bao bì
            </span>
          </div>
        </div>
        <fieldset disabled={Boolean(pending || storageError || (useSafeReceipt && (!storageKey || submitting)))} className="grid gap-5 p-6 md:grid-cols-2">
          <label className="md:col-span-2 text-sm font-bold text-slate-700">
            Nguyên liệu
            <input
              type="search"
              value={ingredientSearch}
              onChange={(event) => setIngredientSearch(event.target.value)}
              placeholder="Tìm theo tên hoặc mã nguyên liệu"
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            />
            <select aria-label="Chọn giá trị lọc"
              required
              value={form.ingredientId}
              onChange={(event) => setForm({ ...form, ingredientId: event.target.value })}
              disabled={loading}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            >
              <option value="">-- Chọn nguyên liệu --</option>
              {ingredients.filter((ingredient) => ingredient.ingredient_id === form.ingredientId || `${ingredient.item_name || ''} ${ingredient.ingredient_id}`.toLocaleLowerCase('vi-VN').includes(ingredientSearch.trim().toLocaleLowerCase('vi-VN'))).map((ingredient) => (
                <option key={ingredient.ingredient_id} value={ingredient.ingredient_id}>
                  {ingredient.item_name || 'Chưa có tên'} · {ingredient.unit || 'Chưa có đơn vị'} · Mã: {ingredient.ingredient_id}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-bold text-slate-700">
            Số lô nhà cung cấp
            <input
              required
              value={form.batchCode}
              onChange={(event) => setForm({ ...form, batchCode: event.target.value })}
              placeholder="Không có số lô thì ghi ngày nhận, vd NHAN-2512"
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </label>
          <label className="text-sm font-bold text-slate-700">
            Số lượng
            <input
              required
              type="number"
              min="0.001"
              step="0.001"
              value={form.quantity}
              onChange={(event) => setForm({ ...form, quantity: event.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </label>
          <label className="text-sm font-bold text-slate-700">
            Hạn sử dụng
            <input aria-label="Chọn ngày"
              required
              type="date"
              value={form.expiryDate}
              onChange={(event) => setForm({ ...form, expiryDate: event.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </label>
          <label className="text-sm font-bold text-slate-700">
            Giá nhập / đơn vị (đ)
            <input
              type="number"
              min="0"
              step="any"
              value={form.unitCost}
              onChange={(event) => setForm({ ...form, unitCost: event.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </label>
        </fieldset>
        <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4">
          <div className="text-sm text-slate-500">
            {loading
              ? 'Đang tải danh mục...'
              : selectedIngredient
                ? `Tồn hiện tại: ${selectedIngredient.stock_quantity || 0} ${selectedIngredient.unit || 'đơn vị'}`
                : `${ingredients.length} nguyên liệu`}
          </div>
          <button
            disabled={submitting || loading || Boolean(pending || storageError || (useSafeReceipt && !storageKey))}
            className="flex items-center gap-2 rounded-lg bg-[#0284C7] px-6 py-3 font-bold text-white disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Xác nhận nhập kho
          </button>
        </div>
      </form>
      </>
      )}
    </div>
  );
}