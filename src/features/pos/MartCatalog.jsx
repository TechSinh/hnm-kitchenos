import React, { useState, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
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
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { toast } from 'sonner';
import { usePOSShortcuts } from '../../hooks/usePOSShortcuts';
import { Button } from '../../components/ui/Button';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function MartCatalog() {
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountReceived, setAmountReceived] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);
  const checkoutRequest = useRef(null);

  // 1. Lấy danh mục chuẩn từ bảng hnm_products (đồng bộ 100% với ProductManager)
  const {
    data: products = [],
    isLoading,
    error: productsError,
    refetch,
  } = useQuery({
    queryKey: ['pos-mart-hnm-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hnm_products')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('product_name');
      if (error) throw error;
      return (data || []).map((p) => ({
        id: p.id,
        name: p.product_name || 'Sản phẩm',
        sku: p.product_code || '---',
        price: Number(p.selling_price || 0),
        stock_quantity: Number(p.stock_quantity || 0),
        unit: p.unit || 'Cái',
        category: p.category || 'Khác',
      }));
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

  const clearCart = () => {
    if (cart.length > 0 && window.confirm('Xóa toàn bộ giỏ hàng?')) {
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

  const openCheckout = () => {
    if (cart.length === 0) return toast.warning('Giỏ hàng trống!');
    setCheckoutError(null);
    setAmountReceived(String(cartTotal));
    setIsCheckoutOpen(true);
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

    try {
      const itemsPayload = cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      }));
      const signature = JSON.stringify({ paymentMethod, collected, itemsPayload });
      if (!checkoutRequest.current || checkoutRequest.current.signature !== signature) {
        checkoutRequest.current = { signature, key: newIdempotencyKey() };
      }

      const { data, error } = await supabase.rpc('fn_checkout_mart_pos', {
        p_idempotency_key: checkoutRequest.current.key,
        p_method: paymentMethod,
        p_amount_collected: collected,
        p_items: itemsPayload,
      });

      if (error) throw new Error(error.message);

      const finalTotal = Number(data?.total_gross_amount ?? cartTotal);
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
      <div className="flex h-[calc(100vh-64px)] bg-slate-100 overflow-hidden font-sans">
        {/* CỘT TRÁI: SẢN PHẨM */}
        <div className="flex-1 flex flex-col h-full bg-white shadow-[4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10">
          <div className="p-4 border-b flex items-center justify-between gap-4 bg-white shrink-0">
            <div className="relative flex-1 max-w-xl">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={20}
              />
              <input
                ref={searchRef}
                type="text"
                placeholder="Tìm tên sản phẩm, mã vạch SKU (Nhấn F2)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
              />
            </div>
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
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className={`bg-white p-3 rounded-xl border transition-all cursor-pointer flex flex-col h-full hover:shadow-md ${
                      product.stock_quantity <= 0
                        ? 'opacity-50 grayscale cursor-not-allowed border-slate-200'
                        : 'border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <div className="aspect-square bg-slate-100 rounded-lg mb-3 flex items-center justify-center text-slate-300">
                      <ShoppingCart size={32} />
                    </div>
                    <h3 className="font-bold text-slate-800 text-sm line-clamp-2 mb-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 mb-2 font-mono">Mã: {product.sku}</p>
                    <div className="mt-auto flex justify-between items-end">
                      <div>
                        <p className="text-blue-600 font-bold">{formatMoney(product.price)}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Tồn: {product.stock_quantity} {product.unit}
                        </p>
                      </div>
                      <Button variant="primary" size="sm" className="rounded-lg p-2 h-auto">
                        <Plus size={16} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: GIỎ HÀNG */}
        <div className="w-[400px] bg-white flex flex-col h-full shrink-0">
          <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2 font-bold text-lg">
              <ShoppingCart size={20} /> Giỏ hàng T1
            </div>
            <span className="bg-blue-500 text-white font-bold px-3 py-1 rounded-full text-sm">
              {cartItemsCount} món
            </span>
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
                onClick={() => toast.info('Đang gửi lệnh in...')}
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

        {/* MODAL THANH TOÁN */}
        {isCheckoutOpen && (
          <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-fadeIn">
              <div className="bg-slate-800 p-5 flex justify-between items-center text-white">
                <h2 className="font-bold text-xl flex items-center gap-2">
                  <CreditCard size={24} /> Thanh toán Siêu thị T1
                </h2>
                <Button
                  variant="ghost"
                  className="text-white hover:bg-slate-700 p-2 h-auto"
                  onClick={() => setIsCheckoutOpen(false)}
                >
                  <X size={24} />
                </Button>
              </div>

              <div className="p-6">
                <div className="text-center mb-6">
                  <p className="text-slate-500 font-bold text-sm mb-1 uppercase tracking-wider">
                    Cần thu
                  </p>
                  <p className="text-5xl font-black text-blue-600">{formatMoney(cartTotal)}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CASH')}
                    className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition ${
                      paymentMethod === 'CASH'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <Banknote size={32} />
                    <span className="font-bold text-lg">Tiền mặt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QR_TRANSFER')}
                    className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition ${
                      paymentMethod === 'QR_TRANSFER'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <CreditCard size={32} />
                    <span className="font-bold text-lg">Chuyển khoản</span>
                  </button>
                </div>

                {paymentMethod === 'CASH' && (
                  <>
                    <div className="mb-4">
                      <label className="block text-sm font-bold text-slate-500 uppercase mb-2">
                        Khách đưa
                      </label>
                      <input
                        type="number"
                        value={amountReceived}
                        onChange={(e) => setAmountReceived(e.target.value)}
                        className="w-full text-center text-4xl font-black px-4 py-4 border-2 border-slate-300 rounded-2xl focus:border-blue-600 outline-none text-slate-800"
                        placeholder="0"
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-2 mb-6">
                      {[20000, 50000, 100000, 200000].map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setAmountReceived(String(amount))}
                          className="py-3 bg-slate-100 rounded-xl text-base font-bold text-slate-700 hover:bg-slate-200 transition"
                        >
                          {amount / 1000}K
                        </button>
                      ))}
                    </div>

                    <div className="bg-emerald-50 border-2 border-emerald-200 p-4 rounded-2xl mb-6 flex justify-between items-center">
                      <span className="font-bold text-emerald-800 text-lg">Tiền thừa:</span>
                      <span className="font-black text-3xl text-emerald-600">
                        {formatMoney(changeAmount)}
                      </span>
                    </div>
                  </>
                )}

                {checkoutError && (
                  <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-semibold">
                    {checkoutError}
                  </div>
                )}

                <Button
                  onClick={handleCheckout}
                  isLoading={isCheckingOut}
                  disabled={paymentMethod === 'CASH' && (Number(amountReceived) || 0) < cartTotal}
                  className="w-full py-5 text-xl rounded-2xl font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200"
                >
                  {!isCheckingOut && <CheckCircle2 size={24} className="mr-2" />} HOÀN TẤT
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}