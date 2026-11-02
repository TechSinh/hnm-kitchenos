import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Utensils, Coffee, Soup, Search, ShoppingCart, Trash2, Plus, Minus,
  CreditCard, Banknote, QrCode, User, CheckCircle, X, Printer,
  LayoutGrid, RotateCcw, AlertCircle, Users, Contact
} from 'lucide-react';
import { useERP } from '../../contexts/ERPContext';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { formatMoney } from '../../utils/formatters';

const CATEGORIES = [
  { id: 'ALL', name: 'Tất cả món', icon: LayoutGrid },
  { id: 'COM', name: 'Cơm', icon: Utensils },
  { id: 'PHO', name: 'Phở', icon: Soup },
  { id: 'BUN', name: 'Bún Chả', icon: Utensils },
  { id: 'CHAO', name: 'Cháo', icon: Soup },
  { id: 'CAFE', name: 'Cafe & Nước Ép', icon: Coffee },
];

const CUSTOMER_TYPES = [
  { id: 'GUEST', label: 'Khách lẻ', icon: User },
  { id: 'DOCTOR', label: 'Y Bác sĩ', icon: Contact },
  { id: 'STAFF', label: 'Nhân viên', icon: Users },
];

const FALLBACK_MENU = [
  { id: 'C01', cat: 'COM', name: 'Cơm sườn nướng', keywords: 'com suon cs', price: 45000, stock: 20, hasModifiers: false, icon: '🍛' },
  { 
    id: 'P01', cat: 'PHO', name: 'Phở Bò', keywords: 'pho bo pb', price: 40000, stock: 50, hasModifiers: true, icon: '🍜',
    modifiers: [{ group: 'Loại thịt', options: ['Tái', 'Chín', 'Nạm'] }, { group: 'Kích cỡ', options: ['Tiêu chuẩn', 'Lớn (+10k)'] }]
  },
  { id: 'CF01', cat: 'CAFE', name: 'Cafe sữa đá', keywords: 'cafe sua cf', price: 25000, stock: 99, hasModifiers: false, icon: '🥤' }
];

export default function Floor2POSScreen() {
  const { posMenu, refreshAll } = useERP();
  const { userProfile } = useAuth();
  const searchRef = useRef(null);

  const [activeCat, setActiveCat] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [customerType, setCustomerType] = useState('GUEST');
  
  const [modifierItem, setModifierItem] = useState(null);
  const [selectedModifiers, setSelectedModifiers] = useState({});
  const [showPayment, setShowPayment] = useState(false);
  const [payMethod, setPayMethod] = useState('CASH');
  const [cashReceived, setCashReceived] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState(null);

  const displayMenu = posMenu.length > 0 ? posMenu : FALLBACK_MENU;

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredMenu = useMemo(() => {
    return displayMenu.filter(item => {
      const matchCat = activeCat === 'ALL' || item.cat === activeCat;
      const matchSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.keywords?.includes(searchTerm.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [displayMenu, activeCat, searchTerm]);

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'F4') { e.preventDefault(); if (cart.length > 0) { setPayMethod('CASH'); setShowPayment(true); } }
      if (e.key === 'F9') { e.preventDefault(); if (cart.length > 0) { handleProcessPayment(); } }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  const handleItemClick = useCallback((item) => {
    if (item.stock <= 0) return showToast('Món này đã hết hàng!', 'error');
    
    if (item.hasModifiers) {
      setModifierItem(item);
      const defaultMods = {};
      item.modifiers.forEach(m => defaultMods[m.group] = m.options[0]);
      setSelectedModifiers(defaultMods);
    } else {
      addToCart(item, {});
    }
  }, []);

  const addToCart = (item, mods) => {
    const modString = Object.values(mods).join('_');
    const cartItemId = `${item.id}_${modString}`;
    
    let extraPrice = 0;
    if (mods['Kích cỡ'] === 'Lớn (+10k)') extraPrice += 10000;
    const finalPrice = item.price + extraPrice;

    setCart(prev => {
      const existing = prev.find(i => i.cartItemId === cartItemId);
      if (existing) {
        return prev.map(i => i.cartItemId === cartItemId ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...item, cartItemId, price: finalPrice, basePrice: item.price, qty: 1, mods }];
    });
  };

  const updateQty = (cartItemId, delta) => {
    setCart(prev => prev.map(item => {
      if (item.cartItemId === cartItemId) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : item;
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeItem = (cartItemId) => setCart(prev => prev.filter(i => i.cartItemId !== cartItemId));
  const clearCart = () => { setCart([]); setShowPayment(false); };

  const handleProcessPayment = async () => {
    if (cart.length === 0 || isProcessing) return;
    if (payMethod === 'CASH' && Number(cashReceived) < cartTotal) return showToast('Khách đưa chưa đủ tiền!', 'error');

    setIsProcessing(true);
    const transactionData = {
      cashier_id: userProfile?.user_id || null,
      customer_type: customerType,
      payment_method: payMethod,
      total_amount: cartTotal,
      items_json: cart,
      created_at: new Date().toISOString()
    };

    try {
      // Cố gắng lưu vào Supabase
      const { error } = await supabase.from('sales_transactions').insert([transactionData]);
      if (error) throw error;
      
      showToast(`Đã thu ${formatMoney(cartTotal)} thành công!`);
      clearCart();
      refreshAll(); // Cập nhật lại tồn kho POS
    } catch (err) {
      console.error("Lỗi lưu Supabase:", err);
      // CƠ CHẾ OFFLINE QUEUE
      const offlineQueue = JSON.parse(localStorage.getItem('hnm_pos_offline_queue') || '[]');
      offlineQueue.push(transactionData);
      localStorage.setItem('hnm_pos_offline_queue', JSON.stringify(offlineQueue));
      
      showToast('Mất kết nối! Đã lưu đơn Offline.', 'error');
      clearCart();
    } finally {
      setIsProcessing(false);
    }
  };

  const changeAmount = Number(cashReceived) - cartTotal;

  return (
    <div className="h-screen bg-slate-100 flex flex-col overflow-hidden font-sans select-none">
      {toast && (
        <div className={`fixed top-6 right-6 z-[200] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-bold animate-fadeIn ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`}>
          {toast.msg}
        </div>
      )}

      <header className="bg-white border-b border-slate-200 h-16 px-4 flex items-center justify-between shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3 w-1/3">
          <div className="bg-blue-600 p-2 rounded-lg text-white shadow-md"><Utensils className="w-5 h-5" /></div>
          <div>
            <h1 className="font-bold text-lg text-slate-800 leading-tight">POS Tầng 2</h1>
            <p className="text-[11px] text-slate-500 font-bold">Thu ngân: <span className="text-blue-600">{userProfile?.full_name || 'POS-T2-01'}</span></p>
          </div>
        </div>
        <div className="relative w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input ref={searchRef} type="text" placeholder="Tìm món (F2)..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-12 py-2 bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-xl text-sm font-semibold outline-none transition-all" />
        </div>
        <div className="w-1/3 flex justify-end items-center gap-4">
          <div className="bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200 flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase">Đơn hiện tại:</span>
            <span className="text-lg font-black text-slate-800">#{Math.floor(Math.random() * 900) + 100}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <div className="flex-[2] flex flex-col min-w-0 bg-slate-50">
          <div className="p-3 bg-white border-b border-slate-200 shrink-0 overflow-x-auto no-scrollbar flex gap-2">
            {CATEGORIES.map(cat => {
              const Icon = cat.icon;
              const isActive = activeCat === cat.id;
              return (
                <button key={cat.id} onClick={() => setActiveCat(cat.id)} className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-150 border-2 ${isActive ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-[1.02]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} /> {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 pt-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredMenu.map(item => (
                <button key={item.id} onClick={() => handleItemClick(item)} disabled={item.stock <= 0} className={`bg-white p-3 rounded-2xl border-2 shadow-sm text-left flex flex-col justify-between h-32 relative overflow-hidden transition-all group ${item.stock <= 0 ? 'opacity-50 border-slate-200 cursor-not-allowed grayscale' : 'border-transparent hover:border-blue-400 hover:shadow-lg active:scale-95'}`}>
                  <div className="flex justify-between items-start">
                    <span className="text-3xl">{item.icon || '🍽️'}</span>
                    {item.stock <= 0 ? (
                      <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded">Hết</span>
                    ) : item.stock < 10 ? (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded">Còn {item.stock}</span>
                    ) : null}
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 text-sm leading-tight line-clamp-2 mb-1 group-hover:text-blue-700">{item.name}</div>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-600 font-black">{formatMoney(item.price)}</span>
                      {item.hasModifiers && <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">Tùy chọn</span>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 max-w-[420px] bg-white border-l border-slate-200 flex flex-col shadow-[-10px_0_20px_-10px_rgba(0,0,0,0.05)] z-10 shrink-0">
          <div className="p-3 border-b border-slate-100 bg-slate-50/50">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-black text-slate-800 flex items-center gap-2 text-lg"><ShoppingCart className="w-5 h-5 text-blue-600" /> Giỏ hàng {totalItems > 0 && <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">{totalItems}</span>}</h2>
              {cart.length > 0 && (<button onClick={clearCart} className="text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 px-2 py-1 rounded flex items-center gap-1 transition"><RotateCcw className="w-3 h-3" /> Xóa</button>)}
            </div>
            <div className="flex gap-1 bg-slate-200/60 p-1 rounded-xl">
              {CUSTOMER_TYPES.map(type => {
                const Icon = type.icon;
                return (
                  <button key={type.id} onClick={() => setCustomerType(type.id)} className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${customerType === type.id ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}>
                    <Icon className="w-3.5 h-3.5" /> {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/30">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400"><ShoppingCart className="w-16 h-16 mb-3 opacity-20" /><p className="text-sm font-bold">Giỏ hàng trống</p></div>
            ) : (
              cart.map(item => (
                <div key={item.cartItemId} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm animate-fadeIn">
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex-1 pr-2">
                      <span className="font-bold text-slate-800 text-sm leading-tight block">{item.name}</span>
                      {Object.keys(item.mods).length > 0 && (<span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded inline-block mt-1">{Object.values(item.mods).join(' • ')}</span>)}
                    </div>
                    <button onClick={() => removeItem(item.cartItemId)} className="text-slate-300 hover:text-red-500 transition p-1"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm font-black text-blue-600">{formatMoney(item.price)}</span>
                    <div className="flex items-center gap-1 bg-slate-100 rounded-lg border border-slate-200 p-1">
                      <button onClick={() => updateQty(item.cartItemId, -1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition"><Minus className="w-4 h-4" /></button>
                      <span className="w-8 text-center font-black text-sm">{item.qty}</span>
                      <button onClick={() => updateQty(item.cartItemId, 1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-md shadow-sm text-slate-600 hover:text-blue-600 active:scale-90 transition"><Plus className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-slate-200 bg-white shadow-[0_-5px_15px_-5px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-4">
              <span className="text-slate-500 font-bold uppercase tracking-wider text-xs">Tổng cộng</span>
              <span className="text-3xl font-black text-slate-800">{formatMoney(cartTotal)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <button onClick={() => { setPayMethod('CASH'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50"><Banknote className="w-5 h-5 mb-1 text-emerald-600" /><span className="text-xs font-bold">Tiền mặt</span></button>
              <button onClick={() => { setPayMethod('QR'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50"><QrCode className="w-5 h-5 mb-1 text-blue-600" /><span className="text-xs font-bold">Chuyển khoản</span></button>
              <button onClick={() => { setPayMethod('CARD'); setShowPayment(true); }} disabled={cart.length===0} className="flex flex-col items-center justify-center p-2 rounded-xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-600 transition disabled:opacity-50"><CreditCard className="w-5 h-5 mb-1 text-purple-600" /><span className="text-xs font-bold">Thẻ NV</span></button>
            </div>
            <button onClick={() => { setPayMethod('CASH'); setShowPayment(true); }} disabled={cart.length === 0} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg shadow-lg shadow-blue-600/30 hover:bg-blue-700 disabled:bg-slate-300 disabled:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2"><Printer className="w-5 h-5" /> THANH TOÁN & IN BILL <span className="bg-blue-700 px-2 py-0.5 rounded text-xs ml-2">F9</span></button>
          </div>
        </div>
      </main>

      {modifierItem && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white"><h3 className="font-bold text-lg">{modifierItem.name}</h3><button onClick={() => setModifierItem(null)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button></div>
            <div className="p-5 space-y-5">
              {modifierItem.modifiers.map((modGroup, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{modGroup.group}</label>
                  <div className="flex flex-wrap gap-2">
                    {modGroup.options.map(opt => {
                      const isSelected = selectedModifiers[modGroup.group] === opt;
                      return (
                        <button key={opt} onClick={() => setSelectedModifiers(prev => ({ ...prev, [modGroup.group]: opt }))} className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${isSelected ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{opt} {isSelected && <CheckCircle className="w-4 h-4 inline ml-1" />}</button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50"><button onClick={() => { addToCart(modifierItem, selectedModifiers); setModifierItem(null); }} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition">Xác nhận - {formatMoney(modifierItem.price)}</button></div>
          </div>
        </div>
      )}

      {showPayment && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">{payMethod === 'CASH' ? <Banknote className="w-5 h-5 text-emerald-400"/> : payMethod === 'QR' ? <QrCode className="w-5 h-5 text-blue-400"/> : <CreditCard className="w-5 h-5 text-purple-400"/>} Thanh toán</h3>
              <button onClick={() => setShowPayment(false)} className="hover:text-red-400 p-1 bg-slate-800 rounded-lg"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <div className="text-center mb-6"><div className="text-sm font-bold text-slate-500 uppercase mb-1">Cần thu</div><div className="text-4xl font-black text-blue-700">{formatMoney(cartTotal)}</div></div>
              {payMethod === 'CASH' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Khách đưa</label>
                    <input type="number" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} className="w-full text-right text-3xl font-black px-4 py-3 border-2 border-slate-300 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all" placeholder="0" autoFocus />
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[50000, 100000, 200000, 500000].map(amount => (<button key={amount} onClick={() => setCashReceived(amount.toString())} className="py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-700 border border-slate-300 transition active:scale-95">{amount / 1000}K</button>))}
                  </div>
                  <button onClick={() => setCashReceived(cartTotal.toString())} className="w-full py-2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded-lg text-sm font-bold transition">Khách đưa đủ tiền</button>
                  {cashReceived !== '' && (
                    <div className={`p-3 rounded-xl flex justify-between items-center mt-2 ${changeAmount < 0 ? 'bg-red-50 text-red-700 border-2 border-red-200' : 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200'}`}>
                      <span className="font-bold text-sm uppercase">{changeAmount < 0 ? 'Còn thiếu' : 'Tiền thừa'}</span>
                      <span className="text-2xl font-black">{formatMoney(Math.abs(changeAmount))}</span>
                    </div>
                  )}
                </div>
              )}
              {payMethod === 'QR' && (<div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 animate-fadeIn"><QrCode className="w-32 h-32 text-slate-800 mb-3" /><p className="text-sm font-bold text-slate-700">Quét mã VietQR</p><p className="text-xs text-slate-500 mt-1">Vietcombank - HNM Kitchen</p></div>)}
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2">
              <button onClick={() => setShowPayment(false)} className="px-6 py-3 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition">Hủy</button>
              <button onClick={handleProcessPayment} disabled={(payMethod === 'CASH' && Number(cashReceived) < cartTotal) || isProcessing} className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-md transition disabled:opacity-50 flex items-center justify-center gap-2">{isProcessing ? 'Đang xử lý...' : <><CheckCircle className="w-5 h-5" /> HOÀN TẤT (F9)</>}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}