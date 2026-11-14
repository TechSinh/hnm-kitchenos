import React, { useState, useEffect } from 'react';
import { 
  PieChart as PieIcon, TrendingUp, TrendingDown, Banknote, 
  AlertTriangle, ShieldCheck, Loader2, ArrowRight 
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line 
} from 'recharts';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
const COLORS = ['#3b82f6', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6'];

export default function FinanceControlSuite() {
  const [data, setData] = useState(null);
  const [topWaste, setTopWaste] = useState([]);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [resOverview, resWaste, resTrend] = await Promise.all([
          supabase.rpc('fn_get_finance_overview'),
          supabase.rpc('fn_get_top_waste_items'),
          supabase.rpc('fn_get_finance_trend')
        ]);

        if (resOverview.error) throw resOverview.error;
        if (resWaste.error) throw resWaste.error;
        if (resTrend.error) throw resTrend.error;

        setData(resOverview.data);
        setTopWaste(resWaste.data || []);
        setTrend(resTrend.data || []);
      } catch (err) {
        toast.error("Lỗi tải dữ liệu tài chính: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Không thể tải dữ liệu tài chính.
      </div>
    );
  }

  const foodCostRatio = data.total_supermarket_revenue > 0 
    ? (data.total_kitchen_cost / data.total_supermarket_revenue) * 100 
    : 0;

  // Dữ liệu cho biểu đồ tròn
  const pieData = [
    { name: 'Chi phí Bếp & Hủy', value: data.total_kitchen_cost },
    { name: 'Chi phí nhập Siêu thị', value: data.total_supermarket_cost },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <PieIcon className="w-7 h-7 text-blue-600" /> Phân Tích & Kiểm Soát Tài Chính
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Bức tranh toàn cảnh về Dòng tiền, Chi phí và Lợi nhuận</p>
          </div>
          <div className="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Dữ liệu trực tuyến
          </div>
        </div>

        {/* KHU VỰC KPI CHÍNH */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-blue-500">
            <p className="text-sm font-semibold text-slate-500 uppercase">Doanh Thu Siêu Thị</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{formatVND(data.total_supermarket_revenue)}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-red-500">
            <p className="text-sm font-semibold text-slate-500 uppercase">Chi Phí Bếp (Food Cost)</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{formatVND(data.total_kitchen_cost)}</p>
          </div>
          <div className={`bg-white p-5 rounded-2xl border shadow-sm border-l-4 ${data.net_profit >= 0 ? 'border-l-emerald-500' : 'border-l-rose-500'}`}>
            <p className="text-sm font-semibold text-slate-500 uppercase">Lợi Nhuận Gộp</p>
            <p className={`text-2xl font-bold mt-1 ${data.net_profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatVND(data.net_profit)}
            </p>
          </div>
          <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-amber-500">
            <p className="text-sm font-semibold text-slate-500 uppercase">Công Nợ Nhà Cung Cấp</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{formatVND(data.total_supplier_debt)}</p>
          </div>
        </div>

        {/* ============ KHU VỰC BIỂU ĐỒ ============ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          
          {/* 1. BIỂU ĐỒ TRÒN - CƠ CẤU CHI PHÍ */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-indigo-500"/> Cơ Cấu Chi Phí
            </h3>
            {pieData.every(d => d.value === 0) ? (
              <div className="flex items-center justify-center h-[280px] text-slate-400 italic">Chưa có dữ liệu chi phí.</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie 
                    data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} 
                    paddingAngle={5} dataKey="value" 
                    label={({name, percent}) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatVND(value)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* 2. BIỂU ĐỒ CỘT - TOP 5 HÀNG HỦY */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500"/> Top 5 Nguyên Liệu Hao Hụt (30 Ngày)
            </h3>
            {topWaste.length === 0 ? (
              <div className="flex items-center justify-center h-[280px] text-slate-400 italic">Chưa có dữ liệu hao hụt.</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={topWaste} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <YAxis dataKey="item_name" type="category" width={100} tick={{fontSize: 12}} />
                  <Tooltip formatter={(value) => formatVND(value)} />
                  <Bar dataKey="total_cost" fill="#ef4444" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* 3. BIỂU ĐỒ ĐƯỜNG - XU HƯỚNG 6 THÁNG */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm mb-6">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500"/> Xu Hướng Doanh Thu & Chi Phí (6 Tháng)
          </h3>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month_label" />
              <YAxis tickFormatter={(v) => `${(v/1000000).toFixed(0)}M`} />
              <Tooltip formatter={(value) => formatVND(value)} />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} name="Doanh thu" />
              <Line type="monotone" dataKey="cost" stroke="#ef4444" strokeWidth={3} name="Chi phí" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* CẢNH BÁO + THANH TIẾN TRÌNH */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Thanh tiến trình */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500"/> Cơ cấu Chi phí & Doanh thu
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-slate-600">Doanh thu Siêu thị</span>
                  <span className="text-blue-600">{formatVND(data.total_supermarket_revenue)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4">
                  <div className="bg-blue-500 h-4 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-slate-600">Chi phí nhập Siêu thị (Giá vốn)</span>
                  <span className="text-rose-500">{formatVND(data.total_supermarket_cost)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4">
                  <div className="bg-rose-400 h-4 rounded-full" style={{ width: `${(data.total_supermarket_cost / (data.total_supermarket_revenue || 1)) * 100}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-slate-600">Chi phí Bếp (Food Cost)</span>
                  <span className="text-orange-500">{formatVND(data.total_kitchen_cost)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4">
                  <div className="bg-orange-400 h-4 rounded-full" style={{ width: `${(data.total_kitchen_cost / (data.total_supermarket_revenue || 1)) * 100}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Cảnh báo tài chính */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500"/> Cảnh báo Tài chính
            </h3>
            <div className="space-y-4">
              {foodCostRatio > 35 ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
                  <strong>Rủi ro Food Cost cao!</strong><br/>
                  Tỷ lệ chi phí bếp đang ở mức <span className="font-bold text-lg">{foodCostRatio.toFixed(1)}%</span> trên doanh thu.
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm">
                  <strong>Food Cost ổn định.</strong><br/>
                  Tỷ lệ chi phí bếp ở mức an toàn ({foodCostRatio.toFixed(1)}%).
                </div>
              )}
              {data.total_supplier_debt > 5000000 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
                  <strong>Công nợ NCC cao!</strong><br/>
                  Đang nợ <span className="font-bold">{formatVND(data.total_supplier_debt)}</span>.
                </div>
              )}
              <Link to="/kitchen-cost-report" className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 text-sm font-bold hover:bg-slate-100 transition">
                <span>Xem chi tiết Chi phí Bếp</span>
                <ArrowRight className="w-4 h-4"/>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}