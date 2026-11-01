import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, FileText, CheckCircle2, 
  Coffee, Utensils, ShoppingCart, Stethoscope, Store, Package, ChefHat, AlertTriangle
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

const mockKitchenProgress = [
  { name: 'Cơm', current: 520, total: 700, color: 'bg-blue-500' },
  { name: 'Phở', current: 580, total: 700, color: 'bg-emerald-500' },
  { name: 'Bún chả', current: 310, total: 400, color: 'bg-amber-500' },
  { name: 'Cháo', current: 340, total: 400, color: 'bg-purple-500' },
];

const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước' },
  
  // TẦNG 2
  { id: 'POS-T2-01', name: 'POS Ẩm thực T2 - Máy 1', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 80, lastSync: 'Vừa xong' },
  { id: 'POS-T2-02', name: 'POS Ẩm thực T2 - Máy 2', floor: 2, type: 'canteen', status: 'online', revenue: 3800000, orders: 70, lastSync: '1 giây trước' },
  { id: 'POS-T2-03', name: 'POS Ẩm thực T2 - Máy 3', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Queue: 5 bill' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai' },

  // TẦNG 4
  { id: 'POS-T4-VIP', name: 'Phòng cơm Y Bác sỹ', floor: 4, type: 'vip', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong' },
  { id: 'POS-T4-MART', name: 'Siêu thị Mini T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước' },
  { id: 'POS-T4-FOOD', name: 'Quầy Cơm/Phở/Chay T4', floor: 4, type: 'canteen', status: 'online', revenue: 4200000, orders: 95, lastSync: '1 giây trước' },
];

export default function PosAndKitchenHub() {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500);
  };

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Trung tâm Điều phối Hầm B1 & POS</h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> 8 POS + 2 Tủ: {onlineCount}/10 Online</span>
          </p>
        </div>
        <button onClick={handleForceSync} disabled={isSyncing} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70">
          <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
          {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Toàn hệ thống'}
        </button>
      </div>

      {/* KHỐI 1: TIẾN ĐỘ BẾP TRUNG TÂM B1 */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <ChefHat className="text-orange-500" /> Tiến độ Sản xuất Bếp Trung tâm Hầm B1
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {mockKitchenProgress.map((item, idx) => {
            const percent = Math.round((item.current / item.total) * 100);
            return (
              <div key={idx}>
                <div className="flex justify-between items-end mb-2">
                  <span className="font-bold text-slate-700">{item.name}</span>
                  <span className="text-sm font-semibold text-slate-500">{item.current} / {item.total} suất</span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full ${item.color} transition-all duration-500`} style={{ width: `${percent}%` }}></div>
                </div>
                <p className="text-right text-xs font-bold mt-1 text-slate-400">{percent}%</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* KHỐI 2: SƠ ĐỒ THIẾT BỊ THEO TẦNG */}
      <div className="space-y-8">
        {[1, 2, 4].map(floor => {
          const floorDevices = mockDevices.filter(d => d.floor === floor);
          return (
            <div key={floor}>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-slate-800 text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold">{floor}</div>
                <h2 className="text-lg font-bold text-slate-800">Tầng {floor}</h2>
                <div className="flex-1 h-px bg-slate-200 ml-2"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {floorDevices.map(device => <DeviceCard key={device.id} device={device} />)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'vip': return <Stethoscope size={20} className="text-pink-600" />;
      default: return <Utensils size={20} className="text-blue-600" />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>{getIcon()}</div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl mb-4 border border-slate-100">
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Doanh thu ca</p>
          <p className="font-bold text-slate-800 text-sm">{formatVND(device.revenue)}</p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500 mb-0.5">Đã bán</p>
          <p className="font-bold text-slate-800 text-sm">{device.orders} <span className="text-xs text-slate-400 font-normal">đơn</span></p>
        </div>
      </div>

      {device.type === 'vending' && (
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="font-semibold text-slate-700">Tồn kho: {device.stockDetail}</span>
            <span className={`font-bold ${isWarning ? 'text-red-600' : 'text-emerald-600'}`}>{device.stock}%</span>
          </div>
          <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
            <div className={`h-full ${isWarning ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${device.stock}%` }}></div>
          </div>
          {isWarning && (
            <button className="w-full mt-2 bg-red-50 text-red-600 border border-red-200 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition flex items-center justify-center gap-1">
              <AlertTriangle size={14} /> Cần nạp thêm nước
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 mt-auto pt-4 border-t border-slate-100">
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition" title="Mở màn hình POS">
          <Monitor size={16} />
          <span className="text-[10px] font-semibold">Mở POS</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-orange-600 transition" title="Xem bill vừa bán">
          <FileText size={16} />
          <span className="text-[10px] font-semibold">Xem Bill</span>
        </button>
        <button className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 transition" title="Chốt ca (Z-Report)">
          <CheckCircle2 size={16} />
          <span className="text-[10px] font-semibold">Chốt ca</span>
        </button>
      </div>
    </div>
  );
}