import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  Plus, X, RefreshCw, Sun, Moon, Sunset, Users, UserCheck, ShieldAlert
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const SHIFTS = [
  { code: 'SANG', name: 'Ca Sáng', time: '06:00 - 14:00', icon: Sun, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', start: '06:00', end: '14:00' },
  { code: 'CHIEU', name: 'Ca Chiều', time: '14:00 - 22:00', icon: Sunset, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', start: '14:00', end: '22:00' },
  { code: 'TOI', name: 'Ca Tối', time: '22:00 - 06:00', icon: Moon, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', start: '22:00', end: '06:00' },
];

const DAYS_OF_WEEK = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

export default function ScheduleManager() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [shiftsData, setShiftsData] = useState([]); 
  const [employees, setEmployees] = useState([]);
  const [dbShifts, setDbShifts] = useState([]); 
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedShiftCode, setSelectedShiftCode] = useState(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getStartOfWeek = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };

  const startOfWeek = useMemo(() => getStartOfWeek(currentDate), [currentDate]);

  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      const year = day.getFullYear();
      const month = String(day.getMonth() + 1).padStart(2, '0');
      const date = String(day.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${date}`;

      days.push({
        fullDate: day,
        dateStr: dateStr, 
        dayName: DAYS_OF_WEEK[i],
        dateDisplay: `${date}/${month}`
      });
    }
    return days;
  }, [startOfWeek]);

  const changeWeek = (offset) => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + (offset * 7));
    setCurrentDate(newDate);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: staffData, error: staffError } = await supabase
        .from('employees')
        .select('id, full_name, employee_code')
        .eq('status', 'ACTIVE');
      if (staffError) throw staffError;
      setEmployees(staffData || []);

      const { data: workShifts, error: shiftErr } = await supabase
        .from('work_shifts')
        .select('id, shift_code, shift_name');
      
      // Nếu RLS chặn đọc work_shifts, ta vẫn có mảng rỗng, nhưng hàm save sẽ tự tạo
      if (!shiftErr) setDbShifts(workShifts || []);

      const startDateStr = weekDays[0].dateStr;
      const endDateStr = weekDays[6].dateStr;

      const { data: scheduleData, error: schedErr } = await supabase
        .from('monthly_schedules')
        .select(`
          id, work_date, shift_id, employee_id,
          employees (full_name)
        `)
        .gte('work_date', startDateStr)
        .lte('work_date', endDateStr);

      if (schedErr) throw schedErr;
      setShiftsData(scheduleData || []);
    } catch (err) {
      console.error("Lỗi tải dữ liệu:", err);
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [weekDays]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddShiftClick = (dateStr, shiftCode) => {
    setSelectedDate(dateStr);
    setSelectedShiftCode(shiftCode);
    setSelectedEmployeeId('');
    setIsModalOpen(true);
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    if (!selectedEmployeeId) return toast.error("Vui lòng chọn nhân viên!");

    setIsSubmitting(true);
    try {
      // 🟢 SỬA LỖI TẠI ĐÂY: Tự động tìm hoặc tạo mới ca làm việc trực tiếp trong DB
      let shiftId = null;
      
      // 1. Thử tìm ca trong DB
      const { data: existingShift } = await supabase
        .from('work_shifts')
        .select('id')
        .eq('shift_code', selectedShiftCode)
        .maybeSingle();

      if (existingShift) {
        shiftId = existingShift.id;
      } else {
        // 2. Nếu chưa có, tự động tạo mới
        const shiftConfig = SHIFTS.find(s => s.code === selectedShiftCode);
        const { data: newShift, error: createErr } = await supabase
          .from('work_shifts')
          .insert({
            shift_code: shiftConfig.code,
            shift_name: shiftConfig.name,
            start_time: shiftConfig.start,
            end_time: shiftConfig.end
          })
          .select('id')
          .single();
          
        if (createErr) throw new Error("Không thể khởi tạo ca làm việc: " + createErr.message);
        shiftId = newShift.id;
      }

      // 3. Tiến hành xếp ca
      const payload = {
        work_date: selectedDate,
        shift_id: shiftId,
        employee_id: selectedEmployeeId
      };

      const { error } = await supabase.from('monthly_schedules').insert([payload]);
      
      // Nếu Trigger chặn (hết hạn KSK/ATTP), lỗi sẽ được ném ra ở đây
      if (error) throw error;

      toast.success("Đã xếp ca thành công!");
      setIsModalOpen(false);
      fetchData(); 
    } catch (err) {
      toast.error(err.message, { duration: 6000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteShift = async (scheduleId, e) => {
    e.stopPropagation();
    if (!(await confirmAction("Bạn có chắc muốn hủy ca trực này?"))) return;

    try {
      const { error } = await supabase.from('monthly_schedules').delete().eq('id', scheduleId);
      if (error) throw error;
      
      toast.success("Đã hủy ca trực!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi xóa ca: " + err.message);
    }
  };

  const getShiftsForCell = (dateStr, shiftCode) => {
    const shiftInfo = dbShifts.find(s => s.shift_code === shiftCode);
    if (!shiftInfo) return [];
    
    return shiftsData.filter(s => 
      s.work_date === dateStr && 
      s.shift_id === shiftInfo.id
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon className="w-7 h-7 text-blue-600" /> Lịch Trực Nhân Sự
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Hệ thống tự động chặn xếp ca nếu nhân viên hết hạn KSK/ATTP</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/attendance')} className="min-h-11 px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <UserCheck className="w-4 h-4 text-emerald-600" /> Xem Chấm công
          </button>
          <button onClick={() => navigate('/staff')} className="min-h-11 px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Users className="w-4 h-4 text-blue-600" /> Hồ sơ Nhân sự
          </button>

          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg p-1 shadow-sm ml-0 xl:ml-4">
            <button onClick={() => changeWeek(-1)} aria-label="Tuần trước" className="inline-flex h-11 w-11 items-center justify-center hover:bg-slate-100 rounded transition-colors text-slate-600">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-4 font-bold text-slate-700 min-w-[120px] text-center">
              {weekDays[0].dateDisplay} - {weekDays[6].dateDisplay}
            </div>
            <button onClick={() => changeWeek(1)} aria-label="Tuần sau" className="inline-flex h-11 w-11 items-center justify-center hover:bg-slate-100 rounded transition-colors text-slate-600">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* BẢNG LỊCH TRỰC */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="px-4 py-4 font-semibold w-40 border-r border-slate-700">Ca trực</th>
                {weekDays.map((day, index) => (
                  <th key={`th-${day.dateStr}-${index}`} className="px-4 py-3 font-semibold text-center border-r border-slate-700 last:border-0 w-[12%]">
                    <div className="text-sm">{day.dayName}</div>
                    <div className="text-xs text-slate-400 font-normal">{day.dateDisplay}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {SHIFTS.map(shift => {
                const ShiftIcon = shift.icon;
                return (
                  <tr key={shift.code} className="hover:bg-slate-50/50">
                    <td className={`px-4 py-4 border-r border-slate-200 align-top ${shift.bg}`}>
                      <div className={`font-bold flex items-center gap-2 ${shift.color}`}>
                        <ShiftIcon className="w-4 h-4" /> {shift.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{shift.time}</div>
                    </td>

                    {weekDays.map((day, dayIdx) => {
                      const assignedShifts = getShiftsForCell(day.dateStr, shift.code);
                      
                      return (
                        <td key={`td-${day.dateStr}-${shift.code}-${dayIdx}`} className="px-2 py-2 border-r border-slate-200 align-top h-32">
                          <div className="flex flex-col gap-2 h-full">
                            {assignedShifts.map((as) => (
                              <div key={as.id} className={`text-xs p-2 rounded-md border ${shift.border} ${shift.bg} flex justify-between items-start group`}>
                                <div className="font-semibold truncate pr-1 text-slate-700">
                                  {as.employees?.full_name || 'Lỗi dữ liệu'}
                                </div>
                                <button 
                                  onClick={(e) => handleDeleteShift(as.id, e)}
                                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-slate-400 hover:text-red-500 sm:h-7 sm:w-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 transition-opacity"
                                  title="Hủy ca trực"
                                  aria-label="Hủy ca trực"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}

                            <button 
                              onClick={() => handleAddShiftClick(day.dateStr, shift.code)}
                              aria-label="Thêm ca trực" className="flex-1 min-h-[44px] border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-all"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PHÂN CA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-blue-400"/> Phân Ca Trực
              </h3>
              <button onClick={() => setIsModalOpen(false)} aria-label="Đóng" className="inline-flex h-11 w-11 items-center justify-center hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSaveShift} className="p-5 space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex justify-between items-center">
                <div>
                  <div className="text-xs text-slate-500 font-semibold uppercase">Ngày trực</div>
                  <div className="font-bold text-slate-800">
                    {selectedDate && new Date(selectedDate).toLocaleDateString('vi-VN')}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500 font-semibold uppercase">Ca</div>
                  <div className="font-bold text-blue-600">
                    {SHIFTS.find(s => s.code === selectedShiftCode)?.name}
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-start gap-2 mb-2">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 font-medium">
                  Hệ thống sẽ chặn không cho xếp ca nếu nhân viên này đã hết hạn Khám sức khỏe hoặc chứng chỉ ATTP.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Chọn nhân viên</label>
                <select aria-label="Chọn nhân viên" 
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  aria-label="Chọn nhân viên" className="w-full min-h-11 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  required
                >
                  <option value="">-- Chọn nhân viên --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} ({emp.employee_code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="min-h-11 px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button type="submit" disabled={isSubmitting} className="min-h-11 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm">
                  {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {isSubmitting ? 'Đang lưu...' : 'Xếp Ca'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}