import React, { useState } from 'react';
import { Calculator, Calendar, Save, Award, TrendingUp, ChefHat, Banknote } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function KPIPayrollManager() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleCalculate = async () => {
    setLoading(true);
    setError(null);
    setData([]);
    
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('calculate_kpi_payroll', { p_month_year: month });
      if (rpcError) throw rpcError;
      
      setData(rpcData || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePayroll = async (staff) => {
    if (!window.confirm(`Chốt lương tháng ${month} cho ${staff.staff_name}?`)) return;
    
    setIsSaving(true);
    try {
      const totalSalary = Number(staff.base_salary) + Number(staff.kpi_bonus);
      
      const { error } = await supabase.from('hnm_payrolls').upsert([{
        staff_id: staff.staff_id,
        month_year: month,
        work_days: 26, // Giả định công chuẩn
        base_salary: staff.base_salary,
        allowance: staff.kpi_bonus, // Đưa KPI vào phần phụ cấp/thưởng
        actual_salary: staff.base_salary,
        net_salary: totalSalary,
        status: 'DRAFT'
      }], { onConflict: 'staff_id, month_year' }); // Yêu cầu DB có unique constraint hoặc dùng logic update

      if (error) throw error;
      
      toast.success(`Đã chốt lương tháng ${month} cho ${staff.staff_name}!`);
      // Xóa khỏi danh sách chờ
      setData(prev => prev.filter(item => item.staff_id !== staff.staff_id));
    } catch (err) {
      toast.error('Lỗi lưu bảng lương: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-6xl mx-auto space-y-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Award className="w-7 h-7 text-blue-600" /> Tính lương theo KPI (Output-based)
              </h1>
              <p className="text-slate-500 mt-1 text-sm">Tự động tính thưởng dựa trên số món đã nấu và doanh thu mang lại</p>
            </div>
            
            <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
              <Calendar size={18} className="text-slate-400 ml-2" />
              <input 
                type="month" 
                value={month} 
                onChange={(e) => setMonth(e.target.value)}
                className="font-bold text-slate-700 outline-none bg-transparent py-1"
              />
              <button onClick={handleCalculate} disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition ml-2">
                Tính KPI
              </button>
            </div>
          </div>

          {loading && <LoadingState rows={4} variant="row" label="Đang tính toán hiệu suất..." className="mt-8 bg-white p-6 rounded-xl border" />}

          {error && (
            <div className="mt-8">
              <ErrorState title="Lỗi tính KPI" message={error} onRetry={handleCalculate} />
            </div>
          )}

          {!loading && !error && data.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 animate-fadeIn">
              <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-800">Bảng lương tháng {month}</h2>
                <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">Lương cơ bản + Thưởng KPI</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-100 text-slate-600 border-b">
                    <tr>
                      <th className="p-3 font-semibold">Nhân viên</th>
                      <th className="p-3 font-semibold text-center text-amber-600"><ChefHat size={14} className="inline mr-1"/> Món đã nấu</th>
                      <th className="p-3 font-semibold text-center text-emerald-600"><TrendingUp size={14} className="inline mr-1"/> Doanh thu</th>
                      <th className="p-3 font-semibold text-right">Lương CB</th>
                      <th className="p-3 font-semibold text-right text-blue-600">Thưởng KPI</th>
                      <th className="p-3 font-semibold text-right text-rose-600">Tổng nhận</th>
                      <th className="p-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.map((staff) => (
                      <tr key={staff.staff_id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-bold text-slate-800">{staff.staff_name}</td>
                        <td className="p-3 text-center font-semibold text-slate-700">{staff.total_dishes}</td>
                        <td className="p-3 text-center font-semibold text-slate-700">{formatMoney(staff.total_revenue)}</td>
                        <td className="p-3 text-right text-slate-600">{formatMoney(staff.base_salary)}</td>
                        <td className="p-3 text-right font-bold text-blue-600">+ {formatMoney(staff.kpi_bonus)}</td>
                        <td className="p-3 text-right font-black text-rose-600">{formatMoney(Number(staff.base_salary) + Number(staff.kpi_bonus))}</td>
                        <td className="p-3 text-center">
                          <button 
                            onClick={() => handleSavePayroll(staff)}
                            disabled={isSaving}
                            className="px-3 py-1.5 bg-emerald-50 text-emerald-600 font-bold rounded-lg hover:bg-emerald-100 transition disabled:opacity-50 flex items-center gap-1 mx-auto"
                          >
                            <Save size={14} /> Chốt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loading && !error && data.length === 0 && (
            <div className="mt-8">
              <EmptyState 
                icon={Banknote} 
                title="Chưa có dữ liệu KPI" 
                description="Không có nhân viên nào có hoạt động (nấu ăn/bán hàng) trong tháng này, hoặc đã chốt xong." 
              />
            </div>
          )}

        </div>
      </div>
    </ErrorBoundary>
  );
}