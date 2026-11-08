import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  Plus, X, RefreshCw, Sun, Moon, Sunset, Users, UserCheck, Trash2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const SHIFTS = [
  { id: 'SANG', name: 'Ca Sáng', time: '06:00 - 14:00', icon: Sun, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  { id: 'CHIEU', name: 'Ca Chiều', time: '14:00 - 22:00', icon: Sunset, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
  { id: 'TOI', name: 'Ca Tối', time: '22:00 - 06:00', icon: Moon, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
];

const DAYS_OF_WEEK = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

export default function ScheduleManager() {
  const navigate = useNavigate();
  const [, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [shiftsData, setShiftsData] = useState([]);
  const [employees, setEmployees] = useState([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedShift, setSelectedShift] = useState(null);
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
        .from('hnm_staff_profiles')
        .select('id, full_name, department')
        .eq('status', 'Active');
      if (staffError) throw staffError;
      setEmployees(staffData || []);

      const startDateStr = weekDays[0].dateStr;
      const endDateStr = weekDays[6].dateStr;

      const { data: shiftData, error: shiftError } = await supabase
        .from('shifts')
        .select('*')
        .gte('shift_date', startDateStr)
        .lte('shift_date', endDateStr);

      if (shiftError) throw shiftError;
      setShiftsData(shiftData || []);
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

  const handleAddShiftClick = (dateStr, shiftId) => {
    setSelectedDate(dateStr);
    setSelectedShift(shiftId);
    setSelectedEmployeeId('');
    setIsModalOpen(true);
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    if (!selectedEmployeeId) return toast.error("Vui lòng chọn nhân viên!");

    setIsSubmitting(true);
    try {
      const payload = {
        shift_date: selectedDate,
        shift_type: selectedShift,
        staff_id: selectedEmployeeId
      };

      const { error } = await supabase.from('shifts').insert([payload]);
      if (error) throw error;

      toast.success("Đã xếp ca thành công!");
      setIsModalOpen(false);
      fetchData(); 
    } catch (err) {
      toast.error("Không thể xếp ca: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 🟢 HÀM XÓA CA AN TOÀN (Xử lý cả trường hợp staff_id bị NULL)
  const handleDeleteShift = async (shiftRecord, e) => {
    e.stopPropagation();
    if (!window.confirm("Bạn có chắc muốn hủy ca trực này?")) return;

    try {
      let query = supabase.from('shifts').delete();

      if (shiftRecord.id) {
        query = query.eq('id', shiftRecord.id);
      } else if (shiftRecord.staff_id) {
        query = query
          .eq('shift_date', shiftRecord.shift_date)
          .eq('shift_type', shiftRecord.shift_type)
          .eq('staff_id', shiftRecord.staff_id);
      } else {
        // Nếu staff_id bị NULL, phải dùng .is() thay vì .eq()
        query = query
          .eq('shift_date', shiftRecord.shift_date)
          .eq('shift_type', shiftRecord.shift_type)
          .is('staff_id', null);
      }

      const { error } = await query;
      if (error) throw error;
      
      toast.success("Đã hủy ca trực!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi xóa ca: " + err.message);
    }
  };

  // 🟢 HÀM XÓA TẤT CẢ CA CỦA NHÂN VIÊN ĐÃ NGHỈ (Dọn rác hàng loạt)
  const handleCleanupInvalidShifts = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa TẤT CẢ các ca trực của nhân viên đã nghỉ trong tuần này?")) return;

    setLoading(true);
    try {
      const startDateStr = weekDays[0].dateStr;
      const endDateStr = weekDays[6].dateStr;
      const validStaffIds = employees.map(e => e.id);

      // Xóa các ca trực trong tuần không thuộc danh sách nhân viên Active
      let query = supabase.from('shifts').delete()
        .gte('shift_date', startDateStr)
        .lte('shift_date', endDateStr);

      if (validStaffIds.length > 0) {
        query = query.not('staff_id', 'in', `(${validStaffIds.join(',')})`);
      }
      
      const { error } = await query;
      if (error) throw error;

      toast.success("Đã dọn dẹp xong các ca trực lỗi!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi dọn dẹp: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStaffInfo = (staffId) => {
    const emp = employees.find(e => e.id === staffId);
    if (emp) return { name: emp.full_name, dept: emp.department, isFound: true };
    return { name: 'Nhân viên đã nghỉ', dept: 'Chưa cập nhật', isFound: false };
  };

  const getShiftsForCell = (dateStr, shiftId) => {
    return shiftsData.filter(s => 
      s.shift_date === dateStr && 
      s.shift_type === shiftId
    );
  };

  // Kiểm tra xem tuần này có ca trực nào bị lỗi không
  const hasInvalidShifts = useMemo(() => {
    return shiftsData.some(s => !employees.find(e => e.id === s.staff_id));
  }, [shiftsData, employees]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarIcon className="w-7 h-7 text-blue-600" /> Lịch Trực Nhân Sự
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Xếp ca làm việc và quản lý lịch trực cho nhân viên</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 🟢 NÚT DỌN RÁC: Chỉ hiện khi có ca trực lỗi */}
          {hasInvalidShifts && (
            <button 
              onClick={handleCleanupInvalidShifts}
              className="px-3 py-2 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-100 flex items-center gap-2 shadow-sm transition-colors animate-pulse"
              title="Xóa tất cả ca của nhân viên đã nghỉ"
            >
              <Trash2 className="w-4 h-4" /> Dọn ca lỗi
            </button>
          )}

          <button 
            onClick={() => navigate('/attendance')}
            className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors"
          >
            <UserCheck className="w-4 h-4 text-emerald-600" /> Xem Chấm công
          </button>
          <button 
            onClick={() => navigate('/staff')}
            className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors"
          >
            <Users className="w-4 h-4 text-blue-600" /> Hồ sơ Nhân sự
          </button>

          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg p-1 shadow-sm ml-0 xl:ml-4">
            <button onClick={() => changeWeek(-1)} className="p-1.5 hover:bg-slate-100 rounded transition-colors text-slate-600">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-4 font-bold text-slate-700 min-w-[120px] text-center">
              {weekDays[0].dateDisplay} - {weekDays[6].dateDisplay}
            </div>
            <button onClick={() => changeWeek(1)} className="p-1.5 hover:bg-slate-100 rounded transition-colors text-slate-600">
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
                  <tr key={shift.id} className="hover:bg-slate-50/50">
                    <td className={`px-4 py-4 border-r border-slate-200 align-top ${shift.bg}`}>
                      <div className={`font-bold flex items-center gap-2 ${shift.color}`}>
                        <ShiftIcon className="w-4 h-4" /> {shift.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{shift.time}</div>
                    </td>

                    {weekDays.map((day, dayIdx) => {
                      const assignedShifts = getShiftsForCell(day.dateStr, shift.id);
                      
                      return (
                        <td key={`td-${day.dateStr}-${shift.id}-${dayIdx}`} className="px-2 py-2 border-r border-slate-200 align-top h-32">
                          <div className="flex flex-col gap-2 h-full">
                            {assignedShifts.map((as, asIdx) => {
                              const staffInfo = getStaffInfo(as.staff_id);
                              const uniqueKey = as.id || `${as.shift_date}-${as.shift_type}-${as.staff_id}-${asIdx}`;
                              
                              return (
                                <div key={uniqueKey} className={`text-xs p-2 rounded-md border ${shift.border} ${shift.bg} flex justify-between items-start group`}>
                                  <div 
                                    className={`font-semibold truncate pr-1 cursor-help ${!staffInfo.isFound ? 'text-red-500 italic' : 'text-slate-700'}`}
                                    title={`Bộ phận: ${staffInfo.dept}`}
                                  >
                                    {staffInfo.name}
                                  </div>
                                  <button 
                                    onClick={(e) => handleDeleteShift(as, e)}
                                    className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Hủy ca trực"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}

                            <button 
                              onClick={() => handleAddShiftClick(day.dateStr, shift.id)}
                              className="flex-1 min-h-[40px] border-2 border-dashed border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-all"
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
              <button onClick={() => setIsModalOpen(false)} className="hover:text-red-400 transition-colors">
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
                    {SHIFTS.find(s => s.id === selectedShift)?.name}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Chọn nhân viên</label>
                <select 
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                  required
                >
                  <option value="">-- Chọn nhân viên --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name} - {emp.department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm">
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