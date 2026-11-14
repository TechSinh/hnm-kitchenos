import React, { useState, useEffect } from 'react';
import { 
  PieChart, TrendingUp, TrendingDown, Banknote, 
  AlertTriangle, ShieldCheck, Loader2, ArrowRight 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);

export default function FinanceControlSuite() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFinance = async () => {
      try {
        const { data: res, error } = await supabase.rpc('fn_get_finance_overview');
        if (error) throw error;
        setData(res);
      } catch (err) {
        toast.error("Lỗi tải dữ liệu tài chính: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchFinance();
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

  // Tính toán tỷ lệ Food Cost để hiển thị cảnh báo
  const foodCostRatio = data.total_supermarket_revenue > 0 
    ? (data.total_kitchen_cost / data.total_supermarket_revenue) * 100 
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <PieChart className="w-7 h-7 text-blue-600" /> Phân Tích & Kiểm Soát Tài Chính
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Bức tranh toàn cảnh về Dòng tiền, Chi phí và Lợi nhuận</p>
          </div>
          <div className="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg text-sm font-bold border border-emerald-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> Dữ liệu trực tuyến
          </div>
        </div>

        {/* KHU VỰC KPI CHÍNH */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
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

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* CỘT TRÁI: CƠ CẤU CHI PHÍ */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500"/> Cơ cấu Chi phí & Doanh thu
            </h3>
            
            <div className="space-y-6">
              {/* Thanh Doanh Thu */}
              <div>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-slate-600">Doanh thu Siêu thị</span>
                  <span className="text-blue-600">{formatVND(data.total_supermarket_revenue)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4">
                  <div className="bg-blue-500 h-4 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>

              {/* Thanh Chi phí nhập siêu thị */}
              <div>
                <div className="flex justify-between text-sm font-bold mb-2">
                  <span className="text-slate-600">Chi phí nhập Siêu thị (Giá vốn)</span>
                  <span className="text-rose-500">{formatVND(data.total_supermarket_cost)}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4">
                  <div className="bg-rose-400 h-4 rounded-full" style={{ width: `${(data.total_supermarket_cost / (data.total_supermarket_revenue || 1)) * 100}%` }}></div>
                </div>
              </div>

              {/* Thanh Chi phí Bếp */}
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

          {/* CỘT PHẢI: CẢNH BÁO TÀI CHÍNH */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-500"/> Cảnh báo Tài chính
            </h3>
            
            <div className="space-y-4">
              {foodCostRatio > 35 ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
                  <strong>Rủi ro Food Cost cao!</strong><br/>
                  Tỷ lệ chi phí bếp đang ở mức <span className="font-bold text-lg">{foodCostRatio.toFixed(1)}%</span> trên doanh thu. Cần kiểm tra lại định mức BOM hoặc giá nguyên liệu đầu vào.
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm">
                  <strong>Food Cost ổn định.</strong><br/>
                  Tỷ lệ chi phí bếp ở mức an toàn (<span className="font-bold">{foodCostRatio.toFixed(1)}%</span>). Tiếp tục duy trì!
                </div>
              )}

              {data.total_supplier_debt > 5000000 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700 text-sm">
                  <strong>Công nợ NCC cao!</strong><br/>
                  Đang nợ NCC <span className="font-bold">{formatVND(data.total_supplier_debt)}</span>. Hãy vào Đối soát công nợ để thanh toán.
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