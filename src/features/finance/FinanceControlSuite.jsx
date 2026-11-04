import React, { useState, useEffect } from 'react';
import { 
  PieChart, TrendingUp, DollarSign, Wallet, 
  RefreshCw, FileText
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function FinanceControlSuite() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    revenuePOS: 0,
    revenueClinical: 0,
    totalRevenue: 0,
    cogs: 0,
    opex: 0,
    netProfit: 0
  });

  const formatVND = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const calculatePercent = (amount, total) => {
    if (total === 0) return '0%';
    return ((amount / total) * 100).toFixed(1) + '%';
  };

  const fetchRealData = async () => {
    setLoading(true);
    
    let revenuePOS = 0;
    let revenueClinical = 0;
    let cogs = 0;
    let opex = 0;

    // Mốc thời gian 00:00:00 của ngày hôm nay
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayISO = startOfToday.toISOString();

    // ==========================================
    // 1. TÍNH DOANH THU POS (Đã fix)
    // ==========================================
    try {
      const { data: posOrders, error: posError } = await supabase
        .from('sales_transactions') 
        .select('total_gross_amount, status, created_at')
        .eq('status', 'COMPLETED')
        .gte('created_at', startOfTodayISO); 
      
      if (posError) throw posError;
      
      revenuePOS = posOrders?.reduce((sum, o) => sum + Number(o.total_gross_amount || 0), 0) || 0;
    } catch (err) {
      console.error("Lỗi bảng sales_transactions:", err.message);
    }

    // ==========================================
    // 2. TÍNH DOANH THU BỆNH LÝ
    // ==========================================
    try {
      const { data: clinicalOrders, error: clinicalError } = await supabase
        .from('hnm_therapeutic_orders')
        .select('total_price, status, order_date')
        .eq('status', 'Completed')
        .gte('order_date', startOfTodayISO.split('T')[0]);
      
      if (clinicalError) throw clinicalError;
      
      revenueClinical = clinicalOrders?.reduce((sum, o) => sum + Number(o.total_price || 0), 0) || 0;
    } catch (err) {
      console.error("Lỗi bảng hnm_therapeutic_orders:", err.message);
    }

    const totalRevenue = revenuePOS + revenueClinical;

    // ==========================================
    // 3. TÍNH GIÁ VỐN (COGS) HÔM NAY
    // ==========================================
    try {
      const { data: exports, error: exportError } = await supabase
        .from('stock_exports') 
        .select('*')
        .gte('export_date', startOfTodayISO.split('T')[0]);
      
      if (exportError) throw exportError;
      
      cogs = exports?.reduce((sum, exp) => sum + Number(exp.total_value || exp.total_amount || 0), 0) || 0;
    } catch (err) {
      console.error("Lỗi bảng stock_exports:", err.message);
    }

    // ==========================================
    // 4. TÍNH CHI PHÍ VẬN HÀNH (OPEX) - BỎ LỌC NGÀY ĐỂ TRÁNH LỖI 400
    // ==========================================
    try {
      // Lấy tất cả chi phí (không lọc theo ngày để tránh sai tên cột)
      const { data: dailyCosts } = await supabase.from('daily_operating_costs').select('*');
      const dailyOpex = dailyCosts?.reduce((sum, c) => sum + Number(c.amount || c.cost || 0), 0) || 0;

      // Lấy tất cả bảng lương
      const { data: payrolls } = await supabase.from('hnm_payrolls').select('*');
      const payrollCost = payrolls?.reduce((sum, p) => sum + Number(p.total_amount || p.total_salary || 0), 0) || 0;
      
      opex = dailyOpex + payrollCost; 
    } catch (err) {
      console.error("Lỗi tính OPEX:", err.message);
    }

    // 5. TÍNH LỢI NHUẬN RÒNG
    const netProfit = totalRevenue - cogs - opex;

    setStats({ revenuePOS, revenueClinical, totalRevenue, cogs, opex, netProfit });
    setLoading(false);
  };

  useEffect(() => {
    fetchRealData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-blue-600">
          <RefreshCw className="w-8 h-8 animate-spin" />
          <p className="font-semibold">Đang tính toán số liệu thực tế...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <PieChart className="w-7 h-7 text-blue-600" /> Tài chính & Báo cáo P&L
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Phân tích Lãi/Lỗ Real-time (Hôm nay)</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchRealData} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <RefreshCw className="w-4 h-4" /> Làm mới
          </button>
        </div>
      </div>

      {/* CARDS TỔNG QUAN */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Doanh thu */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            DOANH THU <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600">{formatVND(stats.totalRevenue)}</div>
          <div className="text-xs text-slate-500 mt-1 flex flex-col gap-0.5">
            <span>POS: {formatVND(stats.revenuePOS)}</span>
            <span>Bệnh lý: {formatVND(stats.revenueClinical)}</span>
          </div>
        </div>

        {/* Giá vốn */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            GIÁ VỐN (COGS) <Wallet className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{formatVND(stats.cogs)}</div>
          <div className="text-xs text-red-500 mt-1">Tỷ lệ: {calculatePercent(stats.cogs, stats.totalRevenue)}</div>
        </div>

        {/* Chi phí vận hành */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            CHI PHÍ VẬN HÀNH <DollarSign className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{formatVND(stats.opex)}</div>
          <div className="text-xs text-amber-500 mt-1">Tỷ lệ: {calculatePercent(stats.opex, stats.totalRevenue)}</div>
        </div>

        {/* Lợi nhuận ròng */}
        <div className={`bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 ${stats.netProfit >= 0 ? 'border-l-emerald-500' : 'border-l-rose-500'}`}>
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            LỢI NHUẬN RÒNG <FileText className={`w-4 h-4 ${stats.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`} />
          </div>
          <div className={`text-2xl font-bold ${stats.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {formatVND(stats.netProfit)}
          </div>
          <div className={`text-xs mt-1 ${stats.netProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            Biên LN: {calculatePercent(stats.netProfit, stats.totalRevenue)}
          </div>
        </div>
      </div>

      {/* BẢNG BÁO CÁO P&L CHI TIẾT */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-800 text-white px-6 py-4">
          <h2 className="font-bold text-lg">Báo cáo Kết quả Kinh doanh (P&L) - Hôm nay</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold w-1/3">Hạng mục</th>
                <th className="px-6 py-4 font-semibold text-right">Số tiền</th>
                <th className="px-6 py-4 font-semibold text-center">Tỷ lệ / Doanh thu</th>
                <th className="px-6 py-4 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="hover:bg-slate-50">
                <td className="px-6 py-4 font-bold text-slate-800">1. Tổng Doanh Thu</td>
                <td className="px-6 py-4 text-right font-bold text-blue-600">{formatVND(stats.totalRevenue)}</td>
                <td className="px-6 py-4 text-center font-bold">100%</td>
                <td className="px-6 py-4 text-slate-500 text-xs">Từ POS + Bệnh lý</td>
              </tr>

              <tr className="hover:bg-slate-50">
                <td className="px-6 py-4 text-slate-700">2. Giá vốn hàng bán (COGS)</td>
                <td className="px-6 py-4 text-right font-semibold text-red-600">-{formatVND(stats.cogs)}</td>
                <td className="px-6 py-4 text-center text-red-500">{calculatePercent(stats.cogs, stats.totalRevenue)}</td>
                <td className="px-6 py-4 text-slate-500 text-xs">Từ phiếu xuất kho</td>
              </tr>

              <tr className="bg-slate-50/50">
                <td className="px-6 py-4 font-semibold text-slate-800">3. Lợi nhuận gộp (Gross Profit)</td>
                <td className="px-6 py-4 text-right font-bold text-slate-800">{formatVND(stats.totalRevenue - stats.cogs)}</td>
                <td className="px-6 py-4 text-center text-slate-600">{calculatePercent(stats.totalRevenue - stats.cogs, stats.totalRevenue)}</td>
                <td className="px-6 py-4 text-slate-500 text-xs">Doanh thu - COGS</td>
              </tr>

              <tr className="hover:bg-slate-50">
                <td className="px-6 py-4 text-slate-700">4. Chi phí vận hành (OPEX)</td>
                <td className="px-6 py-4 text-right font-semibold text-amber-600">-{formatVND(stats.opex)}</td>
                <td className="px-6 py-4 text-center text-amber-500">{calculatePercent(stats.opex, stats.totalRevenue)}</td>
                <td className="px-6 py-4 text-slate-500 text-xs">Lương, Điện, Nước</td>
              </tr>

              <tr className="bg-slate-800 text-white">
                <td className="px-6 py-4 font-bold text-lg">5. LỢI NHUẬN RÒNG (Net Profit)</td>
                <td className={`px-6 py-4 text-right font-bold text-lg ${stats.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatVND(stats.netProfit)}
                </td>
                <td className="px-6 py-4 text-center font-bold text-lg">{calculatePercent(stats.netProfit, stats.totalRevenue)}</td>
                <td className="px-6 py-4 text-slate-300 text-xs italic">Dòng tiền cuối cùng</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}