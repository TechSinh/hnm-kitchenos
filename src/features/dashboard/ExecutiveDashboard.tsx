// src/features/dashboard/ExecutiveDashboard.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { 
  DollarSign, TrendingUp, ClipboardList, 
  RefreshCw, Search, Filter, Activity, ArrowUpRight,
  Landmark, Wallet, UtensilsCrossed
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import OperationsAlerts from './OperationsAlerts';
import TotalDebtWidget from './TotalDebtWidget';
import { toast } from 'sonner';

// 1. ĐỊNH NGHĨA CÁC INTERFACE (Đã fix đúng tên cột DB)
interface SalesTransaction {
  id: string;
  transaction_code: string;
  method: string;
  created_at: string;
  total_gross_amount: number;
}

interface TrendData {
  key: string;
  date: string;
  revenue: number;
  cost: number;
}

interface DashboardStats {
  revenueToday: number;
  foodCostPercent: number;
  netProfitToday: number;
  mealsToday: number;
  hospitalDebt: number; // 🟢 Thêm trường Công nợ Bệnh viện
}

const FOOD_COST_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6'];
const FOOD_COST_DATA: { name: string; value: number }[] = [];

export default function ExecutiveDashboard() {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'analytics'>('overview');
  const [searchTerm, setSearchTerm] = useState('');

  const [stats, setStats] = useState<DashboardStats>({
    revenueToday: 0,
    foodCostPercent: 0,
    netProfitToday: 0,
    mealsToday: 0,
    hospitalDebt: 0, // 🟢 Khởi tạo
  });
  
  const [recentTransactions, setRecentTransactions] = useState<SalesTransaction[]>([]);
  const [trendData, setTrendData] = useState<TrendData[]>([]);

  const fetchDashboardData = async () => {
    setLoading(true);

    try {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      if (period === 'week') {
        const day = startDate.getDay() || 7;
        startDate.setDate(startDate.getDate() - day + 1);
      } else if (period === 'month') {
        startDate.setDate(1);
      }

      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = now.toISOString().split('T')[0];

      // 1. GỌI RPC TÍNH TOÁN KPI (Đã cập nhật tính cả B2B)
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_dashboard_stats_v2', { p_range: period === 'day' ? 'today' : period === 'week' ? 'last_7_days' : 'this_month' });

      if (statsError) throw statsError;

      // 🟢 GỌI RPC TÍNH CÔNG NỢ BỆNH VIỆN
      const { data: debtData, error: debtError } = await supabase.rpc('get_hospital_receivables');
      if (debtError) console.error("Lỗi lấy công nợ B2B:", debtError);

      if (statsData) {
        setStats({
          revenueToday: Number(statsData.revenueToday) || 0,
          foodCostPercent: Number(statsData.foodCostPercent) || 0,
          netProfitToday: Number(statsData.netProfitToday) || 0,
          mealsToday: Number(statsData.mealsToday) || 0,
          hospitalDebt: Number(debtData?.total_debt) || 0, // 🟢 Gán dữ liệu nợ
        });
      }

      // 2. LẤY GIAO DỊCH GẦN ĐÂY
      const { data: posOrders, error: posError } = await supabase
        .from('sales_transactions')
        .select('id, transaction_code, method, created_at, total_gross_amount') 
        .not('status', 'in', '("CANCELLED","VOID","DRAFT","HUY")') 
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })
        .limit(50);

      if (posError) throw posError;
      setRecentTransactions((posOrders as SalesTransaction[]) || []);

      // 3. LẤY DỮ LIỆU BIỂU ĐỒ XU HƯỚNG 7 NGÀY
      const trendFrom = new Date(now);
      trendFrom.setDate(trendFrom.getDate() - 6);
      trendFrom.setHours(0, 0, 0, 0);
      const trendFromStr = trendFrom.toISOString().split('T')[0];

      const { data: trendOrders } = await supabase
        .from('sales_transactions')
        .select('created_at, total_gross_amount')
        .not('status', 'in', '("CANCELLED","VOID","DRAFT","HUY")')
        .gte('created_at', trendFrom.toISOString());

      const { data: exports } = await supabase
        .from('stock_exports')
        .select('export_date, total_value, created_at')
        .gte('export_date', trendFromStr);

      const trendDays: TrendData[] = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(trendFrom);
        date.setDate(trendFrom.getDate() + index);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { key, date: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }), revenue: 0, cost: 0 };
      });

      (trendOrders || []).forEach(order => {
        const orderDate = new Date(order.created_at);
        orderDate.setHours(orderDate.getHours() + 7); // Bù 7 tiếng VN
        const key = orderDate.toISOString().slice(0, 10);
        const day = trendDays.find(item => item.key === key);
        if (day) day.revenue += Number(order.total_gross_amount || 0);
      });

      (exports || []).forEach(item => {
        const key = String(item.export_date || item.created_at || '').slice(0, 10);
        const day = trendDays.find(entry => entry.key === key);
        if (day) day.cost += Number(item.total_value || 0);
      });

      setTrendData(trendDays);

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("Lỗi tải Dashboard:", message);
      toast.error("Không thể tải dữ liệu tổng quan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [period]);

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const periodLabel = period === 'day' ? 'Hôm nay' : period === 'week' ? 'Tuần này' : 'Tháng này';

  const filteredTransactions = useMemo(() => {
    if (!searchTerm) return recentTransactions;
    return recentTransactions.filter(tx =>
      String(tx.transaction_code || tx.id).toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(tx.method || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [recentTransactions, searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER & TABS */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bảng điều khiển Điều hành</h1>
          <p className="text-sm text-slate-500 mt-1">Tổng quan hoạt động kinh doanh & vận hành</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2 bg-white border border-slate-200 p-1 rounded-lg shadow-sm">
            {[
              ['day', 'Hôm nay'],
              ['week', 'Tuần này'],
              ['month', 'Tháng này'],
            ].map(([value, label]) => (
              <button
                key={value}
                onClick={() => setPeriod(value as 'day' | 'week' | 'month')}
                className={`max-md:min-h-11 px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                  period === value ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button onClick={fetchDashboardData} className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 shadow-sm" title="Làm mới">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="mb-6 flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'overview' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Activity size={18} /> Tổng quan
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'transactions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <ClipboardList size={18} /> Giao dịch gần đây
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'analytics' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <TrendingUp size={18} /> Phân tích
        </button>
      </div>

      {/* NỘI DUNG TAB 1: TỔNG QUAN */}
      {activeTab === 'overview' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
          <OperationsAlerts />

          {/* 4 thẻ/hàng: 154px -> 235px, nhãn không wrap, số thẳng baseline */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div className="pointer-events-none select-none absolute -bottom-2 -right-2 text-slate-400 opacity-[0.07]"><DollarSign size={56} /></div>
              <div className="relative pr-12">
                <div className="text-sm font-semibold text-slate-500 mb-1 leading-tight">Doanh thu ({periodLabel})</div>
                <div className="text-2xl font-black text-slate-800 tabular-nums">{formatVND(stats.revenueToday)}</div>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Wallet size={14} /> POS &amp; B2B
              </div>
            </div>

            <div className={`p-5 rounded-2xl border shadow-sm flex flex-col justify-between relative overflow-hidden ${
              stats.foodCostPercent >= 73 ? 'bg-rose-50 border-rose-200' :
              stats.foodCostPercent >= 68 ? 'bg-amber-50 border-amber-200' :
              'bg-white border-slate-200'
            }`}>
              <div className="pointer-events-none select-none absolute -bottom-2 -right-2 text-slate-400 opacity-[0.07]"><TrendingUp size={56} /></div>
              <div className="relative pr-12">
                <div className="text-sm font-semibold text-slate-500 mb-1 leading-tight">Tỷ lệ Food Cost</div>
                <div className={`text-2xl font-black tabular-nums ${
                  stats.foodCostPercent >= 73 ? 'text-rose-600' :
                  stats.foodCostPercent >= 68 ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {stats.foodCostPercent.toFixed(1)}%
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-1">
                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full ${
                    stats.foodCostPercent >= 73 ? 'bg-rose-500' :
                    stats.foodCostPercent >= 68 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`} style={{ width: `${Math.min(100, stats.foodCostPercent)}%` }}></div>
                </div>
                <p className="text-xs text-slate-500 text-right">Ngưỡng: &lt; 68%</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div className="pointer-events-none select-none absolute -bottom-2 -right-2 text-slate-400 opacity-[0.07]"><Activity size={56} /></div>
              <div className="relative pr-12">
                <div className="text-sm font-semibold text-slate-500 mb-1 leading-tight">Lợi nhuận ròng</div>
                <div className={`text-2xl font-black tabular-nums ${stats.netProfitToday >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {formatVND(stats.netProfitToday)}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs text-slate-500">
                <span>Đã trừ chi phí &amp; lương</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div className="pointer-events-none select-none absolute -bottom-2 -right-2 text-slate-400 opacity-[0.07]"><UtensilsCrossed size={56} /></div>
              <div className="relative pr-12">
                <div className="text-sm font-semibold text-slate-500 mb-1 leading-tight">Suất ăn bệnh lý</div>
                <div className="text-2xl font-black text-slate-800 tabular-nums">{stats.mealsToday} <span className="text-sm text-slate-400 font-medium">suất</span></div>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs text-slate-500">
                <span>Y lệnh hoàn thành</span>
              </div>
            </div>

            <TotalDebtWidget />

            {/* 🟢 THẺ MỚI: CÔNG NỢ BỆNH VIỆN */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
              <div className="pointer-events-none select-none absolute -bottom-2 -right-2 text-slate-400 opacity-[0.07]"><Landmark size={56} /></div>
              <div className="relative pr-12">
                <div className="text-sm font-semibold text-slate-500 mb-1 leading-tight">Bệnh viện nợ (B2B)</div>
                {/* Phải thu là tài sản: chỉ đỏ khi quá hạn, 0đ và dương bình thường dùng màu trung tính */}
                <div className={`text-2xl font-black tabular-nums ${stats.hospitalDebt > 0 ? 'text-slate-800' : 'text-slate-400'}`}>
                  {formatVND(stats.hospitalDebt)}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs text-slate-500">
                <span>Công nợ phải thu</span>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* NỘI DUNG TAB 2: GIAO DỊCH */}
      {activeTab === 'transactions' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Tìm mã đơn, hình thức thanh toán..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Filter size={16} /> Hiển thị {filteredTransactions.length} giao dịch
              </div>
            </div>

            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full text-left text-sm relative">
                <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Mã đơn</th>
                    <th className="px-6 py-3 font-semibold">Thời gian</th>
                    <th className="px-6 py-3 font-semibold">Hình thức</th>
                    <th className="px-6 py-3 font-semibold text-right">Số tiền</th>
                    <th className="px-6 py-3 font-semibold text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                        Chưa có giao dịch nào trong khoảng thời gian này
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3 font-mono text-blue-600 font-medium">
                          #{tx.transaction_code || tx.id?.split('-')[0] || 'N/A'}
                        </td>
                        <td className="px-6 py-3 text-slate-600">
                          {new Date(tx.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(tx.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
                        </td>
                        <td className="px-6 py-3">
                          <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold border border-blue-100">
                            {tx.method || 'Khác'}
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
      )}

      {/* NỘI DUNG TAB 3: PHÂN TÍCH */}
      {activeTab === 'analytics' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Biểu đồ tròn */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
            <h3 className="font-bold text-slate-800 mb-6">Cơ cấu Food Cost</h3>
            <div className="flex-1 min-h-[300px]">
              {FOOD_COST_DATA.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 border-2 border-dashed border-slate-100 rounded-xl">
                  <DollarSign className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-sm font-semibold">Chưa có dữ liệu phân loại chi phí</p>
                  <p className="text-xs mt-1 max-w-xs">Vui lòng liên kết danh mục nguyên liệu để hiển thị biểu đồ.</p>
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
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
            <h3 className="font-bold text-slate-800 mb-6">Xu hướng 7 ngày (Doanh thu vs Chi phí)</h3>
            <div className="flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(value) => `${value / 1000}k`} />
                  <Tooltip formatter={(value: number) => formatVND(value)} />
                  <Legend wrapperStyle={{ paddingTop: '20px' }}/>
                  <Line type="monotone" name="Doanh thu" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                  <Line type="monotone" name="Chi phí" dataKey="cost" stroke="#ef4444" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}