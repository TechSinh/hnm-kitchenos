// src/components/DashboardAnalytics.tsx
import { useEffect, useState } from 'react';
// 🛑 ĐÃ SỬA ĐƯỜNG DẪN IMPORT TẠI ĐÂY
import { supabase } from '../lib/supabase'; 
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line 
} from 'recharts';

interface KpiData {
  total_revenue: number;
  total_expense: number;
  total_posted_documents: number;
}

interface MonthlyData {
  year: number;
  month: number;
  revenue: number;
  expense: number;
  name: string; 
}

export default function DashboardAnalytics({ branchId }: { branchId: string }) {
  const [kpi, setKpi] = useState<KpiData | null>(null);
  const [chartData, setChartData] = useState<MonthlyData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      
      // 1. Lấy KPI
      const { data: kpiResult } = await supabase
        .from('v_dashboard_kpis')
        .select('*')
        .eq('branch_id', branchId)
        .single();
      
      if (kpiResult) setKpi(kpiResult);

      // 2. Lấy dữ liệu biểu đồ
      const { data: chartResult } = await supabase
        .from('v_monthly_cashflow')
        .select('*')
        .eq('branch_id', branchId)
        .limit(6); 

      if (chartResult) {
        const formattedData = chartResult.map(item => ({
          ...item,
          name: `T${item.month}/${item.year}`,
          revenue: Number(item.revenue),
          expense: Number(item.expense)
        }));
        setChartData(formattedData);
      }
      
      setLoading(false);
    }

    fetchData();
  }, [branchId]);

  if (loading) return <div className="p-8 text-center">Đang tải dữ liệu Dashboard...</div>;

  const profit = (kpi?.total_revenue || 0) - (kpi?.total_expense || 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Tổng quan Doanh nghiệp</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500 mb-1">Tổng Doanh thu</p>
          <p className="text-2xl font-bold text-green-600">
            {Number(kpi?.total_revenue || 0).toLocaleString('vi-VN')} VND
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500 mb-1">Tổng Chi phí</p>
          <p className="text-2xl font-bold text-red-600">
            {Number(kpi?.total_expense || 0).toLocaleString('vi-VN')} VND
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-500 mb-1">Lợi nhuận tạm tính</p>
          <p className={`text-2xl font-bold ${profit >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
            {profit.toLocaleString('vi-VN')} VND
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold mb-4 text-gray-700">Doanh thu & Chi phí theo tháng</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => `${value / 1000000}M`} />
                <Tooltip formatter={(value: number) => value.toLocaleString('vi-VN') + ' VND'} />
                <Legend />
                <Bar dataKey="revenue" name="Doanh thu" fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Chi phí" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold mb-4 text-gray-700">Xu hướng Lợi nhuận</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart 
                data={chartData.map(d => ({ ...d, profit: d.revenue - d.expense }))} 
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(value) => `${value / 1000000}M`} />
                <Tooltip formatter={(value: number) => value.toLocaleString('vi-VN') + ' VND'} />
                <Legend />
                <Line type="monotone" dataKey="profit" name="Lợi nhuận" stroke="#2563eb" strokeWidth={3} dot={{ r: 6 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}