import React, { useState, useEffect, useMemo } from 'react';
import { 
  Fingerprint, CheckCircle2, Clock, LogIn, LogOut, 
  CalendarDays, Banknote, RefreshCw, AlertCircle, UserCheck, PlayCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const SHIFTS_CONFIG = [
  { id: 'SANG', name: 'Ca Sáng', start: '06:00', end: '14:00' },
  { id: 'TRUA', name: 'Ca Trưa', start: '10:00', end: '18:00' },
  { id: 'CHIEU', name: 'Ca Chiều', start: '14:00', end: '22:00' },
  { id: 'DEM', name: 'Ca Đêm', start: '22:00', end: '06:00' },
];

export default function AttendanceManager() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [employees, setEmployees] = useState<any[]>([]);
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedShift, setSelectedShift] = useState('SANG');

  const now = new Date();
  const todayStr = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');

  const fetchData = async () => {
    setLoading(true);
    try {
      // 🟢 1. Lấy danh sách nhân viên từ bảng `employees`
      const { data: staffData, error: staffErr } = await supabase
        .from('employees')
        .select('id, full_name, employee_code')
        .eq('status', 'ACTIVE');
      if (staffErr) throw staffErr;
      
      setEmployees([...(staffData || [])].sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi')));

      // 🟢 2. Lấy log chấm công trong ngày từ bảng `timekeeping_logs`
      const { data: logsData, error: logsErr } = await supabase
        .from('timekeeping_logs')
        .select('*')
        .eq('work_date', todayStr)
        .order('check_in', { ascending: false });

      if (logsErr) throw logsErr;
      
      const staffById = new Map((staffData || []).map((staff) => [staff.id, staff]));
      setTodayLogs((logsData || []).map((log) => ({ 
        ...log, 
        staff: staffById.get(log.employee_id) || null 
      })));
      
    } catch (err: any) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const getEmployeeLog = (empId: string) => todayLogs.find(log => log.employee_id === empId);

  const handleCheckInOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) return toast.error("Vui lòng chọn nhân viên!");

    const existingLog = getEmployeeLog(selectedEmployeeId);
    setIsSubmitting(true);

    try {
      const nowIso = new Date().toISOString();

      if (!existingLog) {
        // LOGIC CHECK-IN
        const shiftInfo = SHIFTS_CONFIG.find(s => s.id === selectedShift);
        if (!shiftInfo) throw new Error("Ca làm việc không hợp lệ");
        
        // Tính giờ bắt đầu ca để check đi muộn
        const [startHour, startMinute] = shiftInfo.start.split(':').map(Number);
        const shiftStartTime = new Date();
        shiftStartTime.setHours(startHour, startMinute, 0, 0);
        
        let status: string = 'PRESENT';
        if (new Date() > shiftStartTime) status = 'LATE';

        // Tính giờ tan ca chuẩn (shift_end_time) để làm căn cứ tính OT sau này
        const [endHour, endMinute] = shiftInfo.end.split(':').map(Number);
        const shiftEndTime = new Date();
        shiftEndTime.setHours(endHour, endMinute, 0, 0);
        // Xử lý ca đêm (qua ngày hôm sau)
        if (endHour < startHour) {
          shiftEndTime.setDate(shiftEndTime.getDate() + 1);
        }

        const { error } = await supabase.from('timekeeping_logs').insert([{
          employee_id: selectedEmployeeId, 
          work_date: todayStr, 
          check_in: nowIso, 
          shift_type: selectedShift, 
          shift_end_time: shiftEndTime.toISOString(),
          status, 
          method: 'MANUAL'
        }]);
        
        if (error) throw error;
        toast.success(`Đã ghi nhận VÀO CA (${shiftInfo.name}). ${status === 'LATE' ? 'Đi muộn!' : ''}`);
        
      } else if (existingLog && !existingLog.check_out) {
        // LOGIC CHECK-OUT
        const { error } = await supabase
          .from('timekeeping_logs')
          .update({ check_out: nowIso })
          .eq('id', existingLog.id);
          
        if (error) throw error;
        toast.success("Đã ghi nhận TAN CA thành công!");
      } else {
        toast.error("Nhân viên này đã hoàn thành ca làm việc hôm nay!");
      }
      
      setSelectedEmployeeId('');
      fetchData();
    } catch (err: any) {
      toast.error("Lỗi chấm công: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const stats = useMemo(() => ({
    totalIn: todayLogs.length,
    lateCount: todayLogs.filter(l => l.status === 'LATE').length,
    completed: todayLogs.filter(l => l.check_out).length,
  }), [todayLogs]);

  const formatTime = (isoString: string) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Fingerprint className="w-7 h-7 text-blue-600" /> Máy Chấm Công</h1>
          <p className="text-slate-500 mt-1 text-sm">Hôm nay, {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/schedule')} className="max-md:min-h-11 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm"><CalendarDays className="w-4 h-4 text-blue-600" /> Lịch trực</button>
          <button onClick={() => navigate('/payroll')} className="max-md:min-h-11 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm"><Banknote className="w-4 h-4 text-emerald-600" /> Bảng lương</button>
          <button onClick={fetchData} className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 flex items-center gap-2 shadow-sm"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500 flex justify-between items-center">
          <div><p className="text-sm font-semibold text-slate-500">Đã vào ca</p><p className="text-2xl font-bold text-blue-600 mt-1">{stats.totalIn} <span className="text-sm font-normal text-slate-500">người</span></p></div>
          <UserCheck className="w-8 h-8 text-blue-100" />
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500 flex justify-between items-center">
          <div><p className="text-sm font-semibold text-slate-500">Đi muộn</p><p className="text-2xl font-bold text-red-600 mt-1">{stats.lateCount} <span className="text-sm font-normal text-slate-500">người</span></p></div>
          <AlertCircle className="w-8 h-8 text-red-100" />
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500 flex justify-between items-center">
          <div><p className="text-sm font-semibold text-slate-500">Đã tan ca</p><p className="text-2xl font-bold text-emerald-600 mt-1">{stats.completed} <span className="text-sm font-normal text-slate-500">người</span></p></div>
          <CheckCircle2 className="w-8 h-8 text-emerald-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form chấm công */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-6"><PlayCircle className="w-5 h-5 text-blue-600" /> Chấm công</h2>
          <form onSubmit={handleCheckInOut} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Chọn nhân viên</label>
              <select aria-label="Chọn nhân viên" value={selectedEmployeeId} onChange={(e) => setSelectedEmployeeId(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 font-semibold text-slate-800" required>
                <option value="">-- Tìm tên nhân viên --</option>
                {employees.map(emp => {
                  const log = getEmployeeLog(emp.id);
                  return <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_code}) {log ? (log.check_out ? ' - Đã xong ca' : ' - Đang trong ca') : ''}</option>;
                })}
              </select>
            </div>

            {(!selectedEmployeeId || !getEmployeeLog(selectedEmployeeId) || getEmployeeLog(selectedEmployeeId)?.check_out) && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Ca làm việc</label>
                <div className="grid grid-cols-2 gap-2">
                  {SHIFTS_CONFIG.map(shift => (
                    <button key={shift.id} type="button" onClick={() => setSelectedShift(shift.id)} className={`p-3 rounded-xl border-2 text-sm font-bold transition-all ${selectedShift === shift.id ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                      {shift.name} <br/><span className="text-xs font-normal text-slate-500">{shift.start} - {shift.end}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div><div className="text-sm font-bold text-amber-800">Đang trong ca</div><div className="text-xs text-amber-700 mt-1">Giờ vào: {formatTime(getEmployeeLog(selectedEmployeeId).check_in)}</div></div>
              </div>
            )}

            <button type="submit" disabled={isSubmitting || !selectedEmployeeId} className={`w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5 ${selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'}`}>
              {isSubmitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : (selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out) ? <><LogOut className="w-5 h-5"/> XÁC NHẬN TAN CA</> : <><LogIn className="w-5 h-5"/> XÁC NHẬN VÀO CA</>}
            </button>
          </form>
        </div>

        {/* Bảng Lịch sử */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2"><Clock className="w-5 h-5 text-blue-600" /> Lịch sử chấm công hôm nay</h2>
            <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">{todayLogs.length} lượt</span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-white text-slate-500 border-b sticky top-0">
                <tr><th className="px-6 py-4 font-semibold">Nhân viên</th><th className="px-6 py-4 font-semibold text-center">Ca</th><th className="px-6 py-4 font-semibold text-center">Vào</th><th className="px-6 py-4 font-semibold text-center">Ra</th><th className="px-6 py-4 font-semibold text-center">Trạng thái</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr><td colSpan={5} className="p-8 text-center text-slate-500">Đang tải...</td></tr> : todayLogs.length === 0 ? <tr><td colSpan={5} className="p-12 text-center text-slate-400"><Fingerprint className="w-12 h-12 mx-auto mb-3 opacity-20" /><p>Chưa có ai chấm công</p></td></tr> : todayLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4"><div className="font-bold text-slate-800">{log.staff?.full_name}</div><div className="text-xs text-slate-500 font-mono mt-0.5">{log.staff?.employee_code}</div></td>
                    <td className="px-6 py-4 text-center"><span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-xs font-bold">{SHIFTS_CONFIG.find(s => s.id === log.shift_type)?.name || log.shift_type}</span></td>
                    <td className="px-6 py-4 text-center font-bold text-emerald-600">{formatTime(log.check_in)}</td>
                    <td className="px-6 py-4 text-center font-bold text-rose-600">{formatTime(log.check_out)}</td>
                    <td className="px-6 py-4 text-center">
                      {log.status === 'LATE' ? <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-md border border-red-200"><AlertCircle className="w-3.5 h-3.5"/> Đi muộn</span> : log.check_out ? <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md"><CheckCircle2 className="w-3.5 h-3.5"/> Đã về</span> : <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200"><Clock className="w-3.5 h-3.5"/> Đang làm</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}