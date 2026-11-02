import { useState, useEffect } from 'react';
import { DollarSign, AlertTriangle, TrendingUp, Utensils, Search, Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import KPICard from '../../components/KPICard';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// Hàm lấy 7 ngày gần nhất (định dạng YYYY-MM-DD)
const getLast7Days = () => {
  const result = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push(d.toISOString().split('T')[0]);
  }
  return result;
};

// Format ngày hiển thị ngắn gọn (VD: 25/10)
const formatShortDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

// Hàm an toàn để chuyển đổi sang chuỗi (tránh lỗi undefined.toLowerCase)
const safeString = (val: any) => (val ? String(val) : '');

export default function ExecutiveDashboard() {
  const [timeFilter, setTimeFilter] = useState('Hôm nay');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // States chứa dữ liệu thật
  const [kpis, setKpis] = useState({ revenue: 0, meals: 0, foodCostPercent: 35 });
  const [lineData, setLineData] = useState<any[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);

  // Dữ liệu PieChart (Vẫn giữ tỷ lệ ước tính vì chưa có module tính giá vốn chi tiết)
  const pieData = [
    { name: 'Thịt & Hải sản', value: 50, color: '#ef4444' },
    { name: 'Rau củ quả', value: 20, color: '#10b981' },
    { name: 'Gạo & Tinh bột', value: 15, color: '#f59e0b' },
    { name: 'Gia vị & Phụ liệu', value: 10, color: '#8b5cf6' },
    { name: 'Vật tư tiêu hao', value: 5, color: '#64748b' },
  ];

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const last7Days = getLast7Days();
      const startDate = last7Days[0];

      // 1. Lấy tất cả giao dịch trong 7 ngày qua
      const { data: txs, error } = await supabase
        .from('sales_transactions')
        .select('*')
        .gte('created_at', `${startDate}T00:00:00.000Z`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      const transactions = txs || [];

      // 2. Tính toán KPIs cho Hôm nay
      const todayTxs = transactions.filter(t => safeString(t.created_at).startsWith(today));
      const todayRevenue = todayTxs.reduce((sum, t) => sum + Number(t.total_gross_amount || 0), 0);
      const todayMeals = todayTxs.reduce((sum, t) => sum + Number(t.quantity || 0), 0);
      
      setKpis({
        revenue: todayRevenue,
        meals: todayMeals,
        foodCostPercent: 48.2 // Tạm thời để giả lập do chưa có dữ liệu COGS thật
      });

      // 3. Format dữ liệu cho Line Chart (7 ngày)
      const chartData = last7Days.map(date => {
        const dayTxs = transactions.filter(t => safeString(t.created_at).startsWith(date));
        const dailyRevenue = dayTxs.reduce((sum, t) => sum + Number(t.total_gross_amount || 0), 0);
        // Giả lập chi phí = 40% doanh thu
        const dailyCost = dailyRevenue * 0.4; 
        return {
          day: formatShortDate(date),
          revenue: dailyRevenue,
          cost: dailyCost
        };
      });
      setLineData(chartData);

      // 4. Lấy 10 giao dịch gần nhất để hiển thị lên bảng
      setRecentTransactions(transactions.slice(0, 10));

    } catch (err: any) {
      toast.error("Lỗi tải dữ liệu Dashboard: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Hàm format tiền tệ
  const formatMoney = (val: number) => Math.round(val).toLocaleString('vi-VN') + ' đ';

  // Logic xác định trạng thái cảnh báo (Mô phỏng)
  const getFCStatus = () => {
    if (kpis.foodCostPercent < 35) return 'safe';
    if (kpis.foodCostPercent <= 40) return 'warning';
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

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
          <p className="text-slate-500 font-medium">Đang kết nối cơ sở dữ liệu...</p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard 
              title="Doanh thu (Hôm nay)" 
              value={formatMoney(kpis.revenue)} 
              icon={<DollarSign size={20} />} 
            />
            <KPICard 
              title="Food Cost" 
              value={`${kpis.foodCostPercent}%`} 
              subValue={`Trần an toàn: 35%`}
              icon={<AlertTriangle size={20} />} 
              status={getFCStatus()}
            />
            <KPICard 
              title="Lợi nhuận ròng (Ước tính)" 
              value={formatMoney(kpis.revenue * 0.15)} 
              icon={<TrendingUp size={20} />} 
            />
            <KPICard 
              title="Suất đã phát (Hôm nay)" 
              value={`${kpis.meals.toLocaleString()} suất`} 
              icon={<Utensils size={20} />} 
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost (Ước tính)</h3>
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
                    <Tooltip formatter={(value) => formatMoney(Number(value))} />
                    <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#10b981" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="cost" name="Chi phí (40%)" stroke="#ef4444" strokeWidth={3} dot={false} />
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
            
            {recentTransactions.length === 0 ? (
              <div className="p-10 text-center text-slate-500">
                Chưa có giao dịch nào được ghi nhận hôm nay.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 border-b">
                  <tr>
                    <th className="p-4">Mã đơn</th>
                    <th className="p-4">Thời gian</th>
                    <th className="p-4">Hình thức</th>
                    <th className="p-4 text-right">Số tiền</th>
                    <th className="p-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions
                    // SỬ DỤNG HÀM safeString ĐỂ TRÁNH LỖI UNDEFINED
                    .filter(t => safeString(t.id || t.transaction_id).toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((t) => (
                    <tr key={t.id || t.transaction_id || Math.random()} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="p-4 font-bold text-blue-600">
                        #{safeString(t.id || t.transaction_id).slice(0, 8).toUpperCase() || 'N/A'}
                      </td>
                      <td className="p-4 text-slate-600">
                        {t.created_at ? new Date(t.created_at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '-'}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${t.payment_method === 'CASH' ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'}`}>
                          {t.payment_method === 'CASH' ? 'Tiền mặt' : (t.payment_method || 'Khác')}
                        </span>
                      </td>
                      <td className="p-4 text-right font-bold text-slate-800">{formatMoney(t.total_gross_amount || 0)}</td>
                      <td className="p-4 text-center">
                        <span className="text-xs font-bold text-emerald-600">
                          ● Thành công
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}