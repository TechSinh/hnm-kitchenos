import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { requirePosDevice } from './posDevice.mjs';
import { enqueuePosTransaction, type PosTransactionRequest } from '../../services/posOutbox';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { useConfirm } from '../../components/ui/ConfirmDialog';
import { readMenuCache, writeMenuCache } from './posMenuCache';
import { ShoppingCart, Plus, Minus, Trash2, Search, CreditCard, Banknote, X, Loader2, Coffee, Utensils, Soup, CheckCircle2, WifiOff, RefreshCw } from 'lucide-react';

interface MenuItem { id: string; category: string; station_name: string; item_name: string; price: number; unit: string; }
interface CartItem extends MenuItem { quantity: number; }

export default function PosTerminal() {
  // Thực đơn đã lưu hiện NGAY khi mở (không chờ mạng); bản mới tải ở nền rồi thay vào.
  const [initialCache] = useState(() => readMenuCache<MenuItem>());
  const hasMenu = useRef(initialCache !== null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialCache?.items ?? []);
  const [loading, setLoading] = useState(initialCache === null);
  const [submitting, setSubmitting] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('Tất cả');

  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER'>('CASH');
  const [customerCash, setCustomerCash] = useState<string>('');
  const checkoutRequest = useRef<{ signature: string; key: string } | null>(null);
  const { pendingCount, needsReviewCount, syncError, syncing, flush, requeueReview } = usePosOutbox();
  const online = useOnlineStatus();
  const { confirm, confirmDialog } = useConfirm();
  const submittingRef = useRef(false);
  const [menuError, setMenuError] = useState('');
  // menuCachedAt: đang hiển thị bản đã lưu (chưa làm mới được). refreshFailed: lần làm mới gần nhất thất bại.
  const [menuCachedAt, setMenuCachedAt] = useState<number | null>(initialCache?.savedAt ?? null);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => { if (!online) setPaymentMethod('CASH'); }, [online]);

  const fetchMenu = async () => {
    // Chỉ hiện vòng xoay khi chưa có gì để cho xem; còn bản đã lưu thì giữ nguyên màn hình.
    if (!hasMenu.current) setLoading(true);
    setRefreshing(true);
    try {
      // Offline thì không gọi mạng: thư viện sẽ tự thử lại nhiều lần và làm thu ngân chờ ~7 giây.
      if (!navigator.onLine) throw new Error('Không có kết nối mạng');
      const { data, error } = await supabase.from('hnm_menu_items').select('*').eq('is_active', true).order('station_name').order('item_name');
      if (error) throw error;
      const items = (data || []) as MenuItem[];
      hasMenu.current = true;
      setMenuItems(items);
      setMenuError('');
      setMenuCachedAt(null);
      setRefreshFailed(false);
      writeMenuCache(items);
    } catch (err: unknown) {
      const cached = readMenuCache<MenuItem>();
      if (cached) {
        hasMenu.current = true;
        setMenuItems(cached.items);
        setMenuCachedAt(cached.savedAt);
        setMenuError('');
        setRefreshFailed(true);
      } else {
        setMenuError(errorMessage(err));
      }
    } finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { void fetchMenu(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Có mạng trở lại: tự tải thực đơn mới nếu lần trước làm mới thất bại hoặc đang ở màn lỗi.
  useEffect(() => { if (online && (refreshFailed || menuError)) void fetchMenu(); }, [online]); // eslint-disable-line react-hooks/exhaustive-deps

  const stations = useMemo(() => ['Tất cả', ...Array.from(new Set(menuItems.map(item => item.station_name)))], [menuItems]);

  const filteredItems = useMemo(() => menuItems.filter(item => {
    const matchStation = selectedStation === 'Tất cả' || item.station_name === selectedStation;
    const matchSearch = item.item_name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStation && matchSearch;
  }), [menuItems, selectedStation, searchTerm]);

  const totalAmount = useMemo(() => cart.reduce((sum, item) => sum + (item.price * item.quantity), 0), [cart]);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item).filter(item => item.quantity > 0));
  };

  const removeFromCart = async (item: CartItem) => {
    const ok = await confirm({
      title: 'Xóa món khỏi giỏ?',
      description: `${item.item_name} × ${item.quantity}`,
      confirmLabel: 'Xóa món', tone: 'danger',
    });
    if (ok) setCart(prev => prev.filter(i => i.id !== item.id));
  };

  const clearCart = async () => {
    if (cart.length === 0) return;
    const ok = await confirm({
      title: 'Xóa toàn bộ giỏ hàng?',
      description: `${cart.reduce((s, i) => s + i.quantity, 0)} món, ${totalAmount.toLocaleString('vi-VN')} đ sẽ bị bỏ.`,
      confirmLabel: 'Xóa giỏ', tone: 'danger',
    });
    if (ok) { setCart([]); checkoutRequest.current = null; }
  };

  const handleCheckout = async () => {
    if (submittingRef.current) return;
    if (cart.length === 0) return toast.error('Giỏ hàng đang trống!');
    if (paymentMethod === 'CASH' && Number(customerCash) < totalAmount) return toast.error('Tiền khách đưa chưa đủ!');

    submittingRef.current = true;
    setSubmitting(true);
    let request: PosTransactionRequest | null = null;
    let idempotencyKey = '';
    let originUserId = '';
    try {
      const device = requirePosDevice(localStorage);
      request = {
        p_catalog_source: 'MENU', p_items: cart.map(item => ({ item_id: item.id, quantity: item.quantity })),
        p_method: paymentMethod === 'TRANSFER' ? 'QR_TRANSFER' : paymentMethod,
        p_amount_collected: paymentMethod === 'CASH' ? Number(customerCash) || totalAmount : totalAmount,
        p_customer_type: 'Khách lẻ', p_floor: device.floor, p_location: `Tầng ${device.floor}`,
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
        checkoutRequest.current = null; setCart([]); setIsCheckoutModalOpen(false); setCustomerCash(''); setPaymentMethod('CASH');
        return;
      }

      const { error } = await supabase.rpc('fn_create_pos_transaction_device', { ...request, p_origin_user_id: originUserId, p_idempotency_key: idempotencyKey });
      if (error) throw error;

      toast.success('Thanh toán thành công!');
      checkoutRequest.current = null; setCart([]); setIsCheckoutModalOpen(false); setCustomerCash(''); setPaymentMethod('CASH');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const transportFailure = !navigator.onLine || err instanceof TypeError || /failed to fetch|network error/i.test(message);
      if (request?.p_method === 'CASH' && idempotencyKey && originUserId && transportFailure) {
        try {
          await enqueuePosTransaction(request, idempotencyKey, originUserId);
          toast.warning('Mất kết nối. Đã lưu giao dịch chờ đồng bộ.');
          checkoutRequest.current = null; setCart([]); setIsCheckoutModalOpen(false); setCustomerCash(''); setPaymentMethod('CASH');
          return;
        } catch (queueError: any) { toast.error(`Lỗi lưu ngoại tuyến: ${queueError.message}`); return; }
      }
      toast.error('Lỗi thanh toán: ' + message);
    } finally { submittingRef.current = false; setSubmitting(false); }
  };

  useEffect(() => {
    if (!isCheckoutModalOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !submittingRef.current) setIsCheckoutModalOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCheckoutModalOpen]);

  const getStationIcon = (stationName: string) => {
    if (stationName.includes('Nước')) return <Coffee size={18} />;
    if (stationName.includes('Cơm') || stationName.includes('Phở') || stationName.includes('Bún')) return <Utensils size={18} />;
    if (stationName.includes('Cháo')) return <Soup size={18} />;
    return <Utensils size={18} />;
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-120px)] lg:h-[calc(100vh-120px)] bg-slate-100 rounded-2xl overflow-hidden shadow-sm border border-slate-200 font-sans">
      {confirmDialog}
      {/* CỘT TRÁI: MENU */}
      <div className="flex-1 flex flex-col bg-white lg:border-r border-slate-200 min-w-0 min-h-[60vh] lg:min-h-0">
        <div className="px-4 pt-3"><PosOutboxStatus pendingCount={pendingCount} needsReviewCount={needsReviewCount} syncError={syncError} syncing={syncing} onSync={() => void flush()} onRequeueReview={() => void requeueReview()} /></div>
        
        <div className="p-4 border-b bg-white space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={24} />
            <input type="text" aria-label="Tìm tên món ăn" placeholder="Tìm tên món ăn..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-3 text-lg border-2 border-slate-300 rounded-xl focus:outline-none focus:border-blue-500" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {stations.map(station => (
              <button key={station} type="button" aria-pressed={selectedStation === station} onClick={() => setSelectedStation(station)} className={`flex items-center gap-2 px-4 min-h-11 rounded-xl font-bold text-sm whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${selectedStation === station ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {station !== 'Tất cả' && getStationIcon(station)} {station}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {menuCachedAt !== null && (refreshFailed || !online) && (
            <div role="status" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
              <span className="flex items-center gap-2 font-semibold"><WifiOff size={16} /> Đang dùng thực đơn đã lưu lúc {new Date(menuCachedAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}. Giá có thể chưa mới nhất.</span>
              <button type="button" disabled={refreshing} onClick={() => void fetchMenu()} className="flex min-h-11 items-center gap-2 rounded-lg border border-amber-500 bg-white px-4 font-bold disabled:opacity-50"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Tải lại</button>
            </div>
          )}
          {loading ? <div className="flex justify-center items-center h-full"><Loader2 className="animate-spin text-blue-500" size={40} /></div>
          : menuError ? (
            <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <p className="text-lg font-black text-red-700">Không tải được thực đơn</p>
              <p className="max-w-md text-sm text-slate-600">{menuError}. Máy này chưa có thực đơn đã lưu; cần có mạng ít nhất một lần để bán.</p>
              <button type="button" disabled={refreshing} onClick={() => void fetchMenu()} className="flex min-h-12 items-center gap-2 rounded-xl bg-blue-600 px-6 font-bold text-white disabled:opacity-50"><RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} /> Tải lại thực đơn</button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-slate-500">
              {menuItems.length === 0 ? 'Chưa có món nào đang bán. Báo quản lý bật món trong thực đơn.' : 'Không có món nào khớp bộ lọc.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredItems.map(item => (
                <button key={item.id} type="button" onClick={() => addToCart(item)} className="flex flex-col text-left bg-white border-2 border-slate-200 rounded-2xl p-4 hover:border-blue-400 hover:shadow-md transition-all h-32 justify-between focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <div className="text-xs font-bold text-slate-500 uppercase">{item.station_name}</div>
                  <h3 className="font-bold text-slate-800 text-base line-clamp-2 leading-tight">{item.item_name}</h3>
                  <p className="text-blue-600 font-black text-lg">{item.price.toLocaleString('vi-VN')} đ</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG */}
      <div className="w-full lg:w-[420px] flex flex-col bg-slate-50 shrink-0 min-h-[50vh] lg:min-h-0">
        <div className="p-4 border-b bg-slate-900 text-white flex justify-between items-center gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingCart size={22} className="text-emerald-400" /> Giỏ hàng</h2>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500 text-white px-3 py-1 rounded-full text-sm font-bold">{cart.reduce((sum, item) => sum + item.quantity, 0)} món</span>
            {cart.length > 0 && <button type="button" onClick={() => void clearCart()} className="min-h-11 rounded-lg border border-slate-500 px-3 text-sm font-bold hover:bg-slate-700">Xóa giỏ</button>}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? <div className="h-full flex flex-col items-center justify-center text-slate-400"><ShoppingCart size={64} className="mb-4 opacity-20" /><p>Chưa có món nào</p></div> : (
            cart.map(item => (
              <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex-1 min-w-0 pr-2"><p className="font-bold text-slate-800 text-sm truncate">{item.item_name}</p><p className="text-blue-600 font-bold text-sm mt-1">{item.price.toLocaleString('vi-VN')} đ</p></div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200">
                    <button type="button" aria-label={`Giảm ${item.item_name}`} onClick={() => updateQuantity(item.id, -1)} className="flex h-11 w-11 items-center justify-center hover:bg-slate-200 rounded-l-lg text-slate-600"><Minus size={18}/></button>
                    <span className="w-8 text-center font-bold" aria-live="polite">{item.quantity}</span>
                    <button type="button" aria-label={`Tăng ${item.item_name}`} onClick={() => updateQuantity(item.id, 1)} className="flex h-11 w-11 items-center justify-center hover:bg-slate-200 rounded-r-lg text-slate-600"><Plus size={18}/></button>
                  </div>
                  <button type="button" aria-label={`Xóa ${item.item_name} khỏi giỏ`} onClick={() => void removeFromCart(item)} className="flex h-11 w-11 items-center justify-center text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={20} /></button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t bg-white shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center mb-5">
            <span className="text-slate-500 font-bold text-lg">Tổng cộng:</span>
            <span className="text-3xl font-black text-blue-600">{totalAmount.toLocaleString('vi-VN')} đ</span>
          </div>
          <button onClick={() => { if (cart.length > 0) { setCustomerCash(totalAmount.toString()); setIsCheckoutModalOpen(true); } }} disabled={cart.length === 0} className="w-full bg-blue-600 text-white py-4 rounded-xl font-black text-xl hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-200 flex items-center justify-center gap-2"><CreditCard size={24}/> THANH TOÁN</button>
        </div>
      </div>

      {/* MODAL THANH TOÁN */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="pos-checkout-title" className="bg-white rounded-3xl w-full max-w-lg max-h-[95vh] overflow-y-auto shadow-2xl">
            <div className="bg-slate-900 p-5 flex justify-between items-center text-white">
              <h2 id="pos-checkout-title" className="font-bold text-xl flex items-center gap-2"><CheckCircle2 className="text-emerald-400" /> Xác nhận thanh toán</h2>
              <button type="button" aria-label="Đóng" disabled={submitting} onClick={() => setIsCheckoutModalOpen(false)} className="flex h-11 w-11 items-center justify-center hover:bg-slate-700 rounded-lg disabled:opacity-50"><X size={24} /></button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 font-bold text-sm mb-1 uppercase tracking-wider">Cần thu</p>
                <p className="text-5xl font-black text-blue-600">{totalAmount.toLocaleString('vi-VN')} đ</p>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-2">
                <button type="button" aria-pressed={paymentMethod === 'CASH'} onClick={() => setPaymentMethod('CASH')} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition ${paymentMethod === 'CASH' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'}`}><Banknote size={32} /><span className="font-bold text-lg">Tiền mặt</span></button>
                <button type="button" aria-pressed={paymentMethod === 'TRANSFER'} onClick={() => setPaymentMethod('TRANSFER')} disabled={!online} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed ${paymentMethod === 'TRANSFER' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'}`}><CreditCard size={32} /><span className="font-bold text-lg">Chuyển khoản</span></button>
              </div>
              {!online
                ? <p role="status" className="mb-6 text-center text-sm font-bold text-red-700">Đang offline: chỉ nhận tiền mặt, đơn sẽ lưu trên máy này.</p>
                : <div className="mb-6" />}

              {paymentMethod === 'CASH' && (
                <>
                  <div className="mb-4">
                    <label htmlFor="pos-customer-cash" className="block text-sm font-bold text-slate-500 uppercase mb-2">Khách đưa</label>
                    <input id="pos-customer-cash" type="number" inputMode="numeric" min={0} value={customerCash} onChange={(e) => setCustomerCash(e.target.value)} className="w-full text-center text-4xl font-black px-4 py-4 border-2 border-slate-300 rounded-2xl focus:border-blue-500 outline-none text-slate-800" placeholder="0" />
                  </div>
                  <div className="grid grid-cols-4 gap-2 mb-6">
                    {[50000, 100000, 200000, 500000].map(amount => (
                      <button key={amount} type="button" onClick={() => setCustomerCash(amount.toString())} className="min-h-12 bg-slate-100 rounded-xl text-base font-bold text-slate-700 hover:bg-slate-200">{amount / 1000}K</button>
                    ))}
                  </div>
                  {Number(customerCash) >= totalAmount && (
                    <div className="bg-emerald-50 border-2 border-emerald-200 p-4 rounded-2xl mb-6 flex justify-between items-center"><span className="font-bold text-emerald-800 text-lg">Tiền thừa:</span><span className="font-black text-3xl text-emerald-600">{(Number(customerCash) - totalAmount).toLocaleString('vi-VN')} đ</span></div>
                  )}
                </>
              )}

              <button type="button" onClick={handleCheckout} disabled={submitting || (paymentMethod === 'CASH' && Number(customerCash) < totalAmount)} className="w-full bg-emerald-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-emerald-700 disabled:opacity-50 transition flex justify-center items-center gap-2 shadow-lg shadow-emerald-200">
                {submitting ? <><Loader2 className="animate-spin" size={24}/> Đang xử lý...</> : <><CheckCircle2 size={24}/> HOÀN TẤT</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}