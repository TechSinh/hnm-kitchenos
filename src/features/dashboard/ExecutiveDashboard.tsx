import React, { useState, useEffect } from 'react';
import { 
  DollarSign, TrendingUp, ClipboardList, 
  RefreshCw
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import OperationsAlerts from './OperationsAlerts';
import { toast } from 'sonner';

// Biểu đồ chi phí được xây dựng lại khi có dữ liệu danh mục thực tế.
const FOOD_COST_COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b'];
const FOOD_COST_DATA: never[] = [];
const DASHBOARD_FINANCIAL_SOURCES_VERIFIED = false;

export default function ExecutiveDashboard() {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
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
    if (isMockDataEnabled) { setLoading(false); return; }
    try {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (period === 'week') {
        const day = startDate.getDay() || 7;
        startDate.setDate(startDate.getDate() - day + 1);
      } else if (period === 'month') {
        startDate.setDate(1);
      }

      const startIso = startDate.toISOString();
      const startDateKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
      const endDateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      const { data: posOrders, error: posError } = await supabase
        .from('sales_transactions')
        .select('*') 
        .eq('status', 'COMPLETED')
        .gte('created_at', startIso)
        .order('created_at', { ascending: false });

      if (posError) throw posError;
      const revenuePOS = posOrders?.reduce((sum, order) => sum + Number(order.total_gross_amount || 0), 0) || 0;
      setRecentTransactions(posOrders?.slice(0, 5) || []);

      const { data: clinicalOrders, error: clinicalError } = await supabase
        .from('hnm_therapeutic_orders')
        .select('id, total_price')
        .eq('status', 'Completed')
        .gte('order_date', startDate.toISOString().split('T')[0])
        .lte('order_date', now.toISOString().split('T')[0]);

      if (clinicalError) throw clinicalError;
      
      const revenueClinical = clinicalOrders?.reduce((sum, order) => sum + Number(order.total_price || 0), 0) || 0;
      const mealsCount = clinicalOrders?.length || 0;
      const totalRevenue = revenuePOS + revenueClinical;

      const { data: exports } = await supabase
        .from('stock_exports')
        .select('export_date, total_value, created_at');
      const cogs = (exports || [])
        .filter(item => {
          const dateKey = String(item.export_date || item.created_at || '').slice(0, 10);
          return dateKey >= startDateKey && dateKey <= endDateKey;
        })
        .reduce((sum, item) => sum + Number(item.total_value || 0), 0);

      const { data: operatingCosts } = await supabase.from('daily_operating_costs').select('*');
      const opex = (operatingCosts || [])
        .filter(item => {
          const dateKey = String(item.cost_date || item.expense_date || item.created_at || '').slice(0, 10);
          return dateKey >= startDateKey && dateKey <= endDateKey;
        })
        .reduce((sum, item) => sum + Number(item.amount || item.cost || 0), 0);

      const monthKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
      const { data: payrolls } = await supabase.from('hnm_payrolls').select('*');
      const monthlyPayroll = (payrolls || [])
        .filter(item => String(item.month_year || '').slice(0, 7) === monthKey)
        .reduce((sum, item) => sum + Number(item.total_amount || item.total_salary || 0), 0);
      const daysInPeriod = period === 'month'
        ? Math.max(1, now.getDate())
        : period === 'week'
          ? Math.max(1, Math.ceil((now.getTime() - startDate.getTime()) / 86400000) + 1)
          : 1;
      const payrollCost = period === 'month'
        ? monthlyPayroll
        : monthlyPayroll / new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() * daysInPeriod;

      const foodCostPercent = totalRevenue > 0 ? (cogs / totalRevenue) * 100 : 0;
      const netProfit = totalRevenue - cogs - opex - payrollCost;

      setStats({
        revenueToday: totalRevenue,
        foodCostPercent,
        netProfitToday: netProfit,
        mealsToday: mealsCount,
      });

      const trendFrom = new Date(now);
      trendFrom.setDate(trendFrom.getDate() - 6);
      trendFrom.setHours(0, 0, 0, 0);
      const { data: trendOrders } = await supabase
        .from('sales_transactions')
        .select('created_at, total_gross_amount')
        .eq('status', 'COMPLETED')
        .gte('created_at', trendFrom.toISOString());

      const trendDays = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(trendFrom);
        date.setDate(trendFrom.getDate() + index);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { key, date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }), revenue: 0, cost: 0 };
      });

      (trendOrders || []).forEach(order => {
        const key = String(order.created_at || '').slice(0, 10);
        const day = trendDays.find(item => item.key === key);
        if (day) day.revenue += Number(order.total_gross_amount || 0);
      });

      (exports || []).forEach(item => {
        const key = String(item.export_date || item.created_at || '').slice(0, 10);
        const day = trendDays.find(entry => entry.key === key);
        if (day) day.cost += Number(item.total_value || 0);
      });

      setTrendData(trendDays);

    } catch (err) {
      console.error("Lỗi tải Dashboard:", err.message);
      toast.error("Không thể tải dữ liệu tổng quan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (DASHBOARD_FINANCIAL_SOURCES_VERIFIED) fetchDashboardData();
  }, [period]);

  const formatVND = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const periodLabel = period === 'day' ? 'Hôm nay' : period === 'week' ? 'Tuần này' : 'Tháng này';

  if (!DASHBOARD_FINANCIAL_SOURCES_VERIFIED) {
    return <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">Tổng quan vận hành</h1>
      <OperationsAlerts />
      <p role="alert" className="rounded border border-amber-400 bg-amber-50 p-3 text-amber-900">Chỉ số tài chính tạm ẩn vì nguồn doanh thu, giá vốn, chi phí và lương chưa được đối chiếu đầy đủ.</p>
    </div>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (isMockDataEnabled) {
    return <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <h1 className="mb-6 text-2xl font-bold text-slate-800">Tổng quan vận hành</h1>
      <OperationsAlerts />
      <p className="rounded bg-amber-50 p-3 text-amber-900">Mock Data: chưa kết nối số liệu tài chính nên không hiển thị chỉ số tài chính.</p>
    </div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tài chính</h1>
        </div>
        <div className="flex gap-2 bg-slate-200 p-1 rounded-lg">
          {[
            ['day', 'Hôm nay'],
            ['week', 'Tuần này'],
            ['month', 'Tháng này'],
          ].map(([value, label]) => (
            <button
              key={value}
              onClick={() => setPeriod(value as 'day' | 'week' | 'month')}
              className={`px-4 py-1.5 rounded-md text-sm font-semibold ${
                period === value ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* CARDS THỐNG KÊ */}
      <OperationsAlerts />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Doanh thu */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-start">
          <div>
            <div className="text-sm font-semibold text-slate-500 mb-1">Doanh thu ({periodLabel})</div>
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
            <div className="text-2xl font-bold text-red-600">{stats.foodCostPercent.toFixed(1)}%</div>
            <div className="text-xs text-red-500 mt-1">Cảnh báo từ 68%; vi phạm từ 73%</div>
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
            <div className="text-sm font-semibold text-slate-500 mb-1">Suất đã phát ({periodLabel})</div>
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
          <h3 className="font-bold text-slate-800 mb-4">Cơ cấu Food Cost</h3>
          <div className="h-64">
            {FOOD_COST_DATA.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                <DollarSign className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-sm font-semibold">Chưa có dữ liệu phân loại chi phí</p>
                <p className="text-xs mt-1">Kết nối danh mục nguyên liệu để hiển thị biểu đồ.</p>
              </div>
            ) : (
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
            )}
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