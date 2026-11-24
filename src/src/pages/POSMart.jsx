import React, { useState, useEffect, useMemo } from 'react';
import { Search, ShoppingCart, Plus, Minus, Trash2, CreditCard, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function POSMart() {
  const [loading, setLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);

  // 1. Lấy danh sách sản phẩm từ Database
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name', { ascending: true });
      
      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      toast.error("Lỗi tải sản phẩm: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // 2. Logic Giỏ hàng
  const addToCart = (product) => {
    if (product.stock_quantity <= 0) {
      return toast.warning("Sản phẩm này đã hết hàng!");
    }
    
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        // Kiểm tra không cho thêm quá số lượng tồn kho
        if (existing.quantity >= product.stock_quantity) {
          toast.warning(`Chỉ còn ${product.stock_quantity} ${product.unit} trong kho!`);
          return prev;
        }
        return prev.map(item => 
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === productId);
      if (existing.quantity === 1) {
        return prev.filter(item => item.product.id !== productId);
      }
      return prev.map(item => 
        item.product.id === productId ? { ...item, quantity: item.quantity - 1 } : item
      );
    });
  };

  const deleteFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  // 3. Tính tổng tiền
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }, [cart]);

  const cartItemsCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // 4. Thanh toán (Lưu hóa đơn & Trừ kho)
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCheckingOut(true);
    
    try {
      // Duyệt qua từng món trong giỏ để trừ kho và lưu lịch sử
      for (const item of cart) {
        // Lưu vào bảng sales_transactions (Dựa theo cấu trúc file test cũ của bạn)
        const { error: salesError } = await supabase.from('sales_transactions').insert([{
          item_name: item.product.name,
          quantity: item.quantity,
          unit_price: item.product.price,
          total_price: item.product.price * item.quantity,
          payment_method: 'CASH'
        }]);
        
        if (salesError) throw salesError;

        // Trừ tồn kho trong bảng products
        const newStock = item.product.stock_quantity - item.quantity;
        const { error: stockError } = await supabase
          .from('products')
          .update({ stock_quantity: newStock })
          .eq('id', item.product.id);
          
        if (stockError) throw stockError;
      }

      toast.success(`Thanh toán thành công! Tổng thu: ${formatMoney(cartTotal)}`);
      setCart([]); // Xóa giỏ hàng
      fetchProducts(); // Load lại danh sách sản phẩm mới
      
    } catch (err) {
      toast.error("Lỗi thanh toán: " + err.message);
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Lọc sản phẩm theo ô tìm kiếm
  const filteredProducts = products.filter(p => 
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-50 overflow-hidden font-sans">
      
      {/* KHU VỰC TRÁI: DANH SÁCH SẢN PHẨM */}
      <div className="flex-1 flex flex-col h-full bg-white">
        {/* Thanh tìm kiếm */}
        <div className="p-4 border-b flex items-center gap-4 bg-white shrink-0">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Tìm tên hàng hoá mã vạch..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <button className="text-blue-600 font-semibold hover:bg-blue-50 px-4 py-2 rounded-lg transition">
            Quản lý danh mục
          </button>
        </div>

        {/* Lưới sản phẩm */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {loading ? (
            <div className="flex items-center justify-center h-full text-slate-400">
              <Loader2 className="animate-spin mr-2" /> Đang tải sản phẩm...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <ShoppingCart size={48} className="mb-4 opacity-50" />
              <p>Không tìm thấy sản phẩm.</p>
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
                  {/* Ảnh (nếu có) */}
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
                    <button className="bg-blue-50 text-blue-600 p-1.5 rounded-lg hover:bg-blue-100">
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KHU VỰC PHẢI: GIỎ HÀNG */}
      <div className="w-[380px] bg-white border-l flex flex-col h-full shrink-0 shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.1)]">
        {/* Header Giỏ hàng */}
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2 font-bold text-slate-800 text-lg">
            <ShoppingCart size={20} className="text-blue-600" /> Giỏ hàng
          </div>
          <span className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-full text-sm">
            {cartItemsCount} món
          </span>
        </div>

        {/* Danh sách món trong giỏ */}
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
                  <button onClick={() => deleteFromCart(item.product.id)} className="text-red-400 hover:text-red-600 p-1">
                    <Trash2 size={16} />
                  </button>
                </div>
                
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-3 bg-slate-100 rounded-lg p-1 border">
                    <button onClick={() => removeFromCart(item.product.id)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600">
                      <Minus size={14} />
                    </button>
                    <span className="font-bold text-sm w-6 text-center">{item.quantity}</span>
                    <button onClick={() => addToCart(item.product)} className="p-1 hover:bg-white rounded shadow-sm text-slate-600">
                      <Plus size={14} />
                    </button>
                  </div>
                  <p className="font-bold text-blue-600">{formatMoney(item.product.price * item.quantity)}</p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Thanh toán */}
        <div className="p-5 border-t bg-white shrink-0">
          <div className="flex justify-between items-end mb-4">
            <span className="text-slate-500 font-semibold">Tổng cộng:</span>
            <span className="text-2xl font-bold text-blue-600">{formatMoney(cartTotal)}</span>
          </div>
          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || isCheckingOut}
            className="w-full bg-blue-600 text-white py-3.5 rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
          >
            {isCheckingOut ? <Loader2 className="animate-spin" /> : <CreditCard />}
            {isCheckingOut ? 'Đang xử lý...' : 'THANH TOÁN'}
          </button>
        </div>
      </div>

    </div>
  );
}