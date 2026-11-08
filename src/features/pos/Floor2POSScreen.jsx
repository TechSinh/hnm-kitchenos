import { useState, useEffect, useRef } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { requirePosDevice } from './posDevice.mjs';
import { enqueuePosTransaction } from '../../services/posOutbox';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { toast } from 'sonner';
import { 
  ShoppingCart, Search, Trash2, CreditCard, Banknote, 
  QrCode, X, CheckCircle2, Loader2 
} from 'lucide-react';

export default function Floor2POSScreen({ floor = 2 }) {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // State thanh toán
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [customerType] = useState('RETAIL');
  const [amountReceived, setAmountReceived] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const checkoutRequest = useRef(null);
  const { pendingCount, syncError, syncing, flush } = usePosOutbox();

  const fetchProducts = async () => {
    if (isMockDataEnabled) { setProducts([]); setLoading(false); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('dishes')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('dish_name');
        
      if (error) throw error;
      setProducts((data || []).map(dish => ({
        product_id: dish.dish_id || dish.id,
        product_name: dish.dish_name || dish.name || 'Món ăn',
        selling_price: Number(dish.standard_price ?? dish.selling_price ?? 0),
        category: dish.category || ''
      })));
    } catch (err) {
      console.error("Lỗi tải sản phẩm:", err);
      toast.error('Không thể tải danh sách món');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // --- XỬ LÝ GIỎ HÀNG ---
  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product_id === product.product_id);
      if (existing) {
        return prev.map(item => 
          item.product_id === product.product_id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.product_id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.product_id === productId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (Number(item.selling_price) * item.quantity), 0);
  };

  const totalAmount = calculateTotal();
  const changeAmount = Math.max(0, Number(amountReceived) - totalAmount);
  const filteredProducts = products.filter(product =>
    product.product_name.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  // --- XỬ LÝ THANH TOÁN ---
  const handleCheckout = async () => {
    if (isMockDataEnabled) {
      toast.error('POS T2/T4 chưa hỗ trợ thanh toán trong Mock Data.');
      return;
    }
    if (cart.length === 0) {
      toast.error('Giỏ hàng đang trống!');
      return;
    }

    setIsProcessing(true);
    let request = null;
    let idempotencyKey = '';
    let originUserId = '';

    try {
      const device = requirePosDevice(localStorage, floor);
      request = {
        p_catalog_source: 'DISH',
        p_items: cart.map(item => ({ item_id: item.product_id, quantity: item.quantity })),
        p_method: paymentMethod,
        p_amount_collected: Number(amountReceived) || Number(totalAmount),
        p_customer_type: customerType,
        p_floor: floor,
        p_location: `Tầng ${floor} - Căng tin`,
        p_device_id: device.id,
        p_device_secret: device.secret,
      };
      const signature = JSON.stringify(request);
      if (!checkoutRequest.current || checkoutRequest.current.signature !== signature) {
        checkoutRequest.current = { signature, key: newIdempotencyKey() };
      }
      idempotencyKey = checkoutRequest.current.key;

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user.id) throw new Error('Phiên đăng nhập không hợp lệ để ghi nhận giao dịch.');
      originUserId = session.user.id;

      if (!navigator.onLine) {
        if (request.p_method !== 'CASH') {
          throw new Error('Chuyển khoản cần kết nối để xác nhận; chỉ giao dịch tiền mặt được lưu chờ ngoại tuyến.');
        }
        await enqueuePosTransaction(request, idempotencyKey, originUserId);
        toast.warning('Đã lưu cục bộ giao dịch tiền mặt; giao dịch chưa được xác nhận trên máy chủ.');
        checkoutRequest.current = null;
        setCart([]);
        setIsCheckoutOpen(false);
        setAmountReceived('');
        return;
      }

      const { error } = await supabase.rpc('fn_create_pos_transaction_device', {
        ...request,
        p_origin_user_id: originUserId,
        p_idempotency_key: idempotencyKey
      });

      // 3. BẮT LỖI CHI TIẾT
      if (error) {
        // 🟢 DÒNG QUAN TRỌNG ĐỂ DEBUG: In ra toàn bộ lỗi chi tiết dạng JSON
        throw new Error(error.message);
      }

      // 4. THÀNH CÔNG
      toast.success('Thanh toán thành công!');
      checkoutRequest.current = null;
      setCart([]);
      setIsCheckoutOpen(false);
      setAmountReceived('');
      
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const transportFailure = !navigator.onLine
        || err instanceof TypeError
        || /failed to fetch|network error|fetch failed|load failed/i.test(message);
      if (request?.p_method === 'CASH' && idempotencyKey && originUserId && transportFailure) {
        try {
          await enqueuePosTransaction(request, idempotencyKey, originUserId);
          toast.warning('Mất kết nối khi gửi giao dịch. Đã lưu cùng mã chống trùng; giao dịch chờ đồng bộ và chưa được xác nhận.');
          checkoutRequest.current = null;
          setCart([]);
          setIsCheckoutOpen(false);
          setAmountReceived('');
          return;
        } catch (queueError) {
          console.error('Không lưu được giao dịch vào hàng đợi ngoại tuyến:', queueError);
          toast.error(`Không thể lưu giao dịch ngoại tuyến: ${queueError instanceof Error ? queueError.message : String(queueError)}`);
          return;
        }
      }
      console.error("Lỗi thanh toán:", err);
      // Hiển thị lỗi lên màn hình (nếu có)
      toast.error(message || 'Lỗi kết nối Database');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans">
      {/* CỘT TRÁI: DANH SÁCH MÓN */}
      <div className="flex-1 p-6 overflow-y-auto">
        {pendingCount > 0 || syncError ? (
          <PosOutboxStatus
            pendingCount={pendingCount}
            syncError={syncError}
            syncing={syncing}
            onSync={() => void flush()}
          />
        ) : null}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-800">POS Căng Tin T{floor}</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm món..." 
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="pl-10 pr-4 py-2 border rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {isMockDataEnabled && <p className="mb-4 rounded bg-amber-50 p-3 text-amber-900">Mock Data: POS T2/T4 chưa có thực đơn hoặc thanh toán giả lập, không kết nối Supabase.</p>}
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="animate-spin mr-2" /> Đang tải thực đơn...
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProducts.map(product => (
              <div 
                key={product.product_id}
                onClick={() => addToCart(product)}
                className="bg-white p-4 rounded-2xl shadow-sm border border-transparent hover:border-blue-400 cursor-pointer transition-all hover:shadow-md"
              >
                <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center mb-3 font-bold text-xl">
                  {product.product_name.charAt(0)}
                </div>
                <h3 className="font-bold text-slate-800 line-clamp-2">{product.product_name}</h3>
                <p className="text-blue-600 font-semibold mt-2">
                  {new Intl.NumberFormat('vi-VN').format(product.selling_price)} đ
                </p>
              </div>
            ))}
            {filteredProducts.length === 0 && (
              <div className="col-span-full rounded-xl border border-dashed border-slate-300 py-12 text-center text-slate-500">
                Không tìm thấy món phù hợp.
              </div>
            )}
          </div>
        )}
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG & THANH TOÁN */}
      <div className="w-[400px] bg-white border-l flex flex-col shadow-xl z-10">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <ShoppingCart size={20} /> Giỏ hàng
          </h2>
          <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-bold">
            {cart.length} món
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p>Chưa có món nào được chọn</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product_id} className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border">
                <div className="flex-1">
                  <p className="font-bold text-slate-800 text-sm">{item.product_name}</p>
                  <p className="text-blue-600 font-semibold text-xs mt-1">
                    {new Intl.NumberFormat('vi-VN').format(item.selling_price)} đ
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center bg-white border rounded-lg">
                    <button onClick={() => updateQuantity(item.product_id, -1)} className="px-2 py-1 hover:bg-slate-100 rounded-l-lg">-</button>
                    <span className="w-8 text-center font-semibold text-sm">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product_id, 1)} className="px-2 py-1 hover:bg-slate-100 rounded-r-lg">+</button>
                  </div>
                  <button onClick={() => removeFromCart(item.product_id)} className="text-red-400 hover:text-red-600 p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t bg-slate-50">
          <div className="flex justify-between items-center mb-4">
            <span className="text-slate-500 font-semibold">Tổng cộng:</span>
            <span className="text-2xl font-bold text-blue-600">
              {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
            </span>
          </div>
          <button 
            onClick={() => setIsCheckoutOpen(true)}
            disabled={cart.length === 0}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition shadow-lg shadow-blue-200"
          >
            Thanh Toán (F9)
          </button>
        </div>
      </div>

      {/* MODAL THANH TOÁN */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="bg-[#1e293b] p-4 flex justify-between items-center text-white">
              <h2 className="font-bold flex items-center gap-2"><CreditCard size={18} /> Thanh toán</h2>
              <button onClick={() => setIsCheckoutOpen(false)} className="hover:bg-slate-700 p-1 rounded"><X size={20} /></button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 font-semibold text-sm mb-1">CẦN THU</p>
                <p className="text-4xl font-bold text-blue-600">
                  {new Intl.NumberFormat('vi-VN').format(totalAmount)} đ
                </p>
              </div>

              {/* PHƯƠNG THỨC THANH TOÁN */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button 
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition ${paymentMethod === 'CASH' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 hover:border-blue-200'}`}
                >
                  <Banknote size={24} />
                  <span className="font-semibold text-sm">Tiền mặt</span>
                </button>
                <button 
                  onClick={() => setPaymentMethod('QR_TRANSFER')}
                  className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition ${paymentMethod === 'QR_TRANSFER' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 hover:border-blue-200'}`}
                >
                  <QrCode size={24} />
                  <span className="font-semibold text-sm">Chuyển khoản</span>
                </button>
              </div>

              {/* KHÁCH ĐƯA */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-600 mb-1">Khách đưa</label>
                <input 
                  type="number" 
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  className="w-full text-center text-2xl font-bold px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="0"
                />
              </div>

              <div className="flex gap-2 mb-6">
                {[50000, 100000, 200000, 500000].map(amount => (
                  <button 
                    key={amount}
                    onClick={() => setAmountReceived(amount.toString())}
                    className="flex-1 py-2 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200"
                  >
                    {amount / 1000}K
                  </button>
                ))}
              </div>

              <div className="bg-green-50 border border-green-200 p-4 rounded-xl mb-6 flex justify-between items-center">
                <span className="font-semibold text-green-700">Tiền thừa:</span>
                <span className="font-bold text-xl text-green-700">
                  {new Intl.NumberFormat('vi-VN').format(changeAmount)} đ
                </span>
              </div>

              <button 
                onClick={handleCheckout}
                disabled={isProcessing || (paymentMethod === 'CASH' && Number(amountReceived) < totalAmount)}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition flex justify-center items-center gap-2"
              >
                {isProcessing ? <><Loader2 className="animate-spin" size={20}/> Đang xử lý...</> : <><CheckCircle2 size={20}/> HOÀN TẤT (F9)</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}