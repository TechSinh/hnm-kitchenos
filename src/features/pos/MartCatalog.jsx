import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ShoppingCart, Plus, Minus, Trash2, CreditCard, Printer, PauseCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { usePOSShortcuts } from '../../hooks/usePOSShortcuts';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function MartCatalog() {
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // 1. Lấy dữ liệu bằng React Query
  const { data: products = [], isLoading, refetch } = useQuery({
    queryKey: ['pos-mart-products'],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').order('name');
      if (error) throw error;
      return data || [];
    }
  });

  // 2. Logic Giỏ hàng
  const addToCart = (product) => {
    if (product.stock_quantity <= 0) return toast.warning("Sản phẩm này đã hết hàng!");
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          toast.warning(`Chỉ còn ${product.stock_quantity} ${product.unit} trong kho!`);
          return prev;
        }
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === productId);
      if (existing.quantity === 1) return prev.filter(item => item.product.id !== productId);
      return prev.map(item => item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item);
    });
  };

  const clearCart = () => {
    if (cart.length > 0 && window.confirm("Xóa toàn bộ giỏ hàng?")) setCart([]);
  };

  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0), [cart]);
  const cartItemsCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  // 3. Thanh toán
  const handleCheckout = async () => {
    if (cart.length === 0) return toast.warning("Giỏ hàng trống!");
    setIsCheckingOut(true);
    try {
      for (const item of cart) {
        await supabase.from('sales_transactions').insert([{
          item_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.product.price,
          total_price: item.product.price * item.quantity,
          payment_method: 'CASH'
        }]);
        
        await supabase.from('products')
          .update({ stock_quantity: item.product.stock_quantity - item.quantity })
          .eq('id', item.product.id);
      }
      toast.success(`Thanh toán thành công: ${formatMoney(cartTotal)}`);
      setCart([]);
      refetch(); // Load lại tồn kho sau khi thanh toán
    } catch (err) {
      toast.error("Lỗi thanh toán: " + err.message);
    } finally {
      setIsCheckingOut(false);
    }
  };

  // 🟢 Kích hoạt Phím tắt
  const { searchRef } = usePOSShortcuts({
    onCheckout: handleCheckout,
    onClearCart: clearCart
  });

  const filteredProducts = products.filter(p => 
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-100 overflow-hidden font-sans">
      {/* CỘT TRÁI: SẢN PHẨM */}
      <div className="flex-1 flex flex-col h-full bg-white shadow-[4px_0_15px_-3px_rgba(0,0,0,0.1)] z-10">
        <div className="p-4 border-b flex items-center justify-between gap-4 bg-white shrink-0">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              ref={searchRef} 
              type="text" 
              placeholder="Tìm sản phẩm (Nhấn F2 để tìm nhanh)..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
            />
          </div>
          <div className="hidden md:flex text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-lg border">
            F2: Tìm | F9: Thanh toán | Esc: Xóa
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {[1,2,3,4,5,6,7,8,9,10].map(i => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <ShoppingCart size={64} className="mb-4 opacity-20" />
              <p className="text-lg font-medium text-slate-600">Không tìm thấy sản phẩm nào</p>
              <p className="text-sm mt-1">Vui lòng kiểm tra lại từ khóa tìm kiếm.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map(product => (
                <div 
                  key={product.id} 
                  onClick={() => addToCart(product)}
                  className={`bg-white p-3 rounded-xl border transition-all cursor-pointer flex flex-col h-full hover:shadow-md ${
                    product.stock_quantity <= 0 ? 'opacity-50 grayscale cursor-not-allowed border-slate-200' : 'border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="aspect-square bg-slate-100 rounded-lg mb-3 flex items-center justify-center text-slate-300">
                    <ShoppingCart size={32} />
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm line-clamp-2 mb-1">{product.name}</h3>
                  <p className="text-xs text-slate-500 mb-2">Mã: {product.sku || '---'}</p>
                  <div className="mt-auto flex justify-between items-end">
                    <div>
                      <p className="text-blue-600 font-bold">{formatMoney(product.price)}</p>
                      <p className="text-xs text-slate-500 mt-1">Tồn: {product.stock_quantity} {product.unit}</p>
                    </div>
                    <Button variant="primary" size="sm" className="rounded-lg p-2 h-auto"><Plus size={16} /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CỘT PHẢI: GIỎ HÀNG (Đồng bộ UI) */}
      <div className="w-[400px] bg-white flex flex-col h-full shrink-0">
        <div className="p-4 border-b bg-slate-800 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ShoppingCart size={20} /> Giỏ hàng
          </div>
          <span className="bg-blue-500 text-white font-bold px-3 py-1 rounded-full text-sm">
            {cartItemsCount} món
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <ShoppingCart size={64} className="mb-4 opacity-20" />
              <p>Chưa có món nào trong giỏ</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product.id} className="bg-white p-3 rounded-xl border shadow-sm flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm">{item.product.name}</h4>
                    <p className="text-xs text-slate-500">{formatMoney(item.product.price)} / {item.product.unit}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product.id)} className="text-red-400 hover:text-red-600 h-auto p-1"><Trash2 size={16} /></Button>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-3 bg-slate-100 rounded-lg p-1 border">
                    <Button variant="ghost" size="sm" onClick={() => removeFromCart(item.product.id)} className="h-6 w-6 p-0"><Minus size={14} /></Button>
                    <span className="font-bold text-sm w-6 text-center">{item.quantity}</span>
                    <Button variant="ghost" size="sm" onClick={() => addToCart(item.product)} className="h-6 w-6 p-0"><Plus size={14} /></Button>
                  </div>
                  <p className="font-bold text-blue-600">{formatMoney(item.product.price * item.quantity)}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t bg-white shrink-0 space-y-3">
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => toast.info('Đã tạm giữ hóa đơn!')}><PauseCircle size={16} className="mr-1"/> Tạm giữ</Button>
            <Button variant="secondary" className="flex-1" onClick={() => toast.info('Đang gửi lệnh in...')}><Printer size={16} className="mr-1"/> In bill</Button>
          </div>
          
          <div className="flex justify-between items-end">
            <span className="text-slate-500 font-semibold">Tổng cộng:</span>
            <span className="text-3xl font-bold text-blue-600">{formatMoney(cartTotal)}</span>
          </div>
          <Button 
            onClick={handleCheckout}
            disabled={cart.length === 0}
            isLoading={isCheckingOut}
            className="w-full py-4 text-lg rounded-xl shadow-lg"
          >
            <CreditCard className="mr-2" size={24} /> THANH TOÁN (F9)
          </Button>
        </div>
      </div>
    </div>
  );
}