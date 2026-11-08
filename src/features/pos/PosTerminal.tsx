import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { requirePosDevice } from './posDevice.mjs';
import { enqueuePosTransaction, type PosTransactionRequest } from '../../services/posOutbox';
import { usePosOutbox } from '../../hooks/usePosOutbox';
import PosOutboxStatus from '../../components/PosOutboxStatus';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { 
  ShoppingCart, Plus, Minus, Trash2, Search, 
  CreditCard, Banknote, X, Loader2, Coffee, Utensils, Soup, CheckCircle2
} from 'lucide-react';

// --- INTERFACES ---
interface MenuItem {
  id: string;
  category: string;
  station_name: string;
  item_name: string;
  price: number;
  unit: string;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export default function PosTerminal() {
  // --- STATE ---
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('Tất cả');

  // Checkout Modal State
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER'>('CASH');
  const [customerCash, setCustomerCash] = useState<string>('');
  const checkoutRequest = useRef<{ signature: string; key: string } | null>(null);
  const { pendingCount, syncError, syncing, flush } = usePosOutbox();

  // --- FETCH DATA ---
  const fetchMenu = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_menu_items')
        .select('*')
        .eq('is_active', true)
        .order('station_name')
        .order('item_name');

      if (error) throw error;
      setMenuItems(data || []);
    } catch (err: unknown) {
      console.error('Lỗi tải thực đơn:', err);
      toast.error('Lỗi tải thực đơn: ' + errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  // --- DERIVED DATA ---
  // Lấy danh sách các quầy (Station) duy nhất
  const stations = useMemo(() => {
    const uniqueStations = Array.from(new Set(menuItems.map(item => item.station_name)));
    return ['Tất cả', ...uniqueStations];
  }, [menuItems]);

  // Lọc món ăn theo Quầy và Từ khóa tìm kiếm
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchStation = selectedStation === 'Tất cả' || item.station_name === selectedStation;
      const matchSearch = item.item_name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchStation && matchSearch;
    });
  }, [menuItems, selectedStation, searchTerm]);

  // Tính tổng tiền
  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }, [cart]);

  // --- CART LOGIC ---
  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          return { ...item, quantity: newQty > 0 ? newQty : 0 };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  // --- CHECKOUT LOGIC ---
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Giỏ hàng đang trống!');
      return;
    }
    if (paymentMethod === 'CASH' && Number(customerCash) < totalAmount) {
      toast.error('Tiền khách đưa chưa đủ!');
      return;
    }

    setSubmitting(true);
    let request: PosTransactionRequest | null = null;
    let idempotencyKey = '';
    let originUserId = '';
    try {
      const device = requirePosDevice(localStorage);
      request = {
        p_catalog_source: 'MENU',
        p_items: cart.map(item => ({ item_id: item.id, quantity: item.quantity })),
        p_method: paymentMethod === 'TRANSFER' ? 'QR_TRANSFER' : paymentMethod,
        p_amount_collected: paymentMethod === 'CASH' ? Number(customerCash) || totalAmount : totalAmount,
        p_customer_type: 'Khách lẻ',
        p_floor: device.floor,
        p_location: `Tầng ${device.floor}`,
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
        setIsCheckoutModalOpen(false);
        setCustomerCash('');
        setPaymentMethod('CASH');
        return;
      }

      const { error } = await supabase.rpc('fn_create_pos_transaction_device', {
        ...request,
        p_origin_user_id: originUserId,
        p_idempotency_key: idempotencyKey
      });

      if (error) throw error;

      toast.success('Thanh toán thành công!');
      checkoutRequest.current = null;
      
      // Reset giỏ hàng
      setCart([]);
      setIsCheckoutModalOpen(false);
      setCustomerCash('');
      setPaymentMethod('CASH');
      
    } catch (err: unknown) {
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
          setIsCheckoutModalOpen(false);
          setCustomerCash('');
          setPaymentMethod('CASH');
          return;
        } catch (queueError) {
          console.error('Không lưu được giao dịch vào hàng đợi ngoại tuyến:', queueError);
          toast.error(`Không thể lưu giao dịch ngoại tuyến: ${queueError instanceof Error ? queueError.message : String(queueError)}`);
          return;
        }
      }
      console.error('Lỗi thanh toán:', err);
      toast.error('Lỗi thanh toán: ' + message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- RENDER HELPERS ---
  const getStationIcon = (stationName: string) => {
    if (stationName.includes('Nước')) return <Coffee size={18} />;
    if (stationName.includes('Cơm') || stationName.includes('Phở') || stationName.includes('Bún')) return <Utensils size={18} />;
    if (stationName.includes('Cháo')) return <Soup size={18} />;
    return <Utensils size={18} />;
  };

  const getItemIcon = (itemName: string, stationName: string) => {
    const name = itemName.toLowerCase();
    const type =
      /bánh mì|sandwich/.test(name) ? 'sandwich' :
      /bánh bao/.test(name) ? 'bao' :
      /bánh|croissant/.test(name) ? 'bread' :
      /cơm/.test(name) ? 'rice' :
      /phở/.test(name) ? 'pho' :
      /bún/.test(name) ? 'noodle' :
      /cháo/.test(name) ? 'porridge' :
      /súp|canh/.test(name) ? 'soup' :
      /cà phê|coffee/.test(name) ? 'coffee' :
      /trà xanh/.test(name) ? 'green-tea' :
      /trà|tea/.test(name) ? 'tea' :
      /nước ép|juice/.test(name) ? 'juice' :
      /sữa|milk/.test(name) ? 'milk' :
      /nước|pepsi|coca|sting|soda/.test(name) ? 'drink' :
      /bia/.test(name) ? 'beer' :
      /trứng/.test(name) ? 'egg' :
      /gà/.test(name) ? 'chicken' :
      /bò|thịt/.test(name) ? 'meat' :
      /salad|rau/.test(name) ? 'salad' :
      stationName.includes('Nước') ? 'drink' : 'dish';

    const illustrations: Record<string, JSX.Element> = {
      sandwich: <><path d="M9 32h46l-5 8H14z" fill="#d97706"/><path d="M14 31l5-10 24-5 12 15z" fill="#fbbf24"/><path d="m16 29 8-4 6 5 7-7 10 8" fill="#a3e635"/><path d="m20 32 12-7 8 8" stroke="#ef4444" strokeWidth="4"/></>,
      bao: <><ellipse cx="32" cy="28" rx="20" ry="12" fill="#fff7ed"/><path d="M12 28c4 18 36 18 40 0" fill="#fed7aa"/><path d="M20 27c3-9 21-9 24 0" fill="none" stroke="#fdba74" strokeWidth="3"/></>,
      bread: <><path d="M8 35c0-13 11-20 24-20s24 7 24 20H8z" fill="#d97706"/><path d="M14 31c4-10 11-15 18-15M24 32c4-11 11-16 18-16M35 33c3-9 8-14 14-15" fill="none" stroke="#fcd34d" strokeWidth="3"/></>,
      rice: <><path d="M10 31h44c-2 15-10 20-22 20S12 46 10 31z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2"/><ellipse cx="32" cy="28" rx="20" ry="7" fill="#fefce8"/><path d="M23 25l5-3m4 5 6-5m0 8 5-6" stroke="#fde047" strokeWidth="2"/></>,
      pho: <><path d="M9 31h46c-2 16-10 21-23 21S11 47 9 31z" fill="#fff7ed" stroke="#f59e0b" strokeWidth="2"/><path d="M16 31c7 5 8-5 15 0s9-4 15 0M18 28c7 5 8-4 14 0s9-4 13 0" fill="none" stroke="#ca8a04" strokeWidth="3"/><path d="m23 18 18 8m-14-14 18 8" stroke="#22c55e" strokeWidth="3"/></>,
      noodle: <><path d="M9 31h46c-2 16-10 21-23 21S11 47 9 31z" fill="#fef2f2" stroke="#ef4444" strokeWidth="2"/><path d="M16 30c4-7 9 6 14 0s9 6 14 0M18 35c5-7 8 4 14 0s8 3 13 0" fill="none" stroke="#fbbf24" strokeWidth="3"/><path d="M23 24c4 2 7 1 10-2m0 3c4 2 7 1 10-2" stroke="#22c55e" strokeWidth="3"/></>,
      porridge: <><ellipse cx="32" cy="34" rx="23" ry="18" fill="#fff7ed" stroke="#d97706" strokeWidth="2"/><ellipse cx="32" cy="31" rx="18" ry="10" fill="#fef3c7"/><path d="m25 27 2 4m8-6 2 5m-5 5 2 3" stroke="#d97706" strokeWidth="2"/></>,
      soup: <><path d="M8 32h48c-3 15-11 20-24 20S11 47 8 32z" fill="#dcfce7" stroke="#16a34a" strokeWidth="2"/><path d="M14 31c9-3 27-3 36 0" stroke="#fb923c" strokeWidth="4"/><circle cx="24" cy="27" r="5" fill="#f97316"/><circle cx="39" cy="28" r="4" fill="#22c55e"/></>,
      coffee: <><path d="M12 25h34v17c0 8-6 12-17 12S12 50 12 42z" fill="#f8fafc" stroke="#334155" strokeWidth="2"/><ellipse cx="29" cy="25" rx="17" ry="6" fill="#78350f"/><path d="M46 29h5c9 0 8 15-3 15h-2" fill="none" stroke="#334155" strokeWidth="2"/><path d="M20 18c-4-5 4-8 0-13M30 18c-4-5 4-8 0-13" stroke="#94a3b8" strokeWidth="2" fill="none"/></>,
      'green-tea': <><path d="M12 27h39v20c0 7-6 10-19 10S12 54 12 47z" fill="#f0fdf4" stroke="#16a34a" strokeWidth="2"/><ellipse cx="31" cy="27" rx="19" ry="5" fill="#84cc16"/><path d="M51 31h5c7 0 6 12-4 12" fill="none" stroke="#16a34a" strokeWidth="2"/></>,
      tea: <><path d="M12 28h38v19c0 7-6 10-19 10S12 54 12 47z" fill="#fff7ed" stroke="#c2410c" strokeWidth="2"/><ellipse cx="31" cy="28" rx="19" ry="6" fill="#f59e0b"/><path d="M51 32h5c7 0 6 12-4 12" fill="none" stroke="#c2410c" strokeWidth="2"/></>,
      milk: <><path d="M19 13h20l8 8v35H19z" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2"/><path d="M19 13l8 8h20l-8-8z" fill="#bae6fd"/><path d="M23 29h20v18H23z" fill="#7dd3fc"/><path d="M28 34h10v8H28z" fill="#fff"/></>,
      juice: <><path d="m18 14 8-2h13l7 8-4 37H18z" fill="#fb923c" stroke="#ea580c" strokeWidth="2"/><path d="m26 12 7 18 7-10" stroke="#fff7ed" strokeWidth="4"/><path d="M34 9l11-5" stroke="#7dd3fc" strokeWidth="3"/></>,
      drink: <><path d="M18 11h28l-4 46H22z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2"/><path d="m24 10 20-6M21 24h22" stroke="#f8fafc" strokeWidth="3"/><ellipse cx="32" cy="12" rx="13" ry="3" fill="#bae6fd"/></>,
      beer: <><path d="M14 19h34v35H14z" fill="#f59e0b" stroke="#b45309" strokeWidth="2"/><path d="M48 27h7c4 0 6 5 5 10s-4 9-12 9" fill="#fde68a" stroke="#b45309" strokeWidth="2"/><ellipse cx="31" cy="19" rx="17" ry="7" fill="#fff7ed"/><circle cx="25" cy="35" r="3" fill="#fde68a"/><circle cx="36" cy="42" r="2" fill="#fde68a"/></>,
      egg: <><ellipse cx="32" cy="35" rx="24" ry="18" fill="#f8fafc"/><ellipse cx="32" cy="35" rx="15" ry="13" fill="#f59e0b"/><circle cx="28" cy="31" r="4" fill="#fde68a"/></>,
      chicken: <><path d="M9 42c7-18 27-22 42-10-3 14-19 23-33 15-4-2-6-4-9-5z" fill="#d97706"/><path d="M19 35c9-8 17-6 24 1" fill="none" stroke="#fcd34d" strokeWidth="4"/><path d="M47 31l9-6 2 7-10 5z" fill="#ef4444"/></>,
      meat: <><path d="M10 38c5-20 21-26 39-18 14 7-2 33-20 31-14-1-24-5-19-13z" fill="#dc2626"/><path d="M18 38c9-13 21-15 31-8" fill="none" stroke="#fca5a5" strokeWidth="5"/></>,
      salad: <><ellipse cx="32" cy="40" rx="24" ry="14" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2"/><path d="M12 36c6-18 15-18 20-6 7-18 17-13 19 3 8-5 13 4 7 10-13-3-32-4-46-7z" fill="#22c55e"/><circle cx="25" cy="34" r="4" fill="#ef4444"/><circle cx="41" cy="31" r="4" fill="#fde047"/></>,
      dish: <><circle cx="32" cy="33" r="24" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2"/><circle cx="32" cy="33" r="17" fill="#fff" stroke="#cbd5e1" strokeWidth="2"/><path d="M22 34c7-9 15-9 21 0-6 8-15 8-21 0z" fill="#f97316"/></>
    };

    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12 drop-shadow-sm" role="img" aria-label={itemName}>
        {illustrations[type]}
      </svg>
    );
  };

  return (
    <div className="flex h-[calc(100vh-120px)] bg-slate-100 rounded-2xl overflow-hidden shadow-sm border border-slate-200">
      
      {/* CỘT TRÁI: MENU THỰC ĐƠN (Chiếm 65%) */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-200 min-w-0">
        {pendingCount > 0 || syncError ? (
          <div className="px-4 pt-3">
          <PosOutboxStatus
            pendingCount={pendingCount}
            syncError={syncError}
            syncing={syncing}
            onSync={() => void flush()}
          />
          </div>
        ) : null}
        
        {/* Header: Tìm kiếm & Lọc theo Quầy */}
        <div className="p-4 border-b border-slate-200 bg-white space-y-4">
          <div className="flex gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder="Tìm tên món ăn, đồ uống..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Tabs chọn Quầy */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {stations.map(station => (
              <button
                key={station}
                onClick={() => setSelectedStation(station)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm whitespace-nowrap transition ${
                  selectedStation === station
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {station !== 'Tất cả' && getStationIcon(station)}
                {station}
              </button>
            ))}
          </div>
        </div>

        {/* Danh sách món ăn (Grid) */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
              <Loader2 className="animate-spin mb-4 text-emerald-600" size={40} />
              <p>Đang tải thực đơn...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <Search size={48} className="mb-4 opacity-20" />
              <p>Không tìm thấy món ăn nào phù hợp.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="flex flex-col text-left bg-white border border-slate-200 rounded-xl p-3 hover:border-emerald-400 hover:shadow-md transition group relative overflow-hidden"
                >
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    {item.station_name}
                  </div>
                  <div className="flex h-14 items-center justify-center rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 mb-2">
                    {getItemIcon(item.item_name, item.station_name)}
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm leading-tight mb-2 flex-1">
                    {item.item_name}
                  </h3>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="font-black text-emerald-600">
                      {item.price.toLocaleString('vi-VN')} đ
                    </span>
                    <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition">
                      <Plus size={14} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG & THANH TOÁN (Chiếm 35%) */}
      <div className="w-[380px] flex flex-col bg-slate-50 shrink-0">
        <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart size={20} className="text-emerald-600" /> Giỏ hàng
          </h2>
          <span className="bg-emerald-100 text-emerald-700 py-1 px-2.5 rounded-full text-xs font-bold">
            {cart.reduce((sum, item) => sum + item.quantity, 0)} món
          </span>
        </div>

        {/* Danh sách món trong giỏ */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p className="text-sm">Chưa có món nào trong giỏ</p>
              <p className="text-xs mt-1">Vui lòng chọn món từ thực đơn</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">{item.item_name}</h4>
                    <p className="text-xs text-slate-500">{item.price.toLocaleString('vi-VN')} đ / {item.unit}</p>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500 transition">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-1">
                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600 transition">
                      <Minus size={14} />
                    </button>
                    <span className="font-bold text-slate-800 w-6 text-center text-sm">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600 transition">
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="font-black text-emerald-600">
                    {(item.price * item.quantity).toLocaleString('vi-VN')} đ
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tổng tiền & Nút thanh toán */}
        <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center mb-4">
            <span className="text-slate-600 font-semibold">Tổng cộng:</span>
            <span className="text-2xl font-black text-emerald-600">
              {totalAmount.toLocaleString('vi-VN')} đ
            </span>
          </div>
          <button
            onClick={() => {
              if (cart.length > 0) {
                setCustomerCash(totalAmount.toString());
                setIsCheckoutModalOpen(true);
              }
            }}
            disabled={cart.length === 0}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 text-lg"
          >
            <CreditCard size={20} /> THANH TOÁN
          </button>
        </div>
      </div>

      {/* MODAL THANH TOÁN */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <CheckCircle2 className="text-emerald-400" /> Xác nhận thanh toán
              </h2>
              <button onClick={() => setIsCheckoutModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 text-sm mb-1">Tổng tiền cần thu</p>
                <p className="text-3xl font-black text-emerald-600">{totalAmount.toLocaleString('vi-VN')} đ</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Phương thức thanh toán</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setPaymentMethod('CASH')}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-bold transition ${
                        paymentMethod === 'CASH' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Banknote size={20} /> Tiền mặt
                    </button>
                    <button
                      onClick={() => setPaymentMethod('TRANSFER')}
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-bold transition ${
                        paymentMethod === 'TRANSFER' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <CreditCard size={20} /> Chuyển khoản
                    </button>
                  </div>
                </div>

                {paymentMethod === 'CASH' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Tiền khách đưa</label>
                    <input 
                      type="number"
                      value={customerCash}
                      onChange={(e) => setCustomerCash(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-4 py-3 text-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    {Number(customerCash) >= totalAmount && (
                      <p className="text-sm font-semibold text-emerald-600 mt-2 flex justify-between">
                        <span>Tiền thừa trả khách:</span>
                        <span>{(Number(customerCash) - totalAmount).toLocaleString('vi-VN')} đ</span>
                      </p>
                    )}
                    {Number(customerCash) > 0 && Number(customerCash) < totalAmount && (
                      <p className="text-sm font-semibold text-red-600 mt-2">
                        Còn thiếu {(totalAmount - Number(customerCash)).toLocaleString('vi-VN')} đ
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button 
                onClick={() => setIsCheckoutModalOpen(false)} 
                className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
              >
                Hủy
              </button>
              <button 
                onClick={handleCheckout}
                disabled={submitting || (paymentMethod === 'CASH' && Number(customerCash) < totalAmount)}
                className="px-6 py-2.5 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                {submitting ? <Loader2 className="animate-spin" size={18} /> : null}
                {submitting ? 'Đang xử lý...' : 'Hoàn tất thu tiền'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}