import React, { useState, useEffect } from 'react';
import { ClipboardList, Lock, Unlock, Loader2, Calendar, FileSpreadsheet, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function AttendanceReconciliation() {
  const [monthYear, setMonthYear] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [locking, setLocking] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Kiểm tra xem tháng này đã chốt sổ chưa
      const { data: lockData } = await supabase
        .from('hnm_attendance_locks')
        .select('*')
        .eq('month_year', monthYear)
        .maybeSingle();
      
      const locked = !!lockData;
      setIsLocked(locked);

      // 2. Lấy danh sách nhân viên
      const { data: emps, error: empErr } = await supabase
        .from('hnm_employees')
        .select('employee_id, full_name, position_title')
        .eq('status', 'ACTIVE')
        .order('full_name');
      
      if (empErr) throw empErr;

      // 3. Lấy lịch phân ca trong tháng
      const startDate = `${monthYear}-01`;
      const endDate = new Date(new Date(startDate).getFullYear(), new Date(startDate).getMonth() + 1, 0).toISOString().split('T')[0];

      const { data: shifts, error: shiftErr } = await supabase
        .from('hnm_shift_schedules')
        .select('employee_id, work_date, shift_type')
        .gte('work_date', startDate)
        .lte('work_date', endDate);
      
      if (shiftErr) throw shiftErr;

      // 4. Lấy đơn OT đã duyệt trong tháng
      const { data: ots, error: otErr } = await supabase
        .from('hnm_overtime_requests')
        .select('employee_id, planned_hours')
        .eq('approval_status', 'APPROVED')
        .gte('ot_date', startDate)
        .lte('ot_date', endDate);
      
      if (otErr) throw otErr;

      // 5. Tổng hợp dữ liệu
      const summary = emps.map(emp => {
        const empShifts = shifts.filter(s => s.employee_id === emp.employee_id);
        const empOTs = ots.filter(o => o.employee_id === emp.employee_id);
        
        const totalOTHours = empOTs.reduce((sum, o) => sum + Number(o.planned_hours), 0);
        
        return {
          ...emp,
          totalShifts: empShifts.length,
          totalOT: totalOTHours,
          // Giả sử mỗi ca 8 tiếng
          totalWorkHours: (empShifts.length * 8) + totalOTHours 
        };
      });

      setData(summary);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [monthYear]);

  const handleLockData = async () => {
    if (!window.confirm(`Bạn có chắc chắn CHỐT SỔ CÔNG tháng ${monthYear}?\nSau khi chốt, dữ liệu ca làm việc sẽ bị khóa vĩnh viễn và chuyển sang bộ phận tính lương.`)) return;

    setLocking(true);
    try {
      const { error } = await supabase.from('hnm_attendance_locks').insert({
        month_year: monthYear,
        locked_by: 'Admin' // Có thể lấy từ AuthContext
      });
      if (error) throw error;
      
      toast.success(`Đã chốt sổ công tháng ${monthYear} thành công!`);
      setIsLocked(true); // Cập nhật UI ngay lập tức
    } catch (err) {
      toast.error('Lỗi chốt sổ: ' + err.message);
    } finally {
      setLocking(false);
    }
  };

  const formatMonth = (str) => {
    const [year, month] = str.split('-');
    return `Tháng ${month}/${year}`;
  };

  if (loading) return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" /></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardList className="text-blue-600 w-7 h-7" /> Đối soát Công & Chốt sổ (TL.03)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Tổng hợp ngày công thực tế và giờ tăng ca để chuyển sang tính lương.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-300 px-3 py-2 rounded-lg shadow-sm">
            <Calendar size={18} className="text-slate-500"/>
            <input 
              type="month" 
              value={monthYear} 
              onChange={(e) => setMonthYear(e.target.value)} 
              className="font-bold text-slate-800 outline-none bg-transparent"
            />
          </div>
          
          <button 
            onClick={handleLockData}
            disabled={isLocked || locking}
            className={`px-5 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-all ${
              isLocked 
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed' 
                : 'bg-rose-600 text-white hover:bg-rose-700'
            }`}
          >
            {locking ? <Loader2 className="w-5 h-5 animate-spin"/> : isLocked ? <Lock className="w-5 h-5"/> : <Unlock className="w-5 h-5"/>}
            {isLocked ? 'Đã chốt sổ' : 'Chốt sổ tháng này'}
          </button>
        </div>
      </div>

      {/* Cảnh báo nếu đã chốt */}
      {isLocked && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex items-center gap-3 shadow-sm">
          <AlertTriangle className="w-6 h-6 text-amber-600" />
          <div>
            <p className="font-bold text-lg">Dữ liệu đã bị khóa!</p>
            <p className="text-sm">Bảng công tháng {formatMonth(monthYear)} đã được chốt. Mọi thay đổi về ca làm việc và OT trong tháng này đều bị hệ thống từ chối.</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-slate-800 text-white font-bold flex justify-between">
          <span>Bảng công thô - {formatMonth(monthYear)}</span>
          <span className="text-sm font-normal">Tổng nhân sự: {data.length}</span>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 border-b">
            <tr>
              <th className="p-4">Mã NV</th>
              <th className="p-4">Họ tên</th>
              <th className="p-4">Chức vụ</th>
              <th className="p-4 text-center">Số ca làm</th>
              <th className="p-4 text-center">Giờ OT (Đã duyệt)</th>
              <th className="p-4 text-center text-blue-600 font-bold bg-blue-50/50">Tổng giờ công</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500">Không có dữ liệu nhân sự.</td></tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-4 font-mono font-bold text-slate-500">{row.employee_id}</td>
                  <td className="p-4 font-bold text-slate-800">{row.full_name}</td>
                  <td className="p-4 text-slate-600">{row.position_title}</td>
                  <td className="p-4 text-center font-bold">{row.totalShifts} ca</td>
                  <td className="p-4 text-center text-amber-600 font-bold">+{row.totalOT}h</td>
                  <td className="p-4 text-center font-black text-blue-700 bg-blue-50/50 text-lg">{row.totalWorkHours}h</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}