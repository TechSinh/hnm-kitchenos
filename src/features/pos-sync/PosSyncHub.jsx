import { useState } from 'react';
import { 
  RefreshCw, Wifi, WifiOff, Monitor, Play, FileText, 
  RotateCcw, AlertTriangle, Coffee, Utensils, ShoppingCart, 
  Stethoscope, Truck, CheckCircle2, ChevronRight
} from 'lucide-react';

const formatVND = (amount) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

// ==========================================
// MOCK DATA THIẾT BỊ ĐIỂM BÁN
// ==========================================
const mockDevices = [
  // TẦNG 1
  { id: 'POS-T1-MART', name: 'Siêu thị Tiện ích T1', floor: 1, type: 'mart', status: 'online', revenue: 12500000, orders: 145, lastSync: '2 giây trước', timeBadge: 'all' },
  
  // TẦNG 2
  { id: 'POS-T2-CAFE', name: 'Quầy Cafe & Nước ép', floor: 2, type: 'canteen', status: 'online', revenue: 3400000, orders: 85, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'VEND-T2-01', name: 'Tủ nước tự động 1', floor: 2, type: 'vending', status: 'online', revenue: 1200000, orders: 60, lastSync: '5 giây trước', stock: 75, stockDetail: '150/200 chai', timeBadge: 'all' },
  { id: 'VEND-T2-02', name: 'Tủ nước tự động 2', floor: 2, type: 'vending', status: 'warning', revenue: 800000, orders: 40, lastSync: '10 giây trước', stock: 15, stockDetail: '30/200 chai', timeBadge: 'all' },
  { id: 'POS-T2-CHAO', name: 'Quầy Cháo', floor: 2, type: 'canteen', status: 'online', revenue: 2100000, orders: 42, lastSync: '1 giây trước', timeBadge: 'all' },
  { id: 'POS-T2-BUNCHA', name: 'Quầy Bún Chả', floor: 2, type: 'canteen', status: 'online', revenue: 4500000, orders: 90, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T2-COMPHO', name: 'Quầy Bún-Phở & Cơm', floor: 2, type: 'canteen', status: 'offline', revenue: 0, orders: 0, lastSync: 'Mất kết nối (Queue: 3)', timeBadge: 'partial' },

  // TẦNG 4
  { id: 'POS-T4-MART', name: 'Siêu thị Tiện ích T4', floor: 4, type: 'mart', status: 'online', revenue: 8600000, orders: 110, lastSync: '3 giây trước', timeBadge: 'all' },
  { id: 'POS-T4-CAFE', name: 'Quầy Cafe T4', floor: 4, type: 'canteen', status: 'online', revenue: 2800000, orders: 70, lastSync: 'Vừa xong', timeBadge: 'all' },
  { id: 'POS-T4-COM', name: 'Quầy Cơm thường T4', floor: 4, type: 'canteen', status: 'online', revenue: 0, orders: 120, lastSync: '1 giây trước', timeBadge: 'partial', transferInfo: { received: 350, remaining: 30 } },
  { id: 'POS-T4-VIP', name: 'Quầy Cơm VIP Y Bác sỹ', floor: 4, type: 'canteen', status: 'online', revenue: 5600000, orders: 50, lastSync: 'Vừa xong', timeBadge: 'partial' },
  { id: 'POS-T4-CHAY', name: 'Quầy Đồ ăn Chay', floor: 4, type: 'canteen', status: 'online', revenue: 1400000, orders: 35, lastSync: '2 giây trước', timeBadge: 'all' },
];

export default function PosSyncHub() {
  const [activeFloor, setActiveFloor] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleForceSync = () => {
    setIsSyncing(true);
    setTimeout(() => setIsSyncing(false), 1500); // Giả lập đồng bộ 1.5s
  };

  const filteredDevices = activeFloor === 'all' 
    ? mockDevices 
    : mockDevices.filter(d => d.floor === Number(activeFloor));

  const onlineCount = mockDevices.filter(d => d.status === 'online').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            Trung tâm Điều phối Điểm bán
          </h1>
          <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
            <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md"><Wifi size={14}/> WebSocket Server: Online</span>
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleForceSync} 
            disabled={isSyncing}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm disabled:opacity-70"
          >
            <RefreshCw size={18} className={isSyncing ? 'animate-spin' : ''} /> 
            {isSyncing ? 'Đang đồng bộ...' : 'Force Sync Tất cả'}
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Thiết bị Online</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-emerald-600">{onlineCount}</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ {mockDevices.length} máy</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Đơn đồng bộ hôm nay</p>
          <p className="text-3xl font-black text-slate-800">{mockDevices.reduce((sum, d) => sum + d.orders, 0).toLocaleString()} <span className="text-sm font-medium text-slate-500">đơn</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Cơm chuyển T2 ➔ T4</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-black text-blue-600">350</p>
            <p className="text-lg text-slate-400 font-medium mb-0.5">/ 400 suất</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-2 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Cảnh báo tủ nước</p>
          <p className="text-3xl font-black text-red-600">1 <span className="text-sm font-medium text-red-500">tủ sắp hết</span></p>
        </div>
      </div>

      {/* BỘ LỌC TẦNG */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {['all', '1', '2', '4'].map(floor => (
          <button
            key={floor}
            onClick={() => setActiveFloor(floor)}
            className={`px-5 py-2 rounded-lg text-sm font-bold transition ${
              activeFloor === floor 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
            }`}
          >
            {floor === 'all' ? 'Tất cả' : `Tầng ${floor}`}
          </button>
        ))}
      </div>

      {/* LƯỚI THIẾT BỊ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredDevices.map(device => (
          <DeviceCard key={device.id} device={device} />
        ))}
      </div>
    </div>
  );
}

// Component Con: Card Thiết bị
function DeviceCard({ device }) {
  const isOnline = device.status === 'online';
  const isWarning = device.status === 'warning';
  const isOffline = device.status === 'offline';

  // Icon theo loại quầy
  const getIcon = () => {
    switch (device.type) {
      case 'mart': return <ShoppingCart size={20} className="text-purple-600" />;
      case 'vending': return <Package size={20} className="text-orange-600" />;
      case 'canteen': return device.id.includes('VIP') ? <Stethoscope size={20} className="text-pink-600" /> : <Utensils size={20} className="text-blue-600" />;
      default: return <Monitor size={20} />;
    }
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border p-5 flex flex-col relative overflow-hidden transition hover:shadow-md ${isOffline ? 'border-red-200' : 'border-slate-200'}`}>
      {/* Thanh trạng thái bên trái */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isOnline ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-red-500'}`}></div>
      
      {/* Header Card */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-lg ${isOffline ? 'bg-red-50' : 'bg-slate-50'}`}>
            {getIcon()}
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm leading-tight">{device.name}</h3>
            <p className="text-[10px] font-mono text-slate-400 mt-0.5">{device.id}</p>
          </div>
        </div>
        {/* Badge Khung giờ */}
        {device.timeBadge === 'partial' ? (
          <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Trưa & Tối</span>
        ) : (
          <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap">Cả ngày</span>
        )}
      </div>

      {/* Trạng thái Đồng bộ */}
      <div className="flex items-center gap-1.5 text-xs mb-4">
        {isOnline ? <Wifi size={14} className="text-emerald-500" /> : <WifiOff size={14} className="text-red-500" />}
        <span className={`font-medium ${isOnline ? 'text-slate-500' : 'text-red-500'}`}>{device.lastSync}</span>
      </div>

      {/* Thông tin Doanh thu / Đơn hàng */}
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

      {/* ĐẶC THÙ TỪNG LOẠI THIẾT BỊ */}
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
              <RotateCcw size={14} /> Lập phiếu nạp nước
            </button>
          )}
        </div>
      )}

      {device.transferInfo && (
        <div className="mb-4 bg-blue-50 border border-blue-100 p-3 rounded-xl">
          <div className="flex justify-between items-center mb-2 text-xs">
            <span className="text-blue-700 font-semibold">Đã nhận từ T2:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.received} / 400 suất</span>
          </div>
          <div className="flex justify-between items-center mb-3 text-xs">
            <span className="text-blue-700 font-semibold">Còn lại tại quầy:</span>
            <span className="font-bold text-blue-800">{device.transferInfo.remaining} suất</span>
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1">
            <Truck size={14} /> Yêu cầu tiếp cơm từ T2
          </button>
        </div>
      )}

      {/* Nút thao tác nhanh */}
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