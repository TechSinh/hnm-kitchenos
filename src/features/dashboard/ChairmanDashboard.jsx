import React, { useState } from 'react';
import { TrendingUp, Building2, Wallet, Coins, FileSpreadsheet, Printer } from 'lucide-react';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';
import FoodCostGauge from './components/FoodCostGauge';
import TopDishesChart from './components/TopDishesChart';
import StaffPerformanceTable from './components/StaffPerformanceTable';
import { exportDashboardExcel } from './components/DashboardExport';

const formatMoney = (value) => {
  const num = Number(value || 0);
  return num.toLocaleString('vi-VN');
};

function StatCard({ icon: Icon, label, value, sub, color = 'sky' }) {
  const colors = {
    sky:     { bg: 'bg-sky-50',     border: 'border-sky-200',     text: 'text-sky-800',     iconBg: 'bg-sky-100' },
    emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-800', iconBg: 'bg-emerald-100' },
    amber:   { bg: 'bg-amber-50',   border: 'border-amber-200',   text: 'text-amber-800',   iconBg: 'bg-amber-100' },
    violet:  { bg: 'bg-violet-50',  border: 'border-violet-200',  text: 'text-violet-800',  iconBg: 'bg-violet-100' },
  };
  const c = colors[color];

  // 0đ không phải là thành tích — hạ tông màu và bỏ phụ đề mời chào khi chưa phát sinh
  const zero = !Number(value || 0);

  return (
    <div className={`rounded-2xl border ${c.border} ${c.bg} p-5`}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">{label}</p>
          <p className={`mt-2 text-2xl font-black tabular-nums whitespace-nowrap ${
            zero ? 'text-slate-400' : c.text
          }`}>
            {formatMoney(value)} <span className="text-base font-bold">đ</span>
          </p>
          {sub && (
            <p className={`mt-1 text-xs ${zero ? 'text-slate-400' : 'text-slate-500'}`}>
              {zero ? 'Chưa phát sinh' : sub}
            </p>
          )}
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${c.iconBg}`}>
          <Icon size={22} className={c.text} />
        </div>
      </div>
    </div>
  );
}

export default function ChairmanDashboard() {
  const [range, setRange] = useState('today'); // 🟢 State cho bộ lọc
  const { data, isLoading, error, refetch } = useDashboardStats(range);

  const RANGE_LABELS = { today: 'Hôm nay', last_7_days: '7 ngày qua', this_month: 'Tháng này' };

  // Hàm xử lý in PDF
  const handlePrintPDF = () => {
    window.print();
  };

  if (isLoading) return <LoadingState rows={2} variant="card" label="Đang tải số liệu..." />;

  if (error) return (
    <ErrorState
      title="Không tải được số liệu Chủ tịch"
      message={error.message}
      onRetry={refetch}
    />
  );

  const stats = data || {};

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 print:p-0 print:bg-white">
      {/* HEADER & TOOLBAR (Ẩn khi in) */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-black text-slate-800">Bảng điều khiển Chủ tịch</h1>
          <p className="mt-1 text-sm text-slate-500">Số liệu tổng hợp toàn bộ hoạt động Bếp B1</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          {/* Bộ lọc thời gian */}
          <div className="flex rounded-lg border border-slate-300 bg-white p-1 shadow-sm">
            {Object.entries(RANGE_LABELS).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setRange(key)}
                className={`max-md:min-h-11 rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  range === key ? 'bg-sky-100 text-sky-800' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Nút xuất file */}
          <button onClick={() => exportDashboardExcel(stats, RANGE_LABELS[range])} className="max-md:min-h-11 flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 shadow-sm">
            <FileSpreadsheet size={14} /> Xuất Excel
          </button>
          <button onClick={handlePrintPDF} className="max-md:min-h-11 flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm">
            <Printer size={14} /> In PDF
          </button>
        </div>
      </div>

      {/* NỘI DUNG BÁO CÁO (Sẽ in ra) */}
      <div className="space-y-6">
        <div className="hidden print:block mb-4">
          <h1 className="text-xl font-bold text-center">BÁO CÁO HOẠT ĐỘNG BẾP B1</h1>
          <p className="text-center text-sm">Thời gian: {RANGE_LABELS[range]} - Ngày xuất: {new Date().toLocaleDateString('vi-VN')}</p>
        </div>

        {/* HÀNG 1: 4 THẺ SỐ LIỆU — 235px/thẻ để số tiền 13 chữ số không tràn */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 break-inside-avoid">
          <StatCard icon={TrendingUp} label="Doanh thu" value={stats.revenue} sub="Bán hàng trong kỳ" color="emerald" />
          <StatCard icon={Coins} label="Thực thu" value={stats.collected} sub="Sau giảm giá" color="sky" />
          <StatCard icon={Building2} label="Bệnh viện nợ" value={stats.b2b_outstanding} sub="Cần thu hồi" color="amber" />
          <StatCard icon={Wallet} label="Đã thu B2B" value={stats.b2b_paid} sub="Đã quyết toán" color="violet" />
        </div>

        {/* HÀNG 2: GAUGE 1/3 + TOP MÓN 2/3 — gauge đủ rộng để nhãn trạng thái không tràn */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 break-inside-avoid">
          <div className="lg:col-span-1">
            <FoodCostGauge ratio={stats.food_cost_ratio || 0} />
          </div>
          <div className="lg:col-span-2">
            <TopDishesChart data={stats.top_dishes || []} rangeLabel={RANGE_LABELS[range]} />
          </div>
        </div>

        {/* HÀNG 3: BẢNG NHÂN VIÊN full width — 4 cột số liệu cần chỗ */}
        <div className="break-inside-avoid">
          <StaffPerformanceTable data={stats.staff_performance || []} rangeLabel={RANGE_LABELS[range]} />
        </div>
      </div>
      
    </div>
  );
}