import React from 'react';
import { 
  PieChart, TrendingUp, DollarSign, Wallet, 
  Lock, ShieldAlert, FileText, CheckCircle2
} from 'lucide-react';

const FINANCIAL_REPORT_VERIFIED = false;

export default function FinanceControlSuite() {
  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  if (!FINANCIAL_REPORT_VERIFIED) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans flex flex-col items-center justify-center">
        <div className="max-w-4xl w-full">
          {/* KPI Cards Placeholder */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 opacity-50 blur-[2px] pointer-events-none select-none">
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-blue-500">
              <p className="text-sm font-semibold text-slate-500">DOANH THU</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{formatVND(125000000)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-red-500">
              <p className="text-sm font-semibold text-slate-500">GIÁ VỐN (COGS)</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{formatVND(45000000)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-amber-500">
              <p className="text-sm font-semibold text-slate-500">CHI PHÍ VẬN HÀNH</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{formatVND(15000000)}</p>
            </div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-emerald-500">
              <p className="text-sm font-semibold text-slate-500">LỢI NHUẬN RÒNG</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{formatVND(65000000)}</p>
            </div>
          </div>

          {/* Chart Placeholder */}
          <div className="bg-white rounded-2xl border shadow-sm p-6 mb-8 opacity-50 blur-[2px] pointer-events-none select-none h-64 flex items-center justify-center">
             <TrendingUp className="w-24 h-24 text-slate-200" />
          </div>

          {/* Locked Alert */}
          <div className="bg-white rounded-2xl border border-amber-300 shadow-xl overflow-hidden text-center relative">
            <div className="absolute top-0 left-0 w-full h-2 bg-amber-400"></div>
            <div className="p-8 md:p-12">
              <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Lock className="w-10 h-10 text-amber-600" />
              </div>
              <h1 className="text-2xl font-black text-slate-800 mb-3">Báo cáo P&L đang tạm khóa</h1>
              <p className="text-slate-600 max-w-lg mx-auto leading-relaxed mb-8">
                Hệ thống chưa xác minh đầy đủ nguồn doanh thu, giá vốn, chi phí và bảng lương. Để đảm bảo an toàn tài chính, các số liệu P&L không được phép hiển thị cho đến khi hoàn tất đối chiếu.
              </p>

              <div className="bg-slate-50 rounded-xl p-6 max-w-md mx-auto text-left border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-amber-600"/> Điều kiện mở khóa:</h3>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0"/> Đối chiếu xong doanh thu POS</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0"/> Chốt số liệu phiếu xuất kho (COGS)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0"/> Phân bổ đủ chi phí vận hành và lương</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null; // Will be rendered when verified
}