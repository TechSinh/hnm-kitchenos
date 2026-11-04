import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calculator, FileSpreadsheet, RefreshCw, Users, 
  Clock, AlertTriangle, Banknote, CheckCircle2, X, Download, ChevronRight, Lock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function PayrollManager() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  
  const [payrolls, setPayrolls] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ==========================================
  // FETCH DATA (SIÊU AN TOÀN - KHÔNG DÙNG JOIN)
  // ==========================================
  const fetchPayrolls = async () => {
    setLoading(true);
    try {
      const { data: payrollData, error: payrollErr } = await supabase
        .from('hnm_payrolls')
        .select('*')
        .eq('month_year', selectedMonth)
        .order('created_at', { ascending: false });

      if (payrollErr) throw payrollErr;

      const { data: staffData, error: staffErr } = await supabase
        .from('hnm_staff_profiles')
        .select('id, full_name, employee_code, department');

      if (staffErr) throw staffErr;

      const staffMap = {};
      (staffData || []).forEach(staff => {
        staffMap[staff.id] = staff;
      });

      const mergedData = (payrollData || []).map(p => ({
        ...p,
        staffInfo: staffMap[p.staff_id] || { 
          full_name: 'Nhân viên đã xóa', 
          employee_code: 'N/A', 
          department: 'N/A' 
        }
      }));

      setPayrolls(mergedData);
    } catch (err) {
      console.error("Lỗi tải bảng lương:", err);
      toast.error("Không thể tải bảng lương: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayrolls();
  }, [selectedMonth]);

  // ==========================================
  // TÍNH LƯƠNG TỰ ĐỘNG
  // ==========================================
  const handleAutoCalculate = async () => {
    const isOverwrite = payrolls.length > 0;
    const confirmMsg = isOverwrite 
      ? `Bảng lương tháng ${selectedMonth} ĐÃ CÓ DỮ LIỆU. Bạn có chắc chắn muốn TÍNH LẠI và ghi đè?`
      : `Hệ thống sẽ tính lương cho tất cả nhân viên trong tháng ${selectedMonth}. Bạn có chắc chắn?`;

    if (!window.confirm(confirmMsg)) return;
    
    setIsCalculating(true);
    try {
      const { data: staffs, error: staffErr } = await supabase
        .from('hnm_staff_profiles')
        .select('id, base_salary')
        .eq('status', 'Active');
      if (staffErr) throw staffErr;

      if (!staffs || staffs.length === 0) {
        throw new Error("Không có nhân viên nào đang hoạt động để tính lương!");
      }

      const startDate = `${selectedMonth}-01`;
      const endDate = new Date(new Date(startDate).getFullYear(), new Date(startDate).getMonth() + 1, 0).toISOString().split('T')[0];
      
      const { data: attendance } = await supabase.from('hnm_attendance').select('staff_id, check_in_time, status').gte('work_date', startDate).lte('work_date', endDate);
      const { data: violations } = await supabase.from('hnm_violations').select('employee_id, deduction_amount').gte('created_at', startDate).lte('created_at', `${endDate}T23:59:59`);
      const { data: advances } = await supabase.from('payroll_advances').select('staff_id, amount').gte('created_at', startDate).lte('created_at', `${endDate}T23:59:59`);

      const standardWorkDays = 26; 
      
      const calculatedData = staffs.map(staff => {
        const baseSalary = Number(staff.base_salary) || 6000000; 
        const staffAtt = (attendance || []).filter(a => a.staff_id === staff.id);
        const uniqueWorkDays = new Set(staffAtt.map(a => a.check_in_time?.split('T')[0])).size;
        const lateCount = staffAtt.filter(a => a.status === 'LATE').length;
        
        const penaltyLate = lateCount * 50000; 
        const staffVio = (violations || []).filter(v => v.employee_id === staff.id);
        const penaltyViolation = staffVio.reduce((sum, v) => sum + Number(v.deduction_amount || 0), 0);
        const staffAdv = (advances || []).filter(a => a.staff_id === staff.id);
        const totalAdvance = staffAdv.reduce((sum, a) => sum + Number(a.amount || 0), 0);

        const actualSalary = (baseSalary / standardWorkDays) * uniqueWorkDays;
        const allowance = 500000; 
        const insurance = baseSalary * 0.105; 
        const totalPenalty = penaltyLate + penaltyViolation;
        
        const netSalary = actualSalary + allowance - insurance - totalAdvance - totalPenalty;

        return {
          staff_id: staff.id,
          month_year: selectedMonth,
          work_days: uniqueWorkDays,
          early_leave_count: lateCount,
          base_salary: baseSalary,
          actual_salary: actualSalary,
          allowance: allowance,
          insurance: insurance,
          advance: totalAdvance,
          penalty: totalPenalty,
          net_salary: netSalary < 0 ? 0 : netSalary,
          status: 'DRAFT'
        };
      });

      const { error: upsertErr } = await supabase
        .from('hnm_payrolls')
        .upsert(calculatedData, { onConflict: 'staff_id, month_year' });

      if (upsertErr) throw upsertErr;

      toast.success(`Đã tính xong lương tháng ${selectedMonth}!`);
      fetchPayrolls();

    } catch (err) {
      toast.error("Lỗi tính lương: " + err.message);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleApprovePayroll = async () => {
    if (!window.confirm("CHỐT bảng lương tháng này? Sau khi chốt sẽ không thể tính lại.")) return;
    try {
      const { error } = await supabase.from('hnm_payrolls').update({ status: 'APPROVED' }).eq('month_year', selectedMonth).eq('status', 'DRAFT');
      if (error) throw error;
      toast.success("Đã chốt bảng lương thành công!");
      fetchPayrolls();
    } catch (err) {
      toast.error("Lỗi chốt lương: " + err.message);
    }
  };

  const stats = useMemo(() => {
    const totalNet = payrolls.reduce((sum, p) => sum + Number(p.net_salary || 0), 0);
    const totalIns = payrolls.reduce((sum, p) => sum + Number(p.insurance || 0), 0);
    const totalAllow = payrolls.reduce((sum, p) => sum + Number(p.allowance || 0), 0);
    const totalPenalty = payrolls.reduce((sum, p) => sum + Number(p.penalty || 0), 0);
    return { totalNet, totalIns, totalAllow, totalPenalty };
  }, [payrolls]);

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  const filteredPayrolls = payrolls.filter(p => 
    p.staffInfo?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.staffInfo?.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Bảng công & Tính lương
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Dữ liệu đồng bộ từ Chấm công & Xử phạt</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => navigate('/attendance')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
            <Clock className="w-4 h-4 text-emerald-600" /> Chấm công
          </button>
          <button onClick={() => navigate('/qa-inspection')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
            <AlertTriangle className="w-4 h-4 text-red-600" /> Vi phạm
          </button>

          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm bg-white ml-2"
          />

          <button onClick={fetchPayrolls} className="p-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 shadow-sm transition-colors" title="Làm mới">
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-blue-500' : ''}`} />
          </button>

          <button 
            onClick={handleAutoCalculate}
            disabled={isCalculating}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors ml-2"
          >
            {isCalculating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
            {isCalculating ? 'Đang tính...' : (payrolls.length > 0 ? 'Tính lại lương' : 'Tính lương tự động')}
          </button>
          
          <button 
            onClick={handleApprovePayroll}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2 shadow-sm transition-colors"
          >
            <Lock className="w-4 h-4" /> Chốt lương
          </button>
          <button className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 flex items-center gap-2 shadow-sm transition-colors">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
        </div>
      </div>

      {/* THANH TRẠNG THÁI */}
      <div className="mb-6 bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-slate-500 uppercase">Trạng thái tháng {selectedMonth}:</span>
          {payrolls.length === 0 ? (
            <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm font-bold border border-slate-300">Chưa có dữ liệu</span>
          ) : payrolls.some(p => p.status === 'DRAFT') ? (
            <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-bold border border-amber-300 animate-pulse">Bản nháp (Chưa chốt)</span>
          ) : (
            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-bold border border-emerald-300">Đã chốt sổ</span>
          )}
        </div>
        <div className="text-sm text-slate-500 italic">Hiển thị dữ liệu tháng {selectedMonth}</div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TỔNG QUỸ LƯƠNG <Banknote className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600">{formatVND(stats.totalNet)}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TỔNG PHỤ CẤP <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{formatVND(stats.totalAllow)}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-purple-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TRỪ BHXH (10.5%) <FileSpreadsheet className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-600">{formatVND(stats.totalIns)}</div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500">
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            TỔNG TIỀN PHẠT <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{formatVND(stats.totalPenalty)}</div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="relative w-full md:w-96">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm tên hoặc mã nhân viên..." 
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Nhân viên</th>
                <th className="px-4 py-3 font-semibold text-center">Công</th>
                <th className="px-4 py-3 font-semibold text-center">Sáng sớm</th>
                <th className="px-4 py-3 font-semibold text-right">Lương CB</th>
                <th className="px-4 py-3 font-semibold text-right">Lương công</th>
                <th className="px-4 py-3 font-semibold text-right">Phụ cấp</th>
                <th className="px-4 py-3 font-semibold text-right">Trừ BHXH</th>
                <th className="px-4 py-3 font-semibold text-right">Tạm ứng</th>
                <th className="px-4 py-3 font-semibold text-right">Phạt</th>
                <th className="px-4 py-3 font-semibold text-right text-emerald-400">Thực lĩnh</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-center">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="12" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredPayrolls.length === 0 ? (
                <tr>
                  <td colSpan="12" className="p-12 text-center text-slate-400">
                    <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>Chưa có dữ liệu lương tháng này.</p>
                    <p className="text-sm mt-1">Hãy bấm nút <strong className="text-blue-500">"Tính lương tự động"</strong> ở trên để hệ thống tổng hợp dữ liệu.</p>
                  </td>
                </tr>
              ) : (
                filteredPayrolls.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{p.staffInfo?.full_name}</div>
                      <div className="text-xs text-slate-500">{p.staffInfo?.employee_code} - {p.staffInfo?.department}</div>
                    </td>
                    <td className="px-4 py-3 text-center font-bold">{p.work_days}</td>
                    <td className="px-4 py-3 text-center text-red-500">{p.early_leave_count > 0 ? p.early_leave_count : '-'}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.base_salary)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.actual_salary)}</td>
                    <td className="px-4 py-3 text-right text-emerald-600">+{formatVND(p.allowance)}</td>
                    <td className="px-4 py-3 text-right text-purple-600">-{formatVND(p.insurance)}</td>
                    <td className="px-4 py-3 text-right text-amber-600">-{formatVND(p.advance)}</td>
                    <td className="px-4 py-3 text-right text-red-600">-{formatVND(p.penalty)}</td>
                    <td className="px-4 py-3 text-right font-black text-blue-600 text-base">{formatVND(p.net_salary)}</td>
                    <td className="px-4 py-3 text-center">
                      {p.status === 'DRAFT' && <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold border border-amber-200">Nháp</span>}
                      {p.status === 'APPROVED' && <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs font-bold border border-emerald-200">Đã chốt</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button 
                        onClick={() => { setSelectedPayroll(p); setIsModalOpen(true); }}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Xem chi tiết"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CHI TIẾT LƯƠNG */}
      {isModalOpen && selectedPayroll && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-400"/> Phiếu Lương Chi Tiết
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="text-center border-b pb-4">
                <div className="text-lg font-bold text-slate-800">{selectedPayroll.staffInfo?.full_name}</div>
                <div className="text-sm text-slate-500">Mã NV: {selectedPayroll.staffInfo?.employee_code} | Tháng {selectedPayroll.month_year}</div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-600">Lương cơ bản:</span> <span className="font-semibold">{formatVND(selectedPayroll.base_salary)}</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Ngày công thực tế:</span> <span className="font-semibold">{selectedPayroll.work_days} ngày</span></div>
                <div className="flex justify-between text-red-600"><span>Số lần đi muộn:</span> <span>{selectedPayroll.early_leave_count} lần</span></div>
                <div className="border-t pt-2 mt-2 flex justify-between text-emerald-600">
                  <span>(+) Lương theo công:</span> <span className="font-semibold">{formatVND(selectedPayroll.actual_salary)}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>(+) Phụ cấp:</span> <span className="font-semibold">{formatVND(selectedPayroll.allowance)}</span>
                </div>
                <div className="flex justify-between text-purple-600">
                  <span>(-) Trừ BHXH (10.5%):</span> <span className="font-semibold">{formatVND(selectedPayroll.insurance)}</span>
                </div>
                <div className="flex justify-between text-amber-600">
                  <span>(-) Tạm ứng:</span> <span className="font-semibold">{formatVND(selectedPayroll.advance)}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>(-) Phạt vi phạm:</span> <span className="font-semibold">{formatVND(selectedPayroll.penalty)}</span>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex justify-between items-center mt-4">
                <span className="font-bold text-blue-900 uppercase">Thực lĩnh:</span>
                <span className="text-2xl font-black text-blue-700">{formatVND(selectedPayroll.net_salary)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}