import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, ClipboardList, 
  RefreshCw
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// Dữ liệu biểu đồ tròn
const FOOD_COST_COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b'];
const FOOD_COST_DATA = [
  { name: 'Thịt & Hải sản', value: 45 },
  { name: 'Rau củ quả', value: 25 },
  { name: 'Gạo & Tinh bột', value: 15 },
  { name: 'Gia vị & Phụ liệu', value: 10 },
  { name: 'Vật tư tiêu hao', value: 5 },
];

export default function ExecutiveDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenueToday: 0,
    foodCostPercent: 0,
    netProfitToday: 0,
    mealsToday: 0,
  });
  
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [trendData, setTrendData] = useState([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      
      // 1. Lấy Doanh thu & Lịch sử giao dịch POS hôm nay
      // 🟢 SỬA LỖI: Dùng select('*') để tránh lỗi nếu DB không có cột order_code
      const { data: posOrders, error: posError } = await supabase
        .from('sales_transactions')
        .select('*') 
        .eq('status', 'COMPLETED')
        .gte('created_at', startOfToday)
        .order('created_at', { ascending: false });

      if (posError) throw posError;

      // Cộng dồn TẤT CẢ các đơn hàng
      const revenuePOS = posOrders?.reduce((sum, order) => sum + Number(order.total_gross_amount || 0), 0) || 0;

      // Lấy 5 giao dịch gần nhất để hiển thị bảng
      setRecentTransactions(posOrders?.slice(0, 5) || []);

      // 2. Lấy Suất ăn bệnh lý hôm nay
      const { data: clinicalOrders, error: clinicalError } = await supabase
        .from('hnm_therapeutic_orders')
        .select('id, total_price')
        .eq('status', 'Completed')
        .eq('order_date', now.toISOString().split('T')[0]);

      if (clinicalError) throw clinicalError;
      
      const revenueClinical = clinicalOrders?.reduce((sum, order) => sum + Number(order.total_price || 0), 0) || 0;
      const mealsCount = clinicalOrders?.length || 0;

      const totalRevenue = revenuePOS + revenueClinical;

      // 3. Tính toán chi phí (Giả lập Food Cost 48.2% và Net Profit)
      const mockFoodCostPercent = 48.2;
      const mockNetProfit = totalRevenue * 0.15;

      setStats({
        revenueToday: totalRevenue,
        foodCostPercent: mockFoodCostPercent,
        netProfitToday: mockNetProfit,
        mealsToday: mealsCount,
      });

      // 4. Biểu đồ xu hướng 7 ngày
      const mockTrend = [
        { date: '29/10', revenue: 0, cost: 0 },
        { date: '30/10', revenue: 0, cost: 0 },
        { date: '31/10', revenue: 0, cost: 0 },
        { date: '01/11', revenue: 0, cost: 0 },
        { date: '02/11', revenue: totalRevenue > 0 ? totalRevenue : 50000, cost: 20000 },
        { date: '03/11', revenue: 90000, cost: 45000 },
        { date: '04/11', revenue: totalRevenue, cost: totalRevenue * 0.48 },
      ];
      setTrendData(mockTrend);

    } catch (err) {
      console.error("Lỗi tải Dashboard:", err.message);
      toast.error("Không thể tải dữ liệu tổng quan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const formatVND = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tài chính</h1>
        </div>
        <div className="flex gap-2 bg-slate-200 p-1 rounded-lg">
          <button className="px-4 py-1.5 bg-white shadow-sm rounded-md text-sm font-semibold text-slate-800">Hôm nay</button>
          <button className="px-4 py-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">Tuần này</button>
          <button className="px-4 py-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">Tháng này</button>
        </div>
      </div>

      {/* CARDS THỐNG KÊ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Doanh thu */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
          <div>
            <div className="text-sm font-semibold text-slate-500 mb-1">Doanh thu (Hôm nay)</div>
            <div className="text-2xl font-bold text-slate-800">{formatVND(stats.revenueToday)}</div>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Food Cost */}
        <div className="bg-red-50 p-5 rounded-xl border border-red-100 shadow-sm flex justify-between items-start">
          <div>
            <div className="text-sm font-semibold text-red-600 mb-1">Food Cost</div>
            <div className="text-2xl font-bold text-red-600">{stats.foodCostPercent}%</div>
            <div className="text-xs text-red-500 mt-1">Trần an toàn: 35%</div>
          </div>
          <div className="p-2 bg-red-100 rounded-lg text-red-500">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Lợi nhuận */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
          <div>
            <div className="text-sm font-semibold text-slate-500 mb-1">Lợi nhuận ròng (Ước tính)</div>
            <div className="text-2xl font-bold text-slate-800">{formatVND(stats.netProfitToday)}</div>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Suất ăn */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
          <div>
            <div className="text-sm font-semibold text-slate-500 mb-1">Suất đã phát (Hôm nay)</div>
            <div className="text-2xl font-bold text-slate-800">{stats.mealsToday} <span className="text-sm font-normal text-slate-500">suất</span></div>
          </div>
          <div className="p-2 bg-slate-100 rounded-lg text-slate-400">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Biểu đồ tròn */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost (Ước tính)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={FOOD_COST_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {FOOD_COST_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={FOOD_COST_COLORS[index % FOOD_COST_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ đường */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4">Xu hướng 7 ngày (Doanh thu vs Chi phí)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(value) => `${value / 1000}k`} />
                <Tooltip formatter={(value) => formatVND(value)} />
                <Line type="monotone" name="Doanh thu" dataKey="revenue" stroke="#22c55e" strokeWidth={2} dot={{r: 4}} activeDot={{r: 6}} />
                <Line type="monotone" name="Chi phí" dataKey="cost" stroke="#ef4444" strokeWidth={2} dot={{r: 4}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* LỊCH SỬ GIAO DỊCH */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-800">Lịch sử Giao dịch Gần đây</h3>
          <div className="relative">
            <input type="text" placeholder="Tìm mã đơn..." className="pl-8 pr-4 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-semibold">Mã đơn</th>
                <th className="px-6 py-3 font-semibold">Thời gian</th>
                <th className="px-6 py-3 font-semibold">Hình thức</th>
                <th className="px-6 py-3 font-semibold text-right">Số tiền</th>
                <th className="px-6 py-3 font-semibold text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTransactions.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-6 text-slate-500">Chưa có giao dịch nào hôm nay</td></tr>
              ) : (
                recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    {/* 🟢 SỬA LỖI HIỂN THỊ MÃ ĐƠN: Nếu không có order_code thì dùng id */}
                    <td className="px-6 py-3 font-mono text-blue-600 font-medium">
                      #{tx.order_code || tx.id?.split('-')[0] || 'N/A'}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {new Date(tx.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(tx.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                    </td>
                    <td className="px-6 py-3">
                      <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-medium">
                        {tx.payment_method || 'Khác'}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right font-bold text-slate-800">
                      {formatVND(tx.total_gross_amount)}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <span className="text-emerald-600 text-xs font-bold flex items-center justify-center gap-1">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Thành công
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}