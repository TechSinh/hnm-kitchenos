import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Printer,
  PauseCircle,
  AlertTriangle,
  CheckCircle2,
  X,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { generateVietQrUrl, getBankConfig } from '../../lib/vietqr';
import { posAudio } from '../../lib/posAudio';
import { printReceipt } from '../../lib/receiptPrinter';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { toast } from 'sonner';
import { usePOSShortcuts } from '../../hooks/usePOSShortcuts';
import { Button } from '../../components/ui/Button';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import { enqueueMartCheckout } from '../../services/posOutbox';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { useConfirm } from '../../components/ui/ConfirmDialog';
import { readMenuCache, writeMenuCache, posCatalogCacheKey } from './posMenuCache';

const MART_CACHE_KEY = posCatalogCacheKey('mart-products');

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function MartCatalog() {
  const { pendingCount, needsReviewCount, syncError, syncing, flush, requeueReview } = usePosOutbox();
  const online = useOnlineStatus();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  useEffect(() => {
    if (!online) setPaymentMethod('CASH');
  }, [online]);
  const [amountReceived, setAmountReceived] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);
  const checkoutRequest = useRef(null);

  // Danh mục đã lưu trên máy hiện ngay, kể cả khi mất mạng.
  const martCache = useMemo(() => readMenuCache(undefined, MART_CACHE_KEY), []);
  // 1. Lấy danh mục chuẩn từ bảng hnm_products (đồng bộ 100% với ProductManager)
  const {
    data: products = [],
    isLoading,
    error: productsError,
    refetch,
  } = useQuery({
    queryKey: ['pos-mart-hnm-products'],
    initialData: martCache?.items,
    initialDataUpdatedAt: martCache?.savedAt,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hnm_products')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('product_name');
      if (error) throw error;
      const mapped = (data || []).map((p) => ({
        id: p.id,
        name: p.product_name || 'Sản phẩm',
        sku: p.product_code || '---',
        price: Number(p.selling_price || 0),
        stock_quantity: Number(p.stock_quantity || 0),
        unit: p.unit || 'Cái',
        category: p.category || 'Khác',
      }));
      writeMenuCache(mapped, undefined, undefined, MART_CACHE_KEY);
      return mapped;
    },
  });

  // 2. Logic Giỏ hàng
  const addToCart = (product) => {
    setCheckoutError(null);
    if (product.stock_quantity <= 0) {
      return toast.warning('Sản phẩm này đã hết hàng!');
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          toast.warning(`Chỉ còn ${product.stock_quantity} ${product.unit} trong kho!`);
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCheckoutError(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === productId);
      if (!existing) return prev;
      if (existing.quantity === 1) return prev.filter((item) => item.product.id !== productId);
      return prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item
      );
    });
  };

  const { confirm, confirmDialog } = useConfirm();
  const clearCart = async () => {
    if (cart.length === 0) return;
    const ok = await confirm({
      title: 'Xóa toàn bộ giỏ hàng?',
      description: `${cart.length} dòng hàng sẽ bị bỏ.`,
      confirmLabel: 'Xóa giỏ',
      tone: 'danger',
    });
    if (ok) {
      setCart([]);
      setCheckoutError(null);
      checkoutRequest.current = null;
    }
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );
  const cartItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const changeAmount = Math.max(0, (Number(amountReceived) || 0) - cartTotal);

  // QR động: sinh 1 lần khi giỏ đổi (không gọi Date.now trong render -> tránh đổi mã liên tục)
  const [qrTransferUrl, setQrTransferUrl] = useState('');
  useEffect(() => {
    setQrTransferUrl(generateVietQrUrl(cartTotal, `HNM T1 ${Date.now().toString().slice(-4)}`));
  }, [cartTotal]);

  const openCheckout = () => {
    if (cart.length === 0) return toast.warning('Giỏ hàng trống!');
    setCheckoutError(null);
    setAmountReceived(String(cartTotal));
    setIsMobileCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // Lưu đơn tiền mặt vào hàng đợi IndexedDB, trừ tồn trên bản lưu của máy để không bán lố, rồi dọn giỏ.
  const queueOffline = async (request, key, userId, message) => {
    await enqueueMartCheckout(request, key, userId);
    const sold = new Map(request.p_items.map((i) => [i.product_id, i.quantity]));
    const next = (queryClient.getQueryData(['pos-mart-hnm-products']) || products).map((p) =>
      sold.has(p.id) ? { ...p, stock_quantity: Math.max(0, p.stock_quantity - sold.get(p.id)) } : p
    );
    queryClient.setQueryData(['pos-mart-hnm-products'], next);
    writeMenuCache(next, undefined, undefined, MART_CACHE_KEY);
    toast.warning(message);
    checkoutRequest.current = null;
    setCart([]);
    setIsCheckoutOpen(false);
    setAmountReceived('');
  };

  // 3. Thanh toán nguyên tử qua RPC fn_checkout_mart_pos (chống trùng + khóa dòng kho)
  const handleCheckout = async () => {
    if (cart.length === 0) return toast.warning('Giỏ hàng trống!');
    const collected =
      paymentMethod === 'CASH' ? Number(amountReceived || 0) : cartTotal;
    if (paymentMethod === 'CASH' && collected < cartTotal) {
      return toast.warning('Số tiền khách đưa chưa đủ!');
    }

    setIsCheckingOut(true);
    setCheckoutError(null);

    let request = null;
    let idempotencyKey = '';
    let originUserId = '';
    try {
      const itemsPayload = cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      }));
      const signature = JSON.stringify({ paymentMethod, collected, itemsPayload });
      if (!checkoutRequest.current || checkoutRequest.current.signature !== signature) {
        checkoutRequest.current = { signature, key: newIdempotencyKey() };
      }

      idempotencyKey = checkoutRequest.current.key;
      request = { p_method: paymentMethod, p_amount_collected: collected, p_items: itemsPayload };

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user?.id) throw new Error('Phiên đăng nhập không hợp lệ.');
      originUserId = session.user.id;

      if (!navigator.onLine) {
        if (paymentMethod !== 'CASH') {
          throw new Error('Chuyển khoản cần kết nối. Chỉ tiền mặt được lưu ngoại tuyến.');
        }
        await queueOffline(request, idempotencyKey, originUserId, 'Đã lưu giao dịch tiền mặt chờ đồng bộ.');
        return;
      }

      const { data, error } = await supabase.rpc('fn_checkout_mart_pos', {
        p_idempotency_key: idempotencyKey,
        ...request,
      });

      if (error) throw new Error(error.message);

      const finalTotal = Number(data?.total_gross_amount ?? cartTotal);
      posAudio.speakSuccess(finalTotal);
      toast.success(
        `Thanh toán thành công (${data?.transaction_code || 'POS-T1'}): ${formatMoney(finalTotal)}`
      );
      checkoutRequest.current = null;
      setCart([]);
      setIsCheckoutOpen(false);
      setAmountReceived('');
      refetch();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const transportFailure =
        !navigator.onLine || err instanceof TypeError || /failed to fetch|network error/i.test(msg);
      if (request?.p_method === 'CASH' && idempotencyKey && originUserId && transportFailure) {
        try {
          await queueOffline(request, idempotencyKey, originUserId, 'Mất kết nối. Đã lưu giao dịch chờ đồng bộ.');
        } catch (queueError) {
          const queueMsg = queueError instanceof Error ? queueError.message : String(queueError);
          setCheckoutError(queueMsg);
          toast.error('Lỗi lưu ngoại tuyến: ' + queueMsg);
        }
        return;
      }
      setCheckoutError(msg);
      toast.error('Lỗi thanh toán: ' + msg);
    } finally {
      setIsCheckingOut(false);
    }
  };

  const { searchRef } = usePOSShortcuts({
    onCheckout: openCheckout,
    onClearCart: clearCart,
  });

  const filteredProducts = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    if (!kw) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(kw) ||
        p.sku.toLowerCase().includes(kw) ||
        p.category.toLowerCase().includes(kw)
    );
  }, [products, searchTerm]);

  return (
    <ErrorBoundary>
      <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] bg-slate-100 overflow-hidden font-sans relative">
        {confirmDialog}
        {/* NÚT XEM GIỎ HÀNG NỔI TRÊN MOBILE */}
        <div className="md:hidden fixed bottom-4 right-4 z-40">
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(true)}
            className="flex items-center gap-2.5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3.5 rounded-full shadow-2xl font-black text-sm active:scale-95 transition"
          >
            <ShoppingCart size={20} />
            <span>Giỏ hàng ({cartItemsCount})</span>
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
              {formatMoney(cartTotal)}
            </span>
          </button>
        </div>

        {/* CỘT TRÁI: SẢN PHẨM */}
        <div className="flex-1 flex flex-col h-full bg-white shadow-[4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10 min-w-0">
          <div className="px-4 pt-3">
            <PosOutboxStatus
              pendingCount={pendingCount}
              needsReviewCount={needsReviewCount}
              syncError={syncError}
              syncing={syncing}
              onSync={() => void flush()}
              onRequeueReview={() => void requeueReview()}
            />
          </div>

          <div className="p-3 sm:p-4 border-b flex items-center justify-between gap-3 bg-white shrink-0">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                ref={searchRef}
                type="text"
                placeholder="Tìm sản phẩm, SKU (F2)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm transition-shadow"
              />
            </div>
            {/* Nút xem giỏ nhanh trên thanh tìm kiếm mobile */}
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(true)}
              className="md:hidden flex min-h-11 items-center gap-1.5 px-3 py-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 shrink-0"
            >
              <ShoppingCart size={16} />
              <span>{cartItemsCount} món</span>
            </button>
            <div className="hidden md:flex text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border">
              POS SIÊU THỊ T1 · F2: Tìm | F9: Thanh toán | Esc: Xóa
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
            {productsError ? (
              <div className="h-full flex items-center justify-center">
                <ErrorState
                  title="Không thể tải danh mục sản phẩm"
                  message={productsError.message}
                  onRetry={refetch}
                  className="max-w-md w-full"
                />
              </div>
            ) : isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                <LoadingState
                  rows={10}
                  variant="card"
                  label="Đang tải sản phẩm..."
                  className="col-span-full grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
                />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <EmptyState
                  icon={ShoppingCart}
                  title="Không tìm thấy sản phẩm"
                  description={
                    searchTerm
                      ? 'Không có sản phẩm nào khớp với từ khóa tìm kiếm.'
                      : 'Chưa có sản phẩm trong mục Hàng hóa Siêu thị (hnm_products). Hãy vào menu "Hàng hóa Siêu thị" để thêm hoặc Import.'
                  }
                  size="lg"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 pb-20 md:pb-4">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className={`bg-white p-2.5 sm:p-3 rounded-2xl border transition-all cursor-pointer flex flex-col h-full hover:shadow-md active:scale-95 ${
                      product.stock_quantity <= 0
                        ? 'opacity-50 grayscale cursor-not-allowed border-slate-200'
                        : 'border-slate-200 hover:border-blue-400 shadow-sm'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 rounded-xl mb-2 flex items-center justify-center text-slate-400">
                      <ShoppingCart size={24} />
                    </div>
                    <h3 className="font-bold text-slate-800 text-xs sm:text-sm line-clamp-2 mb-1 leading-tight">
                      {product.name}
                    </h3>
                    <p className="text-xs sm:text-xs text-slate-400 mb-1.5 font-mono truncate">Mã: {product.sku}</p>
                    <div className="mt-auto flex justify-between items-end gap-1">
                      <div className="min-w-0">
                        <p className="text-blue-600 font-black text-xs sm:text-sm truncate">{formatMoney(product.price)}</p>
                        <p className="text-xs text-slate-400 truncate">
                          Tồn: {product.stock_quantity} {product.unit}
                        </p>
                      </div>
                      <Button variant="primary" size="sm" className="rounded-xl p-1.5 sm:p-2 h-auto shrink-0 shadow-sm shadow-blue-200">
                        <Plus size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: GIỎ HÀNG (RESPONSIVE DRAWER TRÊN MOBILE, CỘT CỐ ĐỊNH TRÊN DESKTOP) */}
        <div
          className={`${
            isMobileCartOpen
              ? 'fixed inset-0 z-50 flex flex-col bg-white'
              : 'hidden md:flex md:w-[400px] bg-white flex flex-col h-full shrink-0 border-l border-slate-200'
          }`}
        >
          <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2 font-bold text-lg">
              <ShoppingCart size={20} /> Giỏ hàng T1
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-500 text-white font-bold px-3 py-1 rounded-full text-xs">
                {cartItemsCount} món
              </span>
              {isMobileCartOpen && (
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="max-md:min-h-11 max-md:min-w-11 p-1.5 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition md:hidden"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {cart.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title="Giỏ hàng trống"
                description="Vui lòng chọn sản phẩm từ danh mục bên trái."
                size="lg"
                className="h-full"
              />
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-white p-3 rounded-xl border shadow-sm flex flex-col gap-2 transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{item.product.name}</h4>
                      <p className="text-xs text-slate-500">
                        {formatMoney(item.product.price)} / {item.product.unit}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setCart((prev) => prev.filter((x) => x.product.id !== item.product.id))
                      }
                      className="text-red-400 hover:text-red-600 h-auto p-1"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <div className="flex items-center gap-3 bg-slate-100 rounded-lg p-1 border">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.product.id)}
                        className="h-6 w-6 p-0"
                      >
                        <Minus size={14} />
                      </Button>
                      <span className="font-bold text-sm w-6 text-center">{item.quantity}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => addToCart(item.product)}
                        className="h-6 w-6 p-0"
                      >
                        <Plus size={14} />
                      </Button>
                    </div>
                    <p className="font-bold text-blue-600">
                      {formatMoney(item.product.price * item.quantity)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t bg-white shrink-0 space-y-3">
            {checkoutError && (
              <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm font-semibold flex items-start gap-2">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div>{checkoutError}</div>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => toast.info('Đã tạm giữ hóa đơn!')}
              >
                <PauseCircle size={16} className="mr-1" /> Tạm giữ
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                disabled={cart.length === 0}
                onClick={() => {
                  printReceipt({
                    storeName: 'SIÊU THỊ TIỆN ÍCH TẦNG 1',
                    locationName: 'Tầng 1 - Bệnh viện Bạch Mai CS2',
                    items: cart,
                    totalAmount: cartTotal,
                    paymentMethod,
                    amountReceived: Number(amountReceived) || cartTotal,
                    changeAmount,
                  });
                }}
              >
                <Printer size={16} className="mr-1" /> In bill
              </Button>
            </div>

            <div className="flex justify-between items-end">
              <span className="text-slate-500 font-semibold">Tổng cộng:</span>
              <span className="text-3xl font-bold text-blue-600">{formatMoney(cartTotal)}</span>
            </div>
            <Button
              onClick={openCheckout}
              disabled={cart.length === 0}
              className="w-full py-4 text-lg rounded-xl shadow-lg"
            >
              <CreditCard className="mr-2" size={24} /> THANH TOÁN (F9)
            </Button>
          </div>
        </div>

        {/* MODAL THANH TOÁN HIỆN ĐẠI F&B */}
        {isCheckoutOpen && (
          <div className="fixed inset-0 bg-slate-950/75 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-md animate-fadeIn">
            <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[92vh]">
              {/* Header Modal */}
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4 flex justify-between items-center text-white border-b border-slate-700/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-400/30">
                    <CreditCard size={18} />
                  </div>
                  <div>
                    <h2 className="font-bold text-base leading-tight">Thanh toán Siêu thị T1</h2>
                    <p className="text-xs text-slate-400 font-medium">Bán lẻ & Tiện ích HNM</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 flex items-center justify-center transition"
                  onClick={() => setIsCheckoutOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body Modal */}
              <div className="p-5 overflow-y-auto space-y-4">
                {/* Khối Cần Thu To Rõ Chuẩn F&B */}
                <div className="bg-gradient-to-br from-blue-50 via-indigo-50/40 to-slate-50 border border-blue-100/80 rounded-2xl p-4 text-center shadow-inner">
                  <span className="inline-block text-xs font-black tracking-widest uppercase text-blue-600/80 bg-blue-100/60 px-3 py-0.5 rounded-full mb-1">
                    Số tiền cần thu
                  </span>
                  <div className="text-4xl font-black text-blue-700 tracking-tight">
                    {formatMoney(cartTotal)}
                  </div>
                </div>

                {/* Chọn phương thức thanh toán kiểu Tab Card */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`p-3.5 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'CASH'
                        ? 'border-blue-600 bg-blue-50/70 text-blue-700 shadow-sm shadow-blue-100 font-bold scale-[1.01]'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <Banknote size={26} className={paymentMethod === 'CASH' ? 'text-blue-600' : 'text-slate-400'} />
                    <span className="text-sm font-bold">Tiền mặt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QR_TRANSFER')}
                  disabled={!online}
                  title={online ? undefined : 'Chuyển khoản cần kết nối mạng. Đang offline chỉ nhận tiền mặt.'}
                  style={online ? undefined : { opacity: 0.4, cursor: 'not-allowed' }}
                    className={`p-3.5 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                      paymentMethod === 'QR_TRANSFER'
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 shadow-sm shadow-indigo-100 font-bold scale-[1.01]'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <QrCode size={26} className={paymentMethod === 'QR_TRANSFER' ? 'text-indigo-600' : 'text-slate-400'} />
                    <span className="text-sm font-bold">VietQR Động</span>
                  </button>
                </div>

                {/* Nội dung tương ứng với Phương thức */}
                {paymentMethod === 'QR_TRANSFER' ? (
                  <div className="flex flex-col items-center p-4 bg-slate-50 border border-slate-200 rounded-2xl animate-fadeIn">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 mb-2">
                      <Sparkles size={12} /> Tự động điền số tiền {formatMoney(cartTotal)}
                    </div>
                    
                    <div className="p-2.5 bg-white rounded-2xl shadow-md border border-slate-200">
                      <img
                        src={qrTransferUrl || undefined}
                        alt="Mã QR thanh toán Napas247"
                        className="w-52 h-52 object-contain rounded-xl"
                        loading="eager"
                      />
                    </div>

                    <div className="mt-3 text-center">
                      <p className="text-xs font-bold text-slate-800">{getBankConfig().accountName}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        STK: <span className="font-bold text-slate-700">{getBankConfig().accountNo}</span> ({getBankConfig().bankId})
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 animate-fadeIn">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Khách đưa (VNĐ)
                      </label>
                      <input aria-label="Khách đưa (VNĐ)"
                        type="number"
                        value={amountReceived}
                        onChange={(e) => setAmountReceived(e.target.value)}
                        className="w-full text-center text-3xl font-black py-3.5 border-2 border-slate-300 rounded-2xl focus:border-blue-600 focus:ring-4 focus:ring-blue-100 outline-none text-slate-900 transition"
                        placeholder="0"
                        autoFocus
                      />
                    </div>

                    {/* Phím số nhanh */}
                    <div className="grid grid-cols-4 gap-2">
                      {[10000, 20000, 50000, 100000, 200000, 500000].map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setAmountReceived(String(amount))}
                          className="max-md:min-h-11 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition active:scale-95"
                        >
                          {amount >= 1000 ? `${amount / 1000}K` : amount}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setAmountReceived(String(cartTotal))}
                        className="max-md:min-h-11 col-span-2 py-2.5 bg-blue-100 hover:bg-blue-200 rounded-xl text-xs font-black text-blue-700 transition active:scale-95"
                      >
                        Vừa đủ tiền
                      </button>
                    </div>

                    {/* Tiền thừa */}
                    <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-2xl flex justify-between items-center">
                      <span className="font-bold text-emerald-800 text-sm">Tiền thừa trả khách:</span>
                      <span className="font-black text-2xl text-emerald-600">
                        {formatMoney(changeAmount)}
                      </span>
                    </div>
                  </div>
                )}

                {checkoutError && (
                  <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold">
                    {checkoutError}
                  </div>
                )}
              </div>

              {/* Footer Modal: Nút Hoàn Tất */}
              <div className="p-4 bg-slate-50 border-t border-slate-100">
                <Button
                  type="button"
                  onClick={handleCheckout}
                  isLoading={isCheckingOut}
                  disabled={paymentMethod === 'CASH' && Number(amountReceived) < cartTotal}
                  className="w-full py-4 text-lg rounded-2xl font-black bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-lg shadow-emerald-200/60 transition flex items-center justify-center gap-2"
                >
                  {!isCheckingOut && <CheckCircle2 size={22} />}
                  XÁC NHẬN HOÀN TẤT
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}