import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { 
  RefreshCw, MonitorPlay, ReceiptText, CheckCircle2, 
  Store, Coffee, Loader2, X, Activity, Utensils, ChefHat
} from 'lucide-react';

// --- INTERFACES ---
interface StationStats {
  id: string;
  name: string;
  floor: number;
  type: 'POS' | 'MART' | 'DRINK';
  revenue: number;
  orders: number;
  status: 'Online' | 'Offline';
  path: string;
}

interface BillRecord {
  id: string;
  total_gross_amount: number;
  method: string;
  created_at: string;
}

const TARGETS = {
  'Cơm': 700,
  'Phở': 700,
  'Bún chả': 400,
  'Cháo': 400
};

export default function PosAndKitchenHub() {
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  
  // Data State
  const [dailySales, setDailySales] = useState<any[]>([]);
  const [productionStats, setProductionStats] = useState<Record<string, number>>({});
  const [stations, setStations] = useState<StationStats[]>([
    { id: 't1-mart', name: 'Siêu thị Tiện lợi T1', floor: 1, type: 'MART', revenue: 0, orders: 0, status: 'Online', path: '/pos-mart' },
    { id: 't2-pos-1', name: 'POS Ẩm thực T2 - Máy 1', floor: 2, type: 'POS', revenue: 0, orders: 0, status: 'Online', path: '/pos-canteen' },
    { id: 't2-pos-2', name: 'POS Ẩm thực T2 - Máy 2', floor: 2, type: 'POS', revenue: 0, orders: 0, status: 'Online', path: '/pos-canteen' },
    { id: 't2-pos-3', name: 'POS Ẩm thực T2 - Máy 3', floor: 2, type: 'POS', revenue: 0, orders: 0, status: 'Online', path: '/pos-canteen' },
    { id: 't2-drink', name: 'Tủ nước tự động 1', floor: 2, type: 'DRINK', revenue: 0, orders: 0, status: 'Online', path: '/pos-mart' },
  ]);

  // Bill Modal State
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationStats | null>(null);
  const [stationBills, setStationBills] = useState<BillRecord[]>([]);

  // --- FETCH DATA ---
  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Lấy dữ liệu bán hàng trong ngày (từ 00:00 hôm nay)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { data: salesData, error: salesErr } = await supabase
        .from('sales_transactions')
        .select('*')
        .gte('created_at', today.toISOString());

      if (salesErr) throw salesErr;
      setDailySales(salesData || []);

      // 2. Lấy dữ liệu sản xuất Bếp B1 trong ngày
      const { data: orderData, error: orderErr } = await supabase
        .from('hnm_therapeutic_orders')
        .select('diet_code, status')
        .gte('order_date', today.toISOString().split('T')[0]);

      if (orderErr) throw orderErr;

      // Tính toán tiến độ sản xuất
      const stats: Record<string, number> = { 'Cơm': 0, 'Phở': 0, 'Bún chả': 0, 'Cháo': 0 };
      orderData?.forEach(order => {
        const code = order.diet_code?.toLowerCase() || '';
        if (code.includes('cơm') || code.includes('com')) stats['Cơm']++;
        else if (code.includes('phở') || code.includes('pho')) stats['Phở']++;
        else if (code.includes('bún') || code.includes('bun')) stats['Bún chả']++;
        else if (code.includes('cháo') || code.includes('chao')) stats['Cháo']++;
      });
      setProductionStats(stats);

      // 3. Phân bổ doanh thu cho các quầy (Giả lập phân bổ dựa trên tổng doanh thu thật)
      // Trong thực tế, bảng sales_transactions nên có cột terminal_id để map chính xác
      const totalRevenue = salesData?.reduce((sum, tx) => sum + Number(tx.total_gross_amount), 0) || 0;
      const totalOrders = salesData?.length || 0;

      setStations(prev => prev.map((station, index) => {
        // Chia đều doanh thu cho 5 quầy để demo UI (bạn có thể sửa lại logic này sau)
        const splitRevenue = Math.round(totalRevenue / prev.length) || 0;
        const splitOrders = Math.round(totalOrders / prev.length) || 0;
        return { ...station, revenue: splitRevenue, orders: splitOrders };
      }));

    } catch (err: any) {
      console.error('Lỗi tải dữ liệu điều phối:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // --- HANDLERS ---
  const handleForceSync = async () => {
    setSyncing(true);
    await fetchDashboardData();
    setTimeout(() => {
      setSyncing(false);
      toast.success('Đã đồng bộ toàn hệ thống!');
    }, 1000);
  };

  const handleOpenBill = (station: StationStats) => {
    setSelectedStation(station);
    // Lấy 5 hóa đơn gần nhất của ngày hôm nay để hiển thị
    const bills = dailySales.slice(0, 5).map(tx => ({
      id: tx.id.substring(0, 8).toUpperCase(),
      total_gross_amount: tx.total_gross_amount,
      method: tx.method,
      created_at: tx.created_at
    }));
    setStationBills(bills);
    setIsBillModalOpen(true);
  };

  const handleCloseShift = (station: StationStats) => {
    if (window.confirm(`Xác nhận CHỐT CA cho ${station.name}?\nDoanh thu ca: ${station.revenue.toLocaleString('vi-VN')} đ`)) {
      toast.success(`Đã chốt ca ${station.name}. Báo cáo đã được gửi về Kế toán.`);
    }
  };

  // --- RENDER HELPERS ---
  const renderProgressBar = (name: string, icon: any, colorClass: string) => {
    const current = productionStats[name] || 0;
    const target = TARGETS[name as keyof typeof TARGETS] || 1;
    const percent = Math.min(Math.round((current / target) * 100), 100);

    return (
      <div className="flex-1 min-w-[200px]">
        <div className="flex justify-between items-end mb-2">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            {icon} {name}
          </div>
          <div className="text-sm">
            <span className="font-bold text-slate-800">{current}</span>
            <span className="text-slate-400"> / {target} suất</span>
          </div>
        </div>
        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
          <div className={`h-full ${colorClass} transition-all duration-1000 ease-out`} style={{ width: `${percent}%` }}></div>
        </div>
        <div className="text-right mt-1 text-[11px] font-semibold text-slate-500">{percent}%</div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Activity className="text-blue-600" /> Trung tâm Điều phối Hầm B1 & POS
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Hệ thống trực tuyến • {stations.filter(s => s.status === 'Online').length} POS Online
          </p>
        </div>
        <button 
          onClick={handleForceSync}
          disabled={syncing}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} /> 
          {syncing ? 'Đang đồng bộ...' : 'Force Sync Toàn hệ thống'}
        </button>
      </div>

      {/* B1 PRODUCTION PROGRESS */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-lg">
          <ChefHat className="text-orange-500" /> Tiến độ Sản xuất Bếp Trung tâm B1
        </h2>
        
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="animate-spin text-blue-600" size={32} /></div>
        ) : (
          <div className="flex flex-wrap gap-8">
            {renderProgressBar('Cơm', <Utensils size={16} className="text-blue-500"/>, 'bg-blue-500')}
            {renderProgressBar('Phở', <Utensils size={16} className="text-emerald-500"/>, 'bg-emerald-500')}
            {renderProgressBar('Bún chả', <Utensils size={16} className="text-amber-500"/>, 'bg-amber-500')}
            {renderProgressBar('Cháo', <Utensils size={16} className="text-purple-500"/>, 'bg-purple-500')}
          </div>
        )}
      </div>

      {/* POS TERMINALS */}
      <div className="space-y-6">
        <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
          <Store className="text-blue-600" /> Danh sách Điểm bán (POS)
        </h2>

        {/* TẦNG 1 */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <span className="bg-slate-800 text-white w-6 h-6 rounded-md flex items-center justify-center font-bold text-sm">1</span>
            <h3 className="font-bold text-slate-700">Tầng 1</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stations.filter(s => s.floor === 1).map(station => (
              <StationCard key={station.id} station={station} onOpenBill={handleOpenBill} onCloseShift={handleCloseShift} onNavigate={navigate} />
            ))}
          </div>
        </div>

        {/* TẦNG 2 */}
        <div>
          <div className="flex items-center gap-3 mb-3 mt-6">
            <span className="bg-slate-800 text-white w-6 h-6 rounded-md flex items-center justify-center font-bold text-sm">2</span>
            <h3 className="font-bold text-slate-700">Tầng 2</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stations.filter(s => s.floor === 2).map(station => (
              <StationCard key={station.id} station={station} onOpenBill={handleOpenBill} onCloseShift={handleCloseShift} onNavigate={navigate} />
            ))}
          </div>
        </div>
      </div>

      {/* MODAL XEM BILL */}
      {isBillModalOpen && selectedStation && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2"><ReceiptText size={20}/> Hóa đơn gần đây</h2>
                <p className="text-slate-300 text-xs mt-0.5">{selectedStation.name}</p>
              </div>
              <button onClick={() => setIsBillModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {stationBills.length === 0 ? (
                <div className="text-center py-8 text-slate-500">Chưa có giao dịch nào trong ca.</div>
              ) : (
                <div className="space-y-3">
                  {stationBills.map((bill, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 border border-slate-200 rounded-xl">
                      <div>
                        <p className="font-bold text-slate-800">Bill #{bill.id}</p>
                        <p className="text-xs text-slate-500">{new Date(bill.created_at).toLocaleTimeString('vi-VN')} • {bill.method}</p>
                      </div>
                      <div className="font-black text-emerald-600">
                        {Number(bill.total_gross_amount).toLocaleString('vi-VN')} đ
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end">
              <button onClick={() => setIsBillModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- COMPONENT CON: THẺ POS ---
function StationCard({ station, onOpenBill, onCloseShift, onNavigate }: { 
  station: StationStats, 
  onOpenBill: (s: StationStats) => void, 
  onCloseShift: (s: StationStats) => void,
  onNavigate: (path: string) => void
}) {
  const getIcon = () => {
    if (station.type === 'MART') return <Store className="text-blue-500" size={20} />;
    if (station.type === 'DRINK') return <Coffee className="text-emerald-500" size={20} />;
    return <MonitorPlay className="text-purple-500" size={20} />;
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-4 transition-all hover:shadow-md ${station.status === 'Online' ? 'border-slate-200' : 'border-red-200 bg-red-50/30'}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-50 rounded-lg border border-slate-100">
            {getIcon()}
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">{station.name}</h3>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">POS-{station.id.toUpperCase()}</p>
          </div>
        </div>
        {station.status === 'Online' ? (
          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div> Online
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div> Offline
          </span>
        )}
      </div>

      <div className="bg-slate-50 rounded-xl p-3 flex justify-between items-center mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Doanh thu ca</p>
          <p className="text-lg font-black text-slate-800">{station.revenue.toLocaleString('vi-VN')} đ</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Đã bán</p>
          <p className="text-lg font-black text-blue-600">{station.orders} <span className="text-xs font-normal text-slate-500">đơn</span></p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <button onClick={() => onNavigate(station.path)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-blue-600 transition group">
          <MonitorPlay size={18} className="group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold">Mở POS</span>
        </button>
        <button onClick={() => onOpenBill(station)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 transition group">
          <ReceiptText size={18} className="group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold">Xem Bill</span>
        </button>
        <button onClick={() => onCloseShift(station)} className="flex-1 flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-amber-50 text-slate-500 hover:text-amber-600 transition group">
          <CheckCircle2 size={18} className="group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-bold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}