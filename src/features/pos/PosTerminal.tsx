import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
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
    } catch (err: any) {
      console.error('Lỗi tải thực đơn:', err);
      toast.error('Lỗi tải thực đơn: ' + err.message);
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

    setSubmitting(true);
    try {
      // Chuẩn bị payload ghi vào bảng sales_transactions
      const payload = {
        items_json: cart,
        method: paymentMethod,
        total_gross_amount: totalAmount,
        amount_collected: paymentMethod === 'CASH' ? Number(customerCash) || totalAmount : totalAmount,
        customer_type: 'Khách lẻ',
        status: 'COMPLETED'
      };

      const { error } = await supabase
        .from('sales_transactions')
        .insert([payload]);

      if (error) throw error;

      toast.success('Thanh toán thành công!');
      
      // Reset giỏ hàng
      setCart([]);
      setIsCheckoutModalOpen(false);
      setCustomerCash('');
      setPaymentMethod('CASH');
      
    } catch (err: any) {
      console.error('Lỗi thanh toán:', err);
      toast.error('Lỗi thanh toán: ' + err.message);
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

  return (
    <div className="flex h-[calc(100vh-120px)] bg-slate-100 rounded-2xl overflow-hidden shadow-sm border border-slate-200">
      
      {/* CỘT TRÁI: MENU THỰC ĐƠN (Chiếm 65%) */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-200 min-w-0">
        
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
                    {Number(customerCash) > totalAmount && (
                      <p className="text-sm font-semibold text-emerald-600 mt-2 flex justify-between">
                        <span>Tiền thừa trả khách:</span>
                        <span>{(Number(customerCash) - totalAmount).toLocaleString('vi-VN')} đ</span>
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