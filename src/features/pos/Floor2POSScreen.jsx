import { useState, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { requirePosDevice } from './posDevice.mjs';
import { enqueuePosTransaction } from '../../services/posOutbox';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { usePOSShortcuts } from '../../hooks/usePOSShortcuts';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { toast } from 'sonner';
import { ShoppingCart, Search, Trash2, CreditCard, Banknote, X, CheckCircle2, Plus, Minus, Coffee, Utensils, Printer, PauseCircle } from 'lucide-react';

/**
 * @param {{ floor?: number, isBeverage?: boolean, isTeaBreak?: boolean, isVegan?: boolean, isDoctorRoom?: boolean }} props
 */
export default function Floor2POSScreen({ floor = 2, isBeverage = false }) {  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [customerType] = useState('RETAIL');
  const [amountReceived, setAmountReceived] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const checkoutRequest = useRef(null);
  const { pendingCount, syncError, syncing, flush } = usePosOutbox();

  // 🟢 1. REACT QUERY: LẤY DANH SÁCH MÓN ĂN
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['pos-dishes', isBeverage],
    queryFn: async () => {
      if (isMockDataEnabled) return [];
      const { data, error } = await supabase.from('dishes').select('*').eq('status', 'ACTIVE').order('dish_name');
      if (error) throw error;
      return (data || []).map(dish => ({
        product_id: dish.dish_id || dish.id,
        product_name: dish.dish_name || dish.name || 'Món ăn',
        selling_price: Number(dish.standard_price ?? dish.selling_price ?? 0),
        category: dish.category || ''
      }));
    },
    enabled: !isMockDataEnabled,
  });

  // Logic giỏ hàng
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.product_id);
      if (existing) return prev.map(item => item.product_id === product.product_id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.product_id === productId) return { ...item, quantity: Math.max(0, item.quantity + delta) };
      return item;
    }).filter(item => item.quantity > 0));
  };

  const removeFromCart = (productId) => setCart(prev => prev.filter(item => item.product_id !== productId));
  const clearCart = () => { if (cart.length > 0 && window.confirm("Xóa toàn bộ giỏ hàng?")) setCart([]); };

  const totalAmount = cart.reduce((sum, item) => sum + (Number(item.selling_price) * item.quantity), 0);
  const changeAmount = Math.max(0, Number(amountReceived) - totalAmount);

  // 🟢 Bộ lọc thông minh
  const filteredProducts = useMemo(() => {
    let result = products.filter(p => p.product_name.toLowerCase().includes(searchTerm.trim().toLowerCase()));
    const drinkKeywords = ['nước', 'cà phê', 'cafe', 'coffee', 'trà', 'sinh tố', 'sữa', 'đá', 'chanh', 'coca', 'pepsi', 'sting', 'redbull', 'aquafina', 'trà sữa', 'cacao'];
    const isDrink = (name, category) => {
        const n = (name || '').toLowerCase();
        const c = (category || '').toLowerCase();
        return drinkKeywords.some(keyword => n.includes(keyword)) || c.includes('beverage') || c.includes('nước') || c.includes('cafe') || c.includes('trà');
    };
    if (isBeverage) result = result.filter(p => isDrink(p.product_name, p.category));
    else result = result.filter(p => !isDrink(p.product_name, p.category));
    return result;
  }, [products, searchTerm, isBeverage]);

  // Thanh toán (Giữ nguyên logic outbox/offline của bạn)
  const handleCheckout = async () => {
    if (isMockDataEnabled) return toast.error('POS chưa hỗ trợ thanh toán trong Mock Data.');
    if (cart.length === 0) return toast.error('Giỏ hàng đang trống!');

    setIsProcessing(true);
    let request = null;
    let idempotencyKey = '';
    let originUserId = '';

    try {
      const device = requirePosDevice(localStorage, floor);
      request = {
        p_catalog_source: 'DISH',
        p_items: cart.map(item => ({ item_id: item.product_id, quantity: item.quantity })),
        p_method: paymentMethod, p_amount_collected: Number(amountReceived) || Number(totalAmount),
        p_customer_type: customerType, p_floor: floor, 
        p_location: `Tầng ${floor} - ${isBeverage ? 'Quầy nước' : 'Căng tin'}`,
        p_device_id: device.id, p_device_secret: device.secret,
      };
      const signature = JSON.stringify(request);
      if (!checkoutRequest.current || checkoutRequest.current.signature !== signature) checkoutRequest.current = { signature, key: newIdempotencyKey() };
      idempotencyKey = checkoutRequest.current.key;

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user.id) throw new Error('Phiên đăng nhập không hợp lệ.');
      originUserId = session.user.id;

      if (!navigator.onLine) {
        if (request.p_method !== 'CASH') throw new Error('Chuyển khoản cần kết nối. Chỉ tiền mặt được lưu ngoại tuyến.');
        await enqueuePosTransaction(request, idempotencyKey, originUserId);
        toast.warning('Đã lưu giao dịch tiền mặt chờ đồng bộ.');
        checkoutRequest.current = null; setCart([]); setIsCheckoutOpen(false); setAmountReceived('');
        return;
      }

      const { error } = await supabase.rpc('fn_create_pos_transaction_device', { ...request, p_origin_user_id: originUserId, p_idempotency_key: idempotencyKey });
      if (error) throw new Error(error.message);

      toast.success('Thanh toán thành công!');
      checkoutRequest.current = null; setCart([]); setIsCheckoutOpen(false); setAmountReceived('');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const transportFailure = !navigator.onLine || err instanceof TypeError || /failed to fetch|network error/i.test(message);
      if (request?.p_method === 'CASH' && idempotencyKey && originUserId && transportFailure) {
        try {
          await enqueuePosTransaction(request, idempotencyKey, originUserId);
          toast.warning('Mất kết nối. Đã lưu giao dịch chờ đồng bộ.');
          checkoutRequest.current = null; setCart([]); setIsCheckoutOpen(false); setAmountReceived('');
          return;
        } catch (queueError) { toast.error(`Lỗi lưu ngoại tuyến: ${queueError.message}`); return; }
      }
      toast.error(message || 'Lỗi kết nối Database');
    } finally { setIsProcessing(false); }
  };

  // 🟢 Kích hoạt phím tắt
  const { searchRef } = usePOSShortcuts({
    onCheckout: () => { if (cart.length > 0) setIsCheckoutOpen(true); },
    onClearCart: clearCart
  });

  // Cấu hình giao diện theo quầy
  const theme = isBeverage 
    ? { primaryBg: 'bg-amber-600', primaryHover: 'hover:bg-amber-700', textColor: 'text-amber-600', borderHover: 'hover:border-amber-400', shadow: 'shadow-amber-200', bgLight: 'bg-amber-50', borderLight: 'border-amber-600', headerBg: 'bg-amber-50', headerBorder: 'border-amber-500', headerText: 'text-amber-800' }
    : { primaryBg: 'bg-blue-600', primaryHover: 'hover:bg-blue-700', textColor: 'text-blue-600', borderHover: 'hover:border-blue-400', shadow: 'shadow-blue-200', bgLight: 'bg-blue-50', borderLight: 'border-blue-600', headerBg: 'bg-blue-50', headerBorder: 'border-blue-500', headerText: 'text-blue-800' };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-100 overflow-hidden font-sans">
      {/* CỘT TRÁI: LƯỚI SẢN PHẨM */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-200 min-w-0 shadow-[4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10">
        {pendingCount > 0 || syncError ? <div className="px-4 pt-3"><PosOutboxStatus pendingCount={pendingCount} syncError={syncError} syncing={syncing} onSync={() => void flush()} /></div> : null}

        <div className={`px-4 py-3 border-b-2 ${theme.headerBorder} ${theme.headerBg} flex justify-between items-center shrink-0`}>
           <h1 className={`text-xl font-black flex items-center gap-2 ${theme.headerText}`}>
             {isBeverage ? <Coffee /> : <Utensils />}
             {isBeverage ? `☕ QUẦY NƯỚC TẦNG ${floor}` : `🍚 CĂNG TIN TẦNG ${floor}`}
           </h1>
           <div className="hidden md:flex text-xs font-bold text-slate-500 bg-white/50 px-3 py-1.5 rounded-lg border">
            F2: Tìm | F9: Thanh toán | Esc: Xóa
          </div>
        </div>

        <div className="p-4 border-b bg-white shrink-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
            <input 
              ref={searchRef}
              type="text" 
              placeholder={isBeverage ? "Tìm tên đồ uống (F2)..." : "Tìm tên món (F2)..."} 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
              className={`w-full pl-12 pr-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:outline-none focus:${theme.borderLight} transition-shadow`} 
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map(product => (
                <button key={product.product_id} onClick={() => addToCart(product)} className={`flex flex-col text-left bg-white border-2 border-slate-200 rounded-2xl p-4 ${theme.borderHover} hover:shadow-md transition-all h-32 justify-between`}>
                  <h3 className="font-bold text-slate-800 text-base line-clamp-2 leading-tight">{product.product_name}</h3>
                  <p className={`font-black text-lg ${theme.textColor}`}>{new Intl.NumberFormat('vi-VN').format(product.selling_price)} đ</p>
                </button>
              ))}
              {filteredProducts.length === 0 && !isLoading && (
                <div className="col-span-full flex flex-col items-center justify-center text-slate-400 py-10 h-full">
                  <Utensils size={48} className="mb-4 opacity-20" />
                  <p className="text-lg font-medium">Không tìm thấy món nào phù hợp.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG */}
      <div className="w-[400px] flex flex-col bg-white shrink-0">
        <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center shrink-0">
          <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingCart size={22} /> Giỏ hàng</h2>
          <span className={`${theme.primaryBg} text-white px-3 py-1 rounded-full text-sm font-bold`}>{cart.reduce((sum, i) => sum + i.quantity, 0)} món</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart size={64} className="mb-4 opacity-20" />
              <p>Chưa có món nào</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product_id} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="font-bold text-slate-800 text-sm truncate">{item.product_name}</p>
                  <p className={`font-bold text-sm mt-1 ${theme.textColor}`}>{new Intl.NumberFormat('vi-VN').format(item.selling_price)} đ</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200">
                    <Button variant="ghost" size="sm" onClick={() => updateQuantity(item.product_id, -1)} className="px-2 h-8 rounded-l-lg"><Minus size={16}/></Button>
                    <span className="w-8 text-center font-bold text-sm">{item.quantity}</span>
                    <Button variant="ghost" size="sm" onClick={() => updateQuantity(item.product_id, 1)} className="px-2 h-8 rounded-r-lg"><Plus size={16}/></Button>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product_id)} className="text-red-500 hover:bg-red-50 px-2 h-8"><Trash2 size={18} /></Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t bg-white shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.05)] shrink-0 space-y-3">
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => toast.info('Đã tạm giữ hóa đơn!')}><PauseCircle size={16} className="mr-1"/> Tạm giữ</Button>
            <Button variant="secondary" className="flex-1" onClick={() => toast.info('Đang gửi lệnh in...')}><Printer size={16} className="mr-1"/> In bill</Button>
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-bold text-lg">Tổng cộng:</span>
            <span className={`text-3xl font-black ${theme.textColor}`}>{new Intl.NumberFormat('vi-VN').format(totalAmount)} đ</span>
          </div>
          
          <button 
            onClick={() => setIsCheckoutOpen(true)} 
            disabled={cart.length === 0} 
            className={`w-full text-white py-4 rounded-xl font-black text-lg disabled:opacity-50 shadow-lg flex items-center justify-center gap-2 ${theme.primaryBg} ${theme.primaryHover} ${theme.shadow} transition-transform hover:-translate-y-0.5`}
          >
            <CreditCard size={24}/> THANH TOÁN (F9)
          </button>
        </div>
      </div>

      {/* MODAL THANH TOÁN (Giữ nguyên logic cũ) */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-fadeIn">
            <div className="bg-slate-800 p-5 flex justify-between items-center text-white">
              <h2 className="font-bold text-xl flex items-center gap-2"><CreditCard size={24} /> Thanh toán</h2>
              <Button variant="ghost" className="text-white hover:bg-slate-700 p-2 h-auto" onClick={() => setIsCheckoutOpen(false)}><X size={24} /></Button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 font-bold text-sm mb-1 uppercase tracking-wider">Cần thu</p>
                <p className={`text-5xl font-black ${theme.textColor}`}>{new Intl.NumberFormat('vi-VN').format(totalAmount)} đ</p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                <button onClick={() => setPaymentMethod('CASH')} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition ${paymentMethod === 'CASH' ? `${theme.borderLight} ${theme.bgLight} ${theme.textColor}` : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}><Banknote size={32} /><span className="font-bold text-lg">Tiền mặt</span></button>
                <button onClick={() => setPaymentMethod('QR_TRANSFER')} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition ${paymentMethod === 'QR_TRANSFER' ? `${theme.borderLight} ${theme.bgLight} ${theme.textColor}` : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}><CreditCard size={32} /><span className="font-bold text-lg">Chuyển khoản</span></button>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-bold text-slate-500 uppercase mb-2">Khách đưa</label>
                <input type="number" value={amountReceived} onChange={(e) => setAmountReceived(e.target.value)} className={`w-full text-center text-4xl font-black px-4 py-4 border-2 border-slate-300 rounded-2xl focus:${theme.borderLight} outline-none text-slate-800 transition-shadow`} placeholder="0" />
              </div>

              <div className="grid grid-cols-4 gap-2 mb-6">
                {[20000, 50000, 100000, 200000].map(amount => (
                  <button key={amount} onClick={() => setAmountReceived(amount.toString())} className="py-3 bg-slate-100 rounded-xl text-base font-bold text-slate-700 hover:bg-slate-200 transition">{amount / 1000}K</button>
                ))}
              </div>

              <div className="bg-emerald-50 border-2 border-emerald-200 p-4 rounded-2xl mb-6 flex justify-between items-center">
                <span className="font-bold text-emerald-800 text-lg">Tiền thừa:</span>
                <span className="font-black text-3xl text-emerald-600">{new Intl.NumberFormat('vi-VN').format(changeAmount)} đ</span>
              </div>

              <Button onClick={handleCheckout} isLoading={isProcessing} disabled={paymentMethod === 'CASH' && Number(amountReceived) < totalAmount} className="w-full py-5 text-xl rounded-2xl font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200">
                {!isProcessing && <CheckCircle2 size={24} className="mr-2"/>} HOÀN TẤT
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}