import { useState, useRef, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { requirePosDevice } from './posDevice.mjs';
import { enqueuePosTransaction } from '../../services/posOutbox';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { useConfirm } from '../../components/ui/ConfirmDialog';
import { readMenuCache, writeMenuCache, posCatalogCacheKey } from './posMenuCache';
import { usePOSShortcuts } from '../../hooks/usePOSShortcuts';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { toast } from 'sonner';
import {
  ShoppingCart,
  Search,
  Trash2,
  CreditCard,
  Banknote,
  X,
  CheckCircle2,
  Plus,
  Minus,
  Coffee,
  Utensils,
  Printer,
  PauseCircle,
  Leaf,
  Stethoscope,
  QrCode,
  Volume2,
} from 'lucide-react';
import { generateVietQrUrl, getBankConfig } from '../../lib/vietqr';
import { posAudio } from '../../lib/posAudio';
import { printReceipt } from '../../lib/receiptPrinter';

const DRINK_KEYWORDS = [
  'nước',
  'cà phê',
  'cafe',
  'coffee',
  'trà',
  'sinh tố',
  'sữa',
  'đá',
  'chanh',
  'coca',
  'pepsi',
  'sting',
  'redbull',
  'aquafina',
  'trà sữa',
  'cacao',
];
const TEABREAK_KEYWORDS = ['teabreak', 'tea break', 'bánh', 'hoa quả', 'trái cây', 'tiệc trà', 'hội nghị', 'suất họp'];
const VEGAN_KEYWORDS = ['chay', 'vegan', 'đậu phụ', 'nấm', 'rau củ'];
const DOCTOR_KEYWORDS = ['yb', 'y bác sĩ', 'bác sĩ', 'phòng ăn', 'vip', 'cán bộ'];

const hasKeyword = (text, keywords) => keywords.some((kw) => text.includes(kw));

/**
 * @param {{ floor?: number, isBeverage?: boolean, isTeaBreak?: boolean, isVegan?: boolean, isDoctorRoom?: boolean }} props
 */
export default function Floor2POSScreen({
  floor = 2,
  isBeverage = false,
  isTeaBreak = false,
  isVegan = false,
  isDoctorRoom = false,
}) {
  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountReceived, setAmountReceived] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [showAllDishes, setShowAllDishes] = useState(false);
  const checkoutRequest = useRef(null);
  const { pendingCount, needsReviewCount, syncError, syncing, flush, requeueReview } = usePosOutbox();
  const online = useOnlineStatus();
  useEffect(() => {
    if (!online) setPaymentMethod('CASH');
  }, [online]);

  // Xác định cấu hình quầy
  const stationConfig = useMemo(() => {
    if (isBeverage) {
      return {
        key: 'beverage',
        title: `QUẦY NƯỚC TẦNG ${floor}`,
        location: `Tầng ${floor} - Quầy nước`,
        customerType: 'RETAIL',
        searchPlaceholder: 'Tìm tên đồ uống (F2)...',
        Icon: Coffee,
        theme: {
          primaryBg: 'bg-amber-600',
          primaryHover: 'hover:bg-amber-700',
          textColor: 'text-amber-600',
          borderHover: 'hover:border-amber-400',
          shadow: 'shadow-amber-200',
          bgLight: 'bg-amber-50',
          borderLight: 'border-amber-600',
          headerBg: 'bg-amber-50',
          headerBorder: 'border-amber-500',
          headerText: 'text-amber-800',
        },
      };
    }
    if (isTeaBreak) {
      return {
        key: 'teabreak',
        title: `POS TEABREAK TẦNG ${floor}`,
        location: `Tầng ${floor} - TeaBreak`,
        customerType: 'TEABREAK_YB',
        searchPlaceholder: 'Tìm bánh, trái cây, suất TeaBreak (F2)...',
        Icon: Coffee,
        theme: {
          primaryBg: 'bg-rose-600',
          primaryHover: 'hover:bg-rose-700',
          textColor: 'text-rose-600',
          borderHover: 'hover:border-rose-400',
          shadow: 'shadow-rose-200',
          bgLight: 'bg-rose-50',
          borderLight: 'border-rose-600',
          headerBg: 'bg-rose-50',
          headerBorder: 'border-rose-500',
          headerText: 'text-rose-800',
        },
      };
    }
    if (isVegan) {
      return {
        key: 'vegan',
        title: `POS TỔ CHAY TẦNG ${floor}`,
        location: `Tầng ${floor} - Tổ Chay`,
        customerType: 'VEGAN',
        searchPlaceholder: 'Tìm cơm chay, phở chay, cháo chay (F2)...',
        Icon: Leaf,
        theme: {
          primaryBg: 'bg-emerald-600',
          primaryHover: 'hover:bg-emerald-700',
          textColor: 'text-emerald-600',
          borderHover: 'hover:border-emerald-400',
          shadow: 'shadow-emerald-200',
          bgLight: 'bg-emerald-50',
          borderLight: 'border-emerald-600',
          headerBg: 'bg-emerald-50',
          headerBorder: 'border-emerald-500',
          headerText: 'text-emerald-800',
        },
      };
    }
    if (isDoctorRoom) {
      return {
        key: 'doctor',
        title: `POS PHÒNG ĂN Y BÁC SĨ TẦNG ${floor}`,
        location: `Tầng ${floor} - Phòng ăn YB`,
        customerType: 'DOCTOR_YB',
        searchPlaceholder: 'Tìm suất ăn Y Bác sĩ (F2)...',
        Icon: Stethoscope,
        theme: {
          primaryBg: 'bg-indigo-600',
          primaryHover: 'hover:bg-indigo-700',
          textColor: 'text-indigo-600',
          borderHover: 'hover:border-indigo-400',
          shadow: 'shadow-indigo-200',
          bgLight: 'bg-indigo-50',
          borderLight: 'border-indigo-600',
          headerBg: 'bg-indigo-50',
          headerBorder: 'border-indigo-500',
          headerText: 'text-indigo-800',
        },
      };
    }
    return {
      key: `canteen-${floor}`,
      title: `CĂNG TIN TẦNG ${floor}`,
      location: `Tầng ${floor} - Căng tin`,
      customerType: 'RETAIL',
      searchPlaceholder: 'Tìm tên món ăn (F2)...',
      Icon: Utensils,
      theme: {
        primaryBg: 'bg-blue-600',
        primaryHover: 'hover:bg-blue-700',
        textColor: 'text-blue-600',
        borderHover: 'hover:border-blue-400',
        shadow: 'shadow-blue-200',
        bgLight: 'bg-blue-50',
        borderLight: 'border-blue-600',
        headerBg: 'bg-blue-50',
        headerBorder: 'border-blue-500',
        headerText: 'text-blue-800',
      },
    };
  }, [floor, isBeverage, isTeaBreak, isVegan, isDoctorRoom]);

  // Món đã lưu trên máy hiện ngay (kể cả mất mạng); bản mới tải ở nền rồi thay vào.
  const dishCacheKey = posCatalogCacheKey(`dishes:${stationConfig.key}`);
  const dishCache = useMemo(() => readMenuCache(undefined, dishCacheKey), [dishCacheKey]);
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['pos-dishes', stationConfig.key],
    initialData: dishCache?.items,
    initialDataUpdatedAt: dishCache?.savedAt,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dishes')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('dish_name');
      if (error) throw error;
      const mapped = (data || []).map((dish) => ({
        product_id: dish.dish_id || dish.id,
        product_name: dish.dish_name || dish.name || 'Món ăn',
        selling_price: Number(dish.standard_price ?? dish.selling_price ?? 0),
        category: dish.category || '',
      }));
      writeMenuCache(mapped, undefined, undefined, dishCacheKey);
      return mapped;
    },
  });

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.product_id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product_id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId) =>
    setCart((prev) => prev.filter((item) => item.product_id !== productId));

  const { confirm, confirmDialog } = useConfirm();
  const clearCart = async () => {
    if (cart.length === 0) return;
    const ok = await confirm({
      title: 'Xóa toàn bộ giỏ hàng?',
      description: `${cart.length} dòng hàng sẽ bị bỏ.`,
      confirmLabel: 'Xóa giỏ',
      tone: 'danger',
    });
    if (ok) setCart([]);
  };

  const totalAmount = cart.reduce(
    (sum, item) => sum + Number(item.selling_price) * item.quantity,
    0
  );
  const cartItemsCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const changeAmount = Math.max(0, Number(amountReceived) - totalAmount);

  // QR động: sinh 1 lần khi giỏ đổi (không gọi Date.now trong render -> tránh đổi mã liên tục)
  const [qrTransferUrl, setQrTransferUrl] = useState('');
  useEffect(() => {
    setQrTransferUrl(generateVietQrUrl(totalAmount, `HNM T${floor} ${Date.now().toString().slice(-4)}`));
  }, [totalAmount, floor]);

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    let list = products.filter((p) =>
      p.product_name.toLowerCase().includes(keyword) ||
      p.category.toLowerCase().includes(keyword)
    );

    if (!showAllDishes) {
      const matchStation = list.filter((p) => {
        const hay = `${p.product_name} ${p.category}`.toLowerCase();
        if (isBeverage) return hasKeyword(hay, DRINK_KEYWORDS) || hay.includes('beverage');
        if (isTeaBreak) return hasKeyword(hay, TEABREAK_KEYWORDS);
        if (isVegan) return hasKeyword(hay, VEGAN_KEYWORDS);
        if (isDoctorRoom) return hasKeyword(hay, DOCTOR_KEYWORDS) || !hasKeyword(hay, DRINK_KEYWORDS);
        return !hasKeyword(hay, DRINK_KEYWORDS) && !hasKeyword(hay, VEGAN_KEYWORDS);
      });
      if (matchStation.length > 0 || keyword) {
        list = matchStation;
      }
    }

    if (selectedCategory !== 'ALL') {
      list = list.filter((p) => (p.category || 'Món khác') === selectedCategory);
    }

    return list;
  }, [products, searchTerm, showAllDishes, selectedCategory, isBeverage, isTeaBreak, isVegan, isDoctorRoom]);

  const categories = useMemo(() => {
    const cats = new Set();
    products.forEach((p) => {
      if (p.category && p.category.trim()) {
        cats.add(p.category.trim());
      }
    });
    return Array.from(cats);
  }, [products]);

  const handleCheckout = async () => {
    if (cart.length === 0) return toast.error('Giỏ hàng đang trống!');

    setIsProcessing(true);
    let request = null;
    let idempotencyKey = '';
    let originUserId = '';

    try {
      const device = requirePosDevice(localStorage, floor);
      request = {
        p_catalog_source: 'DISH',
        p_items: cart.map((item) => ({ item_id: item.product_id, quantity: item.quantity })),
        p_method: paymentMethod,
        p_amount_collected: Number(amountReceived) || Number(totalAmount),
        p_customer_type: stationConfig.customerType,
        p_floor: floor,
        p_location: stationConfig.location,
        p_device_id: device.id,
        p_device_secret: device.secret,
      };
      const signature = JSON.stringify(request);
      if (!checkoutRequest.current || checkoutRequest.current.signature !== signature) {
        checkoutRequest.current = { signature, key: newIdempotencyKey() };
      }
      idempotencyKey = checkoutRequest.current.key;

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user.id) throw new Error('Phiên đăng nhập không hợp lệ.');
      originUserId = session.user.id;

      if (!navigator.onLine) {
        if (request.p_method !== 'CASH') {
          throw new Error('Chuyển khoản cần kết nối. Chỉ tiền mặt được lưu ngoại tuyến.');
        }
        await enqueuePosTransaction(request, idempotencyKey, originUserId);
        toast.warning('Đã lưu giao dịch tiền mặt chờ đồng bộ.');
        checkoutRequest.current = null;
        setCart([]);
        setIsCheckoutOpen(false);
        setAmountReceived('');
        return;
      }

      const { error } = await supabase.rpc('fn_create_pos_transaction_device', {
        ...request,
        p_origin_user_id: originUserId,
        p_idempotency_key: idempotencyKey,
      });
      if (error) throw new Error(error.message);

      toast.success('Thanh toán thành công!');
      posAudio.speakSuccess(Number(totalAmount));
      checkoutRequest.current = null;
      setCart([]);
      setIsCheckoutOpen(false);
      setAmountReceived('');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const transportFailure =
        !navigator.onLine ||
        err instanceof TypeError ||
        /failed to fetch|network error/i.test(message);
      if (request?.p_method === 'CASH' && idempotencyKey && originUserId && transportFailure) {
        try {
          await enqueuePosTransaction(request, idempotencyKey, originUserId);
          toast.warning('Mất kết nối. Đã lưu giao dịch chờ đồng bộ.');
          checkoutRequest.current = null;
          setCart([]);
          setIsCheckoutOpen(false);
          setAmountReceived('');
          return;
        } catch (queueError) {
          toast.error(`Lỗi lưu ngoại tuyến: ${queueError.message}`);
          return;
        }
      }
      toast.error(message || 'Lỗi kết nối Database');
    } finally {
      setIsProcessing(false);
    }
  };

  const { searchRef } = usePOSShortcuts({
    onCheckout: () => {
      if (cart.length > 0) setIsCheckoutOpen(true);
    },
    onClearCart: clearCart,
  });

  const { theme, Icon: StationIcon } = stationConfig;

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] bg-slate-100 overflow-hidden font-sans relative">
      {confirmDialog}
      {/* NÚT XEM GIỎ HÀNG NỔI TRÊN MOBILE */}
      <div className="md:hidden fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={() => setIsMobileCartOpen(true)}
          className={`flex items-center gap-2.5 ${theme.primaryBg} hover:opacity-90 text-white px-5 py-3.5 rounded-full shadow-2xl font-black text-sm active:scale-95 transition`}
        >
          <ShoppingCart size={20} />
          <span>Giỏ hàng ({cartItemsCount})</span>
          <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
            {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
          </span>
        </button>
      </div>

      {/* CỘT TRÁI: LƯỚI SẢN PHẨM */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-200 min-w-0 shadow-[4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10">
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

        <div
          className={`px-4 py-3 border-b-2 ${theme.headerBorder} ${theme.headerBg} flex justify-between items-center shrink-0 gap-2`}
        >
          <h1 className={`text-xl font-black flex items-center gap-2 ${theme.headerText}`}>
            <StationIcon />
            {stationConfig.title}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                posAudio.speakSuccess(50000);
                toast.success('Đang phát âm thanh Ting Ting và giọng đọc trợ lý ảo!');
              }}
              title="Thử âm thanh loa thông báo thanh toán"
              aria-label="Thử âm thanh loa thông báo" className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition active:scale-95"
            >
              <Volume2 size={15} />
              <span className="hidden sm:inline">Thử loa Ting-ting</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAllDishes((v) => !v)}
              className={`max-md:min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                showAllDishes
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {showAllDishes ? 'Đang hiện tất cả món' : 'Hiện tất cả món'}
            </button>
            <div className="hidden xl:flex text-xs font-bold text-slate-500 bg-white/70 px-3 py-1.5 rounded-lg border">
              F2: Tìm | F9: Thanh toán | Esc: Xóa
            </div>
          </div>
        </div>

        <div className="p-3 border-b bg-white shrink-0 space-y-2.5">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={22}
            />
            <input
              ref={searchRef}
              type="text"
              placeholder={stationConfig.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-12 pr-4 py-2.5 text-base border-2 border-slate-200 rounded-xl focus:outline-none focus:${theme.borderLight} transition-shadow bg-slate-50/50`}
            />
          </div>

          {/* Thanh phân nhóm danh mục trực quan chuẩn F&B Nahan */}
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                  selectedCategory === 'ALL'
                    ? `${theme.primaryBg} text-white shadow-sm shadow-blue-200`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? `${theme.primaryBg} text-white shadow-sm shadow-blue-200 font-black`
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 pb-20 md:pb-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 pb-20 md:pb-4">
              {filteredProducts.map((product) => {
                const inCart = cart.find((i) => i.product_id === product.product_id);
                return (
                  <button
                    key={product.product_id}
                    onClick={() => addToCart(product)}
                    className={`relative flex flex-col text-left bg-white border-2 rounded-2xl p-3.5 transition-all h-36 justify-between select-none active:scale-[0.98] ${
                      inCart
                        ? `${theme.borderLight} ring-2 ring-blue-100 shadow-md bg-blue-50/20`
                        : `border-slate-200/90 ${theme.borderHover} hover:shadow-md hover:border-slate-300`
                    }`}
                  >
                    {inCart && (
                      <span className={`absolute -top-2 -right-2 ${theme.primaryBg} text-white font-black text-xs w-6 h-6 rounded-full flex items-center justify-center shadow-md animate-scaleIn`}>
                        {inCart.quantity}
                      </span>
                    )}
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm sm:text-base line-clamp-2 leading-tight">
                        {product.product_name}
                      </h3>
                      {product.category && (
                        <span className="inline-block text-xs uppercase font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md mt-1.5 truncate max-w-full">
                          {product.category}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between pt-1 border-t border-slate-100/80">
                      <p className={`font-black text-base sm:text-lg ${theme.textColor}`}>
                        {new Intl.NumberFormat('vi-VN').format(product.selling_price)} đ
                      </p>
                      <span className="text-xs font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200/60">
                        + Chọn
                      </span>
                    </div>
                  </button>
                );
              })}
              {filteredProducts.length === 0 && !isLoading && (
                <div className="col-span-full flex flex-col items-center justify-center text-slate-400 py-10 h-full">
                  <Utensils size={48} className="mb-4 opacity-20" />
                  <p className="text-lg font-medium">Không tìm thấy món nào phù hợp.</p>
                  {!showAllDishes && (
                    <button
                      type="button"
                      onClick={() => setShowAllDishes(true)}
                      className="mt-3 min-h-11 px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-bold"
                    >
                      Hiển thị toàn bộ danh mục món
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG (RESPONSIVE DRAWER TRÊN MOBILE, CỘT CỐ ĐỊNH TRÊN DESKTOP) */}
      <div
        className={`${
          isMobileCartOpen
            ? 'fixed inset-0 z-50 flex flex-col bg-white'
            : 'hidden md:flex md:w-[400px] flex-col bg-white shrink-0 border-l border-slate-200'
        }`}
      >
        <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center shrink-0">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShoppingCart size={22} /> Giỏ hàng
          </h2>
          <div className="flex items-center gap-2">
            <span className={`${theme.primaryBg} text-white px-3 py-1 rounded-full text-xs font-bold`}>
              {cart.reduce((sum, i) => sum + i.quantity, 0)} món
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
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart size={64} className="mb-4 opacity-20" />
              <p>Chưa có món nào</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product_id}
                className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm"
              >
                <div className="flex-1 min-w-0 pr-2">
                  <p className="font-bold text-slate-800 text-sm truncate">{item.product_name}</p>
                  <p className={`font-bold text-sm mt-1 ${theme.textColor}`}>
                    {new Intl.NumberFormat('vi-VN').format(item.selling_price)} đ
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Giảm ${item.product_name}`}
                      onClick={() => updateQuantity(item.product_id, -1)}
                      className="px-2 h-11 w-11 rounded-l-lg"
                    >
                      <Minus size={16} />
                    </Button>
                    <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Tăng ${item.product_name}`}
                      onClick={() => updateQuantity(item.product_id, 1)}
                      className="px-2 h-11 w-11 rounded-r-lg"
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Xóa ${item.product_name} khỏi giỏ`}
                    onClick={() => removeFromCart(item.product_id)}
                    className="text-red-500 hover:bg-red-50 px-2 h-11 w-11"
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t bg-white shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.05)] shrink-0 space-y-3">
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
                  storeName: stationConfig.title,
                  locationName: stationConfig.location,
                  items: cart,
                  totalAmount,
                  paymentMethod,
                  amountReceived: Number(amountReceived) || totalAmount,
                  changeAmount,
                  paperWidth: '80mm',
                });
              }}
            >
              <Printer size={16} className="mr-1" /> In bill 80mm
            </Button>
            <Button
              variant="secondary"
              className="px-2"
              title="In bill khổ nhỏ 58mm"
              disabled={cart.length === 0}
              onClick={() => {
                printReceipt({
                  storeName: stationConfig.title,
                  locationName: stationConfig.location,
                  items: cart,
                  totalAmount,
                  paymentMethod,
                  amountReceived: Number(amountReceived) || totalAmount,
                  changeAmount,
                  paperWidth: '58mm',
                });
              }}
            >
              58mm
            </Button>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-bold text-lg">Tổng cộng:</span>
            <span className={`text-3xl font-black ${theme.textColor}`}>
              {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
            </span>
          </div>

          <button
            onClick={() => {
              setIsMobileCartOpen(false);
              setIsCheckoutOpen(true);
            }}
            disabled={cart.length === 0}
            className={`w-full text-white py-4 rounded-xl font-black text-lg disabled:opacity-50 shadow-lg flex items-center justify-center gap-2 ${theme.primaryBg} ${theme.primaryHover} ${theme.shadow} transition-transform hover:-translate-y-0.5`}
          >
            <CreditCard size={24} /> THANH TOÁN (F9)
          </button>
        </div>
      </div>

      {/* MODAL THANH TOÁN HIỆN ĐẠI F&B */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-slate-950/75 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[92vh]">
            {/* Header Modal */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-4 flex justify-between items-center text-white border-b border-slate-700/50">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl ${theme.bgLight} ${theme.textColor} flex items-center justify-center border border-white/20`}>
                  <CreditCard size={18} />
                </div>
                <div>
                  <h2 className="font-bold text-base leading-tight">Thanh toán ({stationConfig.location})</h2>
                  <p className="text-xs text-slate-400 font-medium">HNM KitchenOS</p>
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
              <div className="bg-gradient-to-br from-slate-50 via-indigo-50/30 to-slate-50 border border-indigo-100/80 rounded-2xl p-4 text-center shadow-inner">
                <span className="inline-block text-xs font-black tracking-widest uppercase text-slate-500 bg-slate-200/60 px-3 py-0.5 rounded-full mb-1">
                  Số tiền cần thu
                </span>
                <div className={`text-4xl font-black ${theme.textColor} tracking-tight`}>
                  {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
                </div>
              </div>

              {/* Chọn phương thức thanh toán kiểu Tab Card */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-3.5 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === 'CASH'
                      ? `${theme.borderLight} ${theme.bgLight} ${theme.textColor} shadow-sm font-bold scale-[1.01]`
                      : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <Banknote size={26} className={paymentMethod === 'CASH' ? theme.textColor : 'text-slate-400'} />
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
                    <QrCode size={12} /> Tự động điền số tiền {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
                  </div>

                  <div className="p-2.5 bg-white rounded-2xl shadow-md border border-slate-200">
                    <img
                      src={qrTransferUrl || undefined}
                      alt="VietQR Chuyển khoản"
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
                      className="w-full text-center text-3xl font-black py-3.5 border-2 border-slate-300 rounded-2xl focus:border-slate-600 focus:ring-4 focus:ring-slate-100 outline-none text-slate-900 transition"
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
                      onClick={() => setAmountReceived(String(totalAmount))}
                      className="max-md:min-h-11 col-span-2 py-2.5 bg-slate-200 hover:bg-slate-300 rounded-xl text-xs font-black text-slate-800 transition active:scale-95"
                    >
                      Vừa đủ tiền
                    </button>
                  </div>

                  {/* Tiền thừa */}
                  <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-2xl flex justify-between items-center">
                    <span className="font-bold text-emerald-800 text-sm">Tiền thừa trả khách:</span>
                    <span className="font-black text-2xl text-emerald-600">
                      {new Intl.NumberFormat('vi-VN').format(changeAmount)} đ
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal: Nút Hoàn Tất */}
            <div className="p-4 bg-slate-50 border-t border-slate-100">
              <Button
                type="button"
                onClick={handleCheckout}
                isLoading={isProcessing}
                disabled={paymentMethod === 'CASH' && Number(amountReceived) < totalAmount}
                className="w-full py-4 text-lg rounded-2xl font-black bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-lg shadow-emerald-200/60 transition flex items-center justify-center gap-2"
              >
                {!isProcessing && <CheckCircle2 size={22} />}
                XÁC NHẬN HOÀN TẤT
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}