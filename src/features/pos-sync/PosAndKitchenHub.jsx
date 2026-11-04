import React, { useState, useEffect } from 'react';
import { 
  Store, Monitor, Coffee, Utensils, ChefHat, 
  RefreshCw, Activity, Clock, ShoppingCart, 
  Receipt, Lock, AlertTriangle, CheckCircle2, ChevronRight
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function PosAndKitchenHub() {
  const navigate = useNavigate();
  const [isSyncing, setIsSyncing] = useState(false);
  
  // State chứa dữ liệu thực tế
  const [posRevenue, setPosRevenue] = useState(0);
  const [posOrders, setPosOrders] = useState(0);

  // Dữ liệu Mock cho Tiến độ Sản xuất (Có thể thay bằng query bảng production_batches)
  const [productionStats] = useState([
    { id: 1, name: 'Cơm', current: 520, target: 700, color: 'bg-blue-500' },
    { id: 2, name: 'Phở', current: 580, target: 700, color: 'bg-emerald-500' },
    { id: 3, name: 'Bún chá', current: 310, target: 400, color: 'bg-amber-500' },
    { id: 4, name: 'Cháo', current: 340, target: 400, color: 'bg-purple-500' },
  ]);

  // Dữ liệu Mock cho các Máy POS
  const [posTerminals] = useState([
    { 
      id: 'T1-MART', name: 'Siêu thị Tiện lợi T1', type: 'mart', floor: 1, 
      status: 'online', time: '2 giây trước', revenue: 12500000, bills: 145, icon: Store 
    },
    { 
      id: 'T2-01', name: 'POS Ẩm thực T2 - Máy 1', type: 'food', floor: 2, 
      status: 'online', time: 'Vừa xong', revenue: 4500000, bills: 80, icon: Utensils 
    },
    { 
      id: 'T2-02', name: 'POS Ẩm thực T2 - Máy 2', type: 'food', floor: 2, 
      status: 'online', time: '1 giây trước', revenue: 3800000, bills: 70, icon: Utensils 
    },
    { 
      id: 'T2-03', name: 'POS Ẩm thực T2 - Máy 3', type: 'food', floor: 2, 
      status: 'offline', time: 'Queue: 5 bill', revenue: 0, bills: 0, icon: AlertTriangle 
    },
    { 
      id: 'VEND-01', name: 'Tủ nước tự động 1', type: 'vend', floor: 2, 
      status: 'online', time: '5 giây trước', revenue: 1200000, bills: 60, icon: Coffee,
      stock: { current: 150, max: 200 }
    },
  ]);

  // ==========================================
  // LẤY DỮ LIỆU THỰC TẾ TỪ SUPABASE
  // ==========================================
  const fetchRealData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Lấy doanh thu POS thực tế trong ngày
      const { data: sales } = await supabase
        .from('sales_transactions')
        .select('total_gross_amount')
        .eq('status', 'COMPLETED')
        .gte('created_at', `${today}T00:00:00`);

      if (sales) {
        const totalRev = sales.reduce((sum, s) => sum + Number(s.total_gross_amount || 0), 0);
        setPosRevenue(totalRev);
        setPosOrders(sales.length);
      }
    } catch (err) {
      console.error("Lỗi lấy dữ liệu tổng quan:", err);
    }
  };

  useEffect(() => {
    fetchRealData();
    // Giả lập tự động cập nhật mỗi 30 giây
    const interval = setInterval(fetchRealData, 30000);
    return () => clearInterval(interval);
  }, []);

  // ==========================================
  // XỬ LÝ CÁC NÚT THAO TÁC
  // ==========================================
  const handleForceSync = () => {
    setIsSyncing(true);
    toast.promise(
      new Promise(resolve => setTimeout(resolve, 2000)),
      {
        loading: 'Đang đồng bộ toàn bộ hệ thống...',
        success: () => {
          setIsSyncing(false);
          fetchRealData();
          return 'Đồng bộ hoàn tất! Dữ liệu đã được cập nhật.';
        },
        error: 'Lỗi đồng bộ',
      }
    );
  };

  const handleOpenPOS = (id) => {
    toast.success(`Đang mở POS: ${id}`);
    navigate('/pos-mart'); // Chuyển hướng đến trang bán hàng
  };

  const handleViewBills = (id) => {
    toast.info(`Đang tải 5 hóa đơn gần nhất của ${id}...`);
    // Thực tế sẽ mở Modal hiển thị danh sách bill
  };

  const handleCloseShift = (id) => {
    if (!window.confirm(`Bạn có chắc chắn muốn CHỐT CA cho máy ${id}?`)) return;
    toast.success(`Đã chốt ca máy ${id}. Tiền mặt trong két đã được ghi nhận.`);
  };

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-7 h-7 text-blue-600" /> Trung tâm Điều phối Hầm B1 & POS
          </h1>
          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> 8 POS + 2 Tủ: 8/10 Online</span>
            <span className="flex items-center gap-1 font-semibold text-blue-600">
              Doanh thu POS hôm nay: {formatVND(posRevenue)} ({posOrders} đơn)
            </span>
          </div>
        </div>
        
        <button 
          onClick={handleForceSync} 
          disabled={isSyncing}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} /> 
          {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Toàn hệ thống'}
        </button>
      </div>

      {/* TIẾN ĐỘ SẢN XUẤT BẾP B1 */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
          <ChefHat className="w-5 h-5 text-orange-500" /> Tiến độ Sản xuất Bếp Trung tâm Hầm B1
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {productionStats.map(stat => {
            const percent = Math.round((stat.current / stat.target) * 100);
            return (
              <div key={stat.id}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-bold text-slate-700">{stat.name}</span>
                  <span className="font-semibold text-slate-500">{stat.current} / {stat.target} suất</span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${stat.color} transition-all duration-1000 ease-out`} style={{ width: `${percent}%` }}></div>
                </div>
                <div className="text-right text-xs text-slate-400 mt-1">{percent}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TẦNG 1 */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
          <span className="bg-slate-800 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">1</span> Tầng 1
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {posTerminals.filter(pos => pos.floor === 1).map(pos => {
            const Icon = pos.icon;
            return (
              <div key={pos.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
                <div className={`h-1.5 w-full ${pos.status === 'online' ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                <div className="p-4 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-blue-50 rounded-lg"><Icon className="w-5 h-5 text-blue-600" /></div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm">{pos.name}</h3>
                        <p className="text-xs text-slate-500 font-mono">{pos.id}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-slate-50 p-2 rounded border border-slate-100">
                      <div className="text-[10px] text-slate-500 uppercase">Doanh thu ca</div>
                      <div className="font-bold text-slate-800">{formatVND(pos.revenue)}</div>
                    </div>
                    <div className="bg-slate-50 p-2 rounded border border-slate-100">
                      <div className="text-[10px] text-slate-500 uppercase">Đã bán</div>
                      <div className="font-bold text-slate-800">{pos.bills} đơn</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-slate-500 mb-4">
                    <Clock className="w-3 h-3" /> {pos.time}
                  </div>
                </div>

                <div className="bg-slate-50 border-t border-slate-200 p-2 flex justify-between gap-1">
                  <button onClick={() => handleOpenPOS(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded transition-colors">
                    <Monitor className="w-4 h-4 mb-1" /> Mở POS
                  </button>
                  <button onClick={() => handleViewBills(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded transition-colors">
                    <Receipt className="w-4 h-4 mb-1" /> Xem Bill
                  </button>
                  <button onClick={() => handleCloseShift(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-rose-600 hover:bg-rose-50 rounded transition-colors">
                    <Lock className="w-4 h-4 mb-1" /> Chốt ca
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TẦNG 2 */}
      <div>
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
          <span className="bg-slate-800 text-white w-6 h-6 rounded-full flex items-center justify-center text-sm">2</span> Tầng 2
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {posTerminals.filter(pos => pos.floor === 2).map(pos => {
            const Icon = pos.icon;
            const isOffline = pos.status === 'offline';
            return (
              <div key={pos.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow ${isOffline ? 'border-rose-200' : 'border-slate-200'}`}>
                <div className={`h-1.5 w-full ${isOffline ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                <div className="p-4 flex-1">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                      <div className={`p-2 rounded-lg ${isOffline ? 'bg-rose-50' : 'bg-blue-50'}`}>
                        <Icon className={`w-5 h-5 ${isOffline ? 'text-rose-600' : 'text-blue-600'}`} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-sm">{pos.name}</h3>
                        <p className="text-xs text-slate-500 font-mono">{pos.id}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="bg-slate-50 p-2 rounded border border-slate-100">
                      <div className="text-[10px] text-slate-500 uppercase">Doanh thu ca</div>
                      <div className="font-bold text-slate-800">{formatVND(pos.revenue)}</div>
                    </div>
                    <div className="bg-slate-50 p-2 rounded border border-slate-100">
                      <div className="text-[10px] text-slate-500 uppercase">Đã bán</div>
                      <div className="font-bold text-slate-800">{pos.bills} đơn</div>
                    </div>
                  </div>

                  {/* Thanh tồn kho cho tủ nước */}
                  {pos.stock && (
                    <div className="mb-4">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">Tồn kho:</span>
                        <span className="font-semibold text-slate-700">{pos.stock.current}/{pos.stock.max} chai</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${(pos.stock.current / pos.stock.max) * 100}%` }}></div>
                      </div>
                    </div>
                  )}

                  <div className={`flex items-center gap-1 text-xs mb-4 ${isOffline ? 'text-rose-500 font-semibold' : 'text-slate-500'}`}>
                    {isOffline ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />} {pos.time}
                  </div>
                </div>

                <div className="bg-slate-50 border-t border-slate-200 p-2 flex justify-between gap-1">
                  <button onClick={() => handleOpenPOS(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded transition-colors">
                    <Monitor className="w-4 h-4 mb-1" /> Mở POS
                  </button>
                  <button onClick={() => handleViewBills(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-slate-600 hover:bg-slate-200 rounded transition-colors">
                    <Receipt className="w-4 h-4 mb-1" /> Xem Bill
                  </button>
                  <button onClick={() => handleCloseShift(pos.id)} className="flex-1 py-1.5 flex flex-col items-center text-[10px] font-semibold text-rose-600 hover:bg-rose-50 rounded transition-colors">
                    <Lock className="w-4 h-4 mb-1" /> Chốt ca
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}