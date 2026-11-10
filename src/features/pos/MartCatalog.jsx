import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { toast } from 'sonner';
import { ShoppingCart, Search, Trash2, CreditCard, Banknote, X, CheckCircle2, Loader2 } from 'lucide-react';

export default function MartCatalog() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountReceived, setAmountReceived] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchProducts = async () => {
    try {
      // Gọi đúng bảng hnm_products
      const { data, error: failure } = await supabase
        .from('hnm_products')
        .select('*')
        .eq('status', 'ACTIVE')
        .order('product_name');

      if (failure) throw failure;

      const formattedData = (data || []).map(item => ({
        id: item.id,
        name: item.product_name,
        sku: item.product_code,
        price: item.selling_price,
        stock_quantity: item.stock_quantity,
        category: item.category,
        unit: item.unit
      }));

      setProducts(formattedData);
    } catch (failure) {
      toast.error(failure.message || 'Không thể tải danh mục sản phẩm.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) return { ...item, quantity: Math.max(1, item.quantity + delta) };
      return item;
    }));
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(item => item.id !== id));

  const totalAmount = cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  const changeAmount = Math.max(0, Number(amountReceived) - totalAmount);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi-VN');
    return products.filter(p => `${p.name} ${p.sku}`.toLocaleLowerCase('vi-VN').includes(query));
  }, [products, search]);

  const handleCheckout = async () => {
    if (cart.length === 0) return toast.error('Giỏ hàng trống!');
    if (paymentMethod === 'CASH' && Number(amountReceived) < totalAmount) return toast.error('Khách đưa chưa đủ tiền!');

    setIsProcessing(true);
    try {
      const { error } = await supabase.rpc('fn_create_mart_transaction', {
        p_items: cart.map(item => ({ item_id: item.id, quantity: item.quantity })),
        p_method: paymentMethod,
        p_amount_collected: Number(amountReceived) || totalAmount,
        p_idempotency_key: newIdempotencyKey()
      });

      if (error) throw error;

      toast.success('Thanh toán thành công!');
      setCart([]);
      setIsCheckoutOpen(false);
      setAmountReceived('');
      await fetchProducts(); // Load lại tồn kho
    } catch (err) {
      toast.error('Lỗi thanh toán: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-120px)] bg-slate-100 rounded-2xl overflow-hidden shadow-sm border border-slate-200 font-sans">
      {/* CỘT TRÁI: DANH SÁCH HÀNG HÓA */}
      <div className="flex-1 flex flex-col bg-white border-r border-slate-200 min-w-0">
        <div className="p-4 border-b border-slate-200 bg-white space-y-4">
          <div className="flex gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text" placeholder="Tìm tên hàng hoặc mã vạch..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-base border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <Link to="/products" className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap">Quản lý danh mục</Link>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? <div className="text-center mt-10">Đang tải...</div> : filtered.length === 0 ? <div className="text-center mt-10 text-slate-500">Không tìm thấy sản phẩm.</div> : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filtered.map(item => (
                <button key={item.id} onClick={() => addToCart(item)} className="flex flex-col text-left bg-white border border-slate-200 rounded-xl p-3 hover:border-blue-400 hover:shadow-md transition">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{item.category}</div>
                  <h3 className="font-bold text-slate-800 text-sm leading-tight mb-2 flex-1">{item.name}</h3>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="font-black text-blue-600">{Number(item.price).toLocaleString('vi-VN')} đ</span>
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Tồn: {item.stock_quantity}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG */}
      <div className="w-[380px] flex flex-col bg-slate-50 shrink-0">
        <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart size={20} className="text-blue-600" /> Giỏ hàng
          </h2>
          <span className="bg-blue-100 text-blue-700 py-1 px-2.5 rounded-full text-xs font-bold">
            {cart.reduce((sum, item) => sum + item.quantity, 0)} món
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p className="text-sm">Chưa có món nào trong giỏ</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-slate-800 text-sm">{item.name}</h4>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-1">
                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600">-</button>
                    <span className="font-bold text-slate-800 w-6 text-center text-sm">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600">+</button>
                  </div>
                  <div className="font-black text-blue-600">{(item.price * item.quantity).toLocaleString('vi-VN')} đ</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <div className="flex justify-between items-center mb-4">
            <span className="text-slate-600 font-semibold">Tổng cộng:</span>
            <span className="text-2xl font-black text-blue-600">{totalAmount.toLocaleString('vi-VN')} đ</span>
          </div>
          <button onClick={() => { if (cart.length > 0) { setAmountReceived(totalAmount.toString()); setIsCheckoutOpen(true); } }} disabled={cart.length === 0} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200 flex items-center justify-center gap-2 text-lg">
            <CreditCard size={20} /> THANH TOÁN
          </button>
        </div>
      </div>

      {/* MODAL THANH TOÁN */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><CheckCircle2 className="text-emerald-400" /> Xác nhận thanh toán</h2>
              <button onClick={() => setIsCheckoutOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>

            <div className="p-6">
              <div className="text-center mb-6">
                <p className="text-slate-500 text-sm mb-1">Tổng tiền cần thu</p>
                <p className="text-4xl font-black text-blue-600">{totalAmount.toLocaleString('vi-VN')} đ</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Phương thức thanh toán</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => setPaymentMethod('CASH')} className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-bold transition ${paymentMethod === 'CASH' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>
                      <Banknote size={20} /> Tiền mặt
                    </button>
                    <button onClick={() => setPaymentMethod('TRANSFER')} className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 font-bold transition ${paymentMethod === 'TRANSFER' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'}`}>
                      <CreditCard size={20} /> Chuyển khoản
                    </button>
                  </div>
                </div>

                {paymentMethod === 'CASH' && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Tiền khách đưa</label>
                    {/* Ô nhập tiền to, rõ ràng, ẩn mũi tên tăng giảm mặc định */}
                    <input 
                      type="number" 
                      value={amountReceived} 
                      onChange={(e) => setAmountReceived(e.target.value)} 
                      className="w-full border-2 border-blue-400 rounded-xl px-4 py-3 text-3xl font-black text-center text-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 mb-3" 
                      placeholder="0"
                    />
                    
                    {/* 🟢 CÁC NÚT MỆNH GIÁ TIỀN NHANH */}
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {[10000, 20000, 50000, 100000, 200000, 500000].map(amount => (
                        <button
                          key={amount}
                          onClick={() => setAmountReceived(amount.toString())}
                          className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-sm transition-colors border border-slate-200"
                        >
                          {amount.toLocaleString('vi-VN')}
                        </button>
                      ))}
                    </div>
                    
                    <div className="flex gap-2 mb-4">
                      <button
                        onClick={() => setAmountReceived(totalAmount.toString())}
                        className="flex-1 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-bold text-sm transition-colors border border-blue-200"
                      >
                        Khách đưa đủ
                      </button>
                      <button
                        onClick={() => setAmountReceived('')}
                        className="px-4 py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg font-bold text-sm transition-colors border border-rose-200"
                      >
                        Xóa
                      </button>
                    </div>

                    {Number(amountReceived) >= totalAmount && (
                      <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg flex justify-between items-center">
                        <span className="text-emerald-700 font-semibold">Tiền thừa trả khách:</span>
                        <span className="text-xl font-black text-emerald-600">{(Number(amountReceived) - totalAmount).toLocaleString('vi-VN')} đ</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsCheckoutOpen(false)} className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button onClick={handleCheckout} disabled={isProcessing || (paymentMethod === 'CASH' && Number(amountReceived) < totalAmount)} className="px-6 py-2.5 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 shadow-sm">
                {isProcessing ? <Loader2 className="animate-spin" size={18} /> : null}
                {isProcessing ? 'Đang xử lý...' : 'Hoàn tất thu tiền'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}