import { useState } from 'react';
import { DollarSign, AlertTriangle, TrendingUp, Utensils, Search } from 'lucide-react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import KPICard from '../../components/KPICard';

// Mock Data cho 2.500 suất ăn
const mockTransactions = [
  { id: 'POS-8291', time: '11:45 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Thành công' },
  { id: 'POS-8292', time: '11:46 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
  { id: 'POS-8293', time: '11:47 01/11', type: 'Suất công nghiệp', amount: 28000, status: 'Thành công' },
  { id: 'POS-8294', time: '11:48 01/11', type: 'POS Bán lẻ', amount: 40000, status: 'Hoàn tiền' },
  { id: 'POS-8295', time: '11:50 01/11', type: 'Suất công nghiệp', amount: 40000, status: 'Thành công' },
];

const pieData = [
  { name: 'Thịt & Hải sản', value: 50, color: '#ef4444' },
  { name: 'Rau củ quả', value: 20, color: '#10b981' },
  { name: 'Gạo & Tinh bột', value: 15, color: '#f59e0b' },
  { name: 'Gia vị & Phụ liệu', value: 10, color: '#8b5cf6' },
  { name: 'Vật tư tiêu hao', value: 5, color: '#64748b' },
];

const lineData = [
  { day: '25/10', revenue: 85000000, cost: 40000000 },
  { day: '26/10', revenue: 88000000, cost: 42000000 },
  { day: '27/10', revenue: 92000000, cost: 45000000 },
  { day: '28/10', revenue: 90000000, cost: 43000000 },
  { day: '29/10', revenue: 95000000, cost: 46000000 },
  { day: '30/10', revenue: 92592000, cost: 44623000 },
  { day: '31/10', revenue: 98000000, cost: 48000000 },
];

export default function ExecutiveDashboard() {
  const [timeFilter, setTimeFilter] = useState('Hôm nay');
  const [searchTerm, setSearchTerm] = useState('');

  // Logic xác định trạng thái cảnh báo (Mô phỏng 48.2% -> Critical)
  const foodCostPercent = 48.2;
  const getFCStatus = () => {
    if (foodCostPercent < 35) return 'safe';
    if (foodCostPercent <= 40) return 'warning';
    return 'critical';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Bộ lọc thời gian */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tài chính</h1>
        <div className="bg-white border border-slate-200 rounded-lg p-1 flex shadow-sm">
          {['Hôm nay', 'Tuần này', 'Tháng này'].map(filter => (
            <button
              key={filter}
              onClick={() => setTimeFilter(filter)}
              className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                timeFilter === filter ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          title="Doanh thu" 
          value="92.592.000 đ" 
          icon={<DollarSign size={20} />} 
        />
        <KPICard 
          title="Food Cost" 
          value={`${foodCostPercent}%`} 
          subValue={`Trần an toàn: 35%`}
          icon={<AlertTriangle size={20} />} 
          status={getFCStatus()}
        />
        <KPICard 
          title="Lợi nhuận ròng" 
          value="+7.823.000 đ" 
          icon={<TrendingUp size={20} />} 
        />
        <KPICard 
          title="Suất đã phát" 
          value="2.500 suất" 
          icon={<Utensils size={20} />} 
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                  {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mt-2 text-xs">
            {pieData.map(d => (
              <span key={d.name} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 lg:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4">Xu hướng 7 ngày (Doanh thu vs Chi phí)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tick={{fontSize: 12}} />
                <YAxis tickFormatter={(v) => `${v/1000000}M`} tick={{fontSize: 12}} />
                <Tooltip formatter={(value) => Number(value).toLocaleString('vi-VN') + ' đ'} />
                <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#10b981" strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="cost" name="Chi phí" stroke="#ef4444" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Gần đây</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm mã đơn..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 border-b">
            <tr>
              <th className="p-4">Mã đơn</th>
              <th className="p-4">Thời gian</th>
              <th className="p-4">Loại giao dịch</th>
              <th className="p-4 text-right">Số tiền</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {mockTransactions.filter(t => t.id.toLowerCase().includes(searchTerm.toLowerCase())).map((t) => (
              <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                <td className="p-4 font-bold text-blue-600">{t.id}</td>
                <td className="p-4 text-slate-600">{t.time}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${t.type === 'POS Bán lẻ' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>
                    {t.type}
                  </span>
                </td>
                <td className="p-4 text-right font-bold text-slate-800">{t.amount.toLocaleString('vi-VN')} đ</td>
                <td className="p-4 text-center">
                  <span className={`text-xs font-bold ${t.status === 'Thành công' ? 'text-emerald-600' : 'text-red-500'}`}>
                    ● {t.status}
                  </span>
                </td>
                <td className="p-4 text-center">
                  <button className="text-blue-600 hover:underline font-medium text-xs">Chi tiết</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}