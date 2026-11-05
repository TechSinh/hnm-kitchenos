import React, { useState, useEffect, useMemo } from 'react';
import { 
  Fingerprint, CheckCircle2, Clock, LogIn, LogOut, 
  CalendarDays, Banknote, RefreshCw, AlertCircle, FileSpreadsheet
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { loadCanonicalStaff } from '../../lib/staffDirectory';

// Cấu hình 4 ca làm việc (Khớp với Lịch trực)
const SHIFTS_CONFIG = [
  { id: 'SANG', name: 'Ca Sáng', start: '06:00', end: '14:00' },
  { id: 'TRUA', name: 'Ca Trưa', start: '10:00', end: '18:00' }, // Ví dụ
  { id: 'CHIEU', name: 'Ca Chiều', start: '14:00', end: '22:00' },
  { id: 'DEM', name: 'Ca Đêm', start: '22:00', end: '06:00' },
];

export default function AttendanceManager() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [employees, setEmployees] = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  
  // State Form
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedShift, setSelectedShift] = useState('SANG');

  const now = new Date();
  const todayStr = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách nhân viên Active
      const staffDirectory = await loadCanonicalStaff();
      setEmployees([...staffDirectory].sort((a, b) =>
        a.full_name.localeCompare(b.full_name, 'vi')
      ));

      // 2. Lấy lịch sử chấm công hôm nay
      const { data: logsData, error: logsErr } = await supabase
        .from('hnm_attendance')
        .select('*')
        .eq('work_date', todayStr)
        .order('created_at', { ascending: false });

      if (logsErr) throw logsErr;
      const staffById = new Map(staffDirectory.map((staff) => [staff.id, staff]));
      setTodayLogs((logsData || []).map((log) => ({
        ...log,
        staff: staffById.get(log.staff_id) || null
      })));

    } catch (err) {
      console.error("Lỗi tải dữ liệu chấm công:", err);
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ==========================================
  // LOGIC XỬ LÝ CHECK IN / OUT
  // ==========================================
  // Kiểm tra xem nhân viên đã chấm công hôm nay chưa
  const getEmployeeLog = (empId) => {
    return todayLogs.find(log => log.staff_id === empId);
  };

  const handleCheckInOut = async (e) => {
    e.preventDefault();
    if (!selectedEmployeeId) return toast.error("Vui lòng chọn nhân viên!");

    const existingLog = getEmployeeLog(selectedEmployeeId);
    setIsSubmitting(true);

    try {
      const now = new Date().toISOString();

      if (!existingLog) {
        // TRƯỜNG HỢP 1: CHƯA CHẤM CÔNG -> CHECK IN
        const shiftInfo = SHIFTS_CONFIG.find(s => s.id === selectedShift);
        
        // Tính toán đi muộn (So sánh giờ hiện tại với giờ bắt đầu ca)
        const [startHour, startMinute] = shiftInfo.start.split(':').map(Number);
        const shiftStartTime = new Date();
        shiftStartTime.setHours(startHour, startMinute, 0, 0);
        
        let status = 'PRESENT';
        if (new Date() > shiftStartTime) {
          status = 'LATE'; // Đi muộn
        }

        const { error } = await supabase.from('hnm_attendance').insert([{
          staff_id: selectedEmployeeId,
          work_date: todayStr,
          check_in_time: now,
          shift_type: selectedShift,
          status: status,
          source: 'MANUAL'
        }]);

        if (error) throw error;
        toast.success(`Đã ghi nhận VÀO CA (${shiftInfo.name}). ${status === 'LATE' ? 'Trạng thái: Đi muộn!' : ''}`);

      } else if (existingLog && !existingLog.check_out_time) {
        // TRƯỜNG HỢP 2: ĐÃ CHECK IN, CHƯA CHECK OUT -> CHECK OUT
        const { error } = await supabase
          .from('hnm_attendance')
          .update({ check_out_time: now })
          .eq('id', existingLog.id);

        if (error) throw error;
        toast.success("Đã ghi nhận TAN CA thành công!");

      } else {
        // TRƯỜNG HỢP 3: ĐÃ CHECK IN VÀ OUT RỒI
        toast.error("Nhân viên này đã hoàn thành ca làm việc hôm nay!");
      }

      setSelectedEmployeeId(''); // Reset form
      fetchData();
    } catch (err) {
      toast.error("Lỗi chấm công: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Thống kê nhanh
  const stats = useMemo(() => {
    const totalIn = todayLogs.length;
    const lateCount = todayLogs.filter(l => l.status === 'LATE').length;
    const completed = todayLogs.filter(l => l.check_out_time).length;
    return { totalIn, lateCount, completed };
  }, [todayLogs]);

  // Format giờ
  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER & LIÊN KẾT MENU */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Fingerprint className="w-7 h-7 text-blue-600" /> Máy Chấm Công
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Hôm nay, {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => navigate('/schedule')}
            className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors"
          >
            <CalendarDays className="w-4 h-4 text-blue-600" /> Xem Lịch trực
          </button>
          <button 
            onClick={() => navigate('/payroll')}
            className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors"
          >
            <Banknote className="w-4 h-4 text-emerald-600" /> Bảng lương
          </button>
          <button 
            onClick={fetchData}
            className="px-3 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-700 flex items-center gap-2 shadow-sm transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* CỘT TRÁI: FORM CHẤM CÔNG */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2 mb-4 border-b pb-2">
              <LogIn className="w-5 h-5 text-emerald-600" /> Chấm công vào ca
            </h2>

            <form onSubmit={handleCheckInOut} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Chọn nhân viên</label>
                <select 
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  required
                >
                  <option value="">-- Chọn nhân viên --</option>
                  {employees.map(emp => {
                    const log = getEmployeeLog(emp.id);
                    return (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.employee_code}) 
                        {log ? (log.check_out_time ? ' - Đã xong ca' : ' - Đang trong ca') : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Chọn ca - Chỉ hiển thị khi chưa có log, hoặc đã tan ca (để chọn ca khác) */}
              {(!selectedEmployeeId || !getEmployeeLog(selectedEmployeeId) || getEmployeeLog(selectedEmployeeId)?.check_out_time) && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Ca làm việc</label>
                  <div className="grid grid-cols-2 gap-2">
                    {SHIFTS_CONFIG.map(shift => (
                      <button
                        key={shift.id}
                        type="button"
                        onClick={() => setSelectedShift(shift.id)}
                        className={`p-2 rounded-lg border text-sm font-semibold transition-all ${
                          selectedShift === shift.id 
                            ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {shift.name} <br/>
                        <span className="text-xs font-normal text-slate-500">{shift.start} - {shift.end}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Hiển thị thông tin nếu nhân viên đang trong ca */}
              {selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out_time && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-amber-800">Đang trong ca làm việc</div>
                    <div className="text-xs text-amber-700">Giờ vào: {formatTime(getEmployeeLog(selectedEmployeeId).check_in_time)}</div>
                  </div>
                </div>
              )}

              <button 
                type="submit" 
                disabled={isSubmitting || !selectedEmployeeId}
                className={`w-full py-3 rounded-lg font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-colors ${
                  selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out_time
                    ? 'bg-rose-600 hover:bg-rose-700' 
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isSubmitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : 
                 (selectedEmployeeId && getEmployeeLog(selectedEmployeeId) && !getEmployeeLog(selectedEmployeeId)?.check_out_time) 
                   ? <><LogOut className="w-5 h-5"/> XÁC NHẬN TAN CA</> 
                   : <><LogIn className="w-5 h-5"/> XÁC NHẬN VÀO CA</>
                }
              </button>
            </form>
          </div>

          {/* THỐNG KÊ NHANH */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
              <div className="text-xs font-semibold text-slate-500 uppercase">Đã vào ca</div>
              <div className="text-2xl font-bold text-blue-600">{stats.totalIn} <span className="text-sm font-normal text-slate-500">người</span></div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
              <div className="text-xs font-semibold text-slate-500 uppercase">Đi muộn</div>
              <div className="text-2xl font-bold text-red-600">{stats.lateCount} <span className="text-sm font-normal text-slate-500">người</span></div>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: LỊCH SỬ CHẤM CÔNG HÔM NAY */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden h-full flex flex-col">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" /> Lịch sử chấm công hôm nay
              </h2>
              <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full">
                {todayLogs.length} lượt
              </span>
            </div>
            
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nhân viên</th>
                    <th className="px-4 py-3 font-semibold text-center">Ca</th>
                    <th className="px-4 py-3 font-semibold text-center">Giờ vào</th>
                    <th className="px-4 py-3 font-semibold text-center">Giờ ra</th>
                    <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan="5" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
                  ) : todayLogs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-12 text-center text-slate-400">
                        <Fingerprint className="w-12 h-12 mx-auto mb-3 opacity-20" />
                        <p>Chưa có ai chấm công hôm nay</p>
                      </td>
                    </tr>
                  ) : (
                    todayLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{log.staff?.full_name}</div>
                          <div className="text-xs text-slate-500 font-mono">{log.staff?.employee_code}</div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded text-xs font-bold">
                            {SHIFTS_CONFIG.find(s => s.id === log.shift_type)?.name || log.shift_type}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-emerald-600">
                          {formatTime(log.check_in_time)}
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-rose-600">
                          {formatTime(log.check_out_time)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {log.status === 'LATE' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded border border-red-200">
                              <AlertCircle className="w-3 h-3"/> Đi muộn
                            </span>
                          ) : log.check_out_time ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                              <CheckCircle2 className="w-3 h-3"/> Đã xong ca
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                              <Clock className="w-3 h-3"/> Đang làm
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}