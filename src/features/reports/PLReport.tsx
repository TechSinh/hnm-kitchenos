import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

type ProfitLossReport = {
  net_profit: number;
  gross_revenue: number;
  net_revenue: number;
  food_cost: number;
  food_cost_rate: number;
  labor_cost: number;
  utility_cost: number;
  depreciation: number;
};

export default function PLReport() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<ProfitLossReport | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCalculate() {
    setLoading(true);
    // Gọi hàm SQL tính P&L vừa tạo
    const { data: result, error } = await supabase.rpc('fn_close_daily_pl', { 
      p_date: reportDate 
    });
    
    if (error) {
      toast.error("Lỗi: " + error.message);
    } else {
      setData(result);
    }
    setLoading(false);
  }

  const isProfit = data && data.net_profit >= 0;

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl">
        
        {/* THANH ĐIỀU KHIỂN */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 flex items-end gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1">Chọn ngày chốt sổ</label>
            <input aria-label="Chọn ngày chốt sổ" 
              type="date" 
              value={reportDate} 
              onChange={e => setReportDate(e.target.value)}
              className="border border-slate-300 rounded-lg p-2.5 w-48"
            />
          </div>
          <button 
            onClick={handleCalculate} 
            disabled={loading}
            className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-lg transition"
          >
            {loading ? 'Đang tính...' : '📊 Tính Lãi / Lỗ'}
          </button>
        </div>

        {/* KẾT QUẢ BÁO CÁO */}
        {!data ? (
          <div className="bg-white p-10 rounded-2xl text-center text-slate-400 border border-slate-200">
            Chọn ngày và bấm "Tính Lãi / Lỗ" để xem báo cáo P&L
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className={`p-6 text-white ${isProfit ? 'bg-emerald-600' : 'bg-red-600'}`}>
              <h2 className="text-xl font-bold mb-1">Báo cáo P&L ngày {reportDate}</h2>
              <div className="text-4xl font-black mt-4">
                {isProfit ? '+' : ''}{Number(data.net_profit).toLocaleString('vi-VN')} đ
              </div>
              <p className="opacity-90 mt-1">{isProfit ? 'Lợi nhuận ròng' : 'Thua lỗ'}</p>
            </div>

            <div className="p-6 grid grid-cols-2 gap-x-12 gap-y-4">
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu (có VAT):</span>
                <span className="font-bold">{Number(data.gross_revenue).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Doanh thu thuần:</span>
                <span className="font-bold">{Number(data.net_revenue).toLocaleString('vi-VN')} đ</span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nguyên liệu:</span>
                <span className="font-bold text-red-500">-{Number(data.food_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Tỷ lệ Food Cost:</span>
                <span className={`font-bold ${data.food_cost_rate > 49 ? 'text-red-500' : 'text-emerald-500'}`}>
                  {Number(data.food_cost_rate).toFixed(1)}%
                </span>
              </div>

              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Chi phí Nhân công:</span>
                <span className="font-bold text-red-500">-{Number(data.labor_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="border-b pb-2 flex justify-between">
                <span className="text-slate-600">Điện / Nước / Gas:</span>
                <span className="font-bold text-red-500">-{Number(data.utility_cost).toLocaleString('vi-VN')} đ</span>
              </div>
              
              <div className="border-b pb-2 flex justify-between col-span-2">
                <span className="text-slate-600">Khấu hao thiết bị:</span>
                <span className="font-bold text-red-500">-{Number(data.depreciation).toLocaleString('vi-VN')} đ</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}