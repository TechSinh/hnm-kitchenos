import React, { useState, useEffect } from 'react';
import { Calendar, User, AlertTriangle, Loader2, Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

const SHIFT_TYPES = [
  { code: 'CA_SANG', label: 'Ca Sáng (05h30 - 14h00)' },
  { code: 'CA_CHIEU', label: 'Ca Chiều (11h30 - 20h00)' },
  { code: 'CA_HC', label: 'Hành chính (08h00 - 17h00)' },
];

export default function ShiftPlanner() {
  const [employees, setEmployees] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(vietnamDate());
  const [selectedShift, setSelectedShift] = useState('CA_SANG');

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [resEmp, resShift] = await Promise.all([
        supabase.from('hnm_employees').select('*').eq('status', 'ACTIVE').order('full_name'),
        supabase.from('hnm_shift_schedules').select('*').eq('work_date', selectedDate)
      ]);
      
      if (resEmp.error) throw resEmp.error;
      if (resShift.error) throw resShift.error;

      setEmployees(resEmp.data || []);
      setSchedules(resShift.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [selectedDate]);

  // Lấy lịch của ca đang chọn
  const currentShiftSchedules = schedules.filter(s => s.shift_type === selectedShift);

  // Hàm thêm nhân sự vào ca (Có gọi Hard Lock)
  const handleAssignShift = async (employeeId) => {
    try {
      // 1. Kiểm tra Hard Lock
      const { error: validateError } = await supabase.rpc('fn_validate_standalone_shift', {
        p_employee_id: employeeId,
        p_work_date: selectedDate
      });

      if (validateError) throw validateError;

      // 2. Nếu ok, insert vào lịch
      const { error: insertError } = await supabase.from('hnm_shift_schedules').insert({
        employee_id: employeeId,
        work_date: selectedDate,
        shift_type: selectedShift
      });

      if (insertError) throw insertError;
      
      toast.success('Đã phân ca thành công!');
      fetchData(); // Load lại
    } catch (err) {
      // Hiển thị lỗi Hard Lock thân thiện
      toast.error(err.message, { duration: 5000 });
    }
  };

  // Hàm xóa nhân sự khỏi ca
  const handleRemoveShift = async (scheduleId) => {
    if (!window.confirm('Bạn có chắc muốn hủy phân ca này?')) return;
    try {
      const { error } = await supabase.from('hnm_shift_schedules').delete().eq('schedule_id', scheduleId);
      if (error) throw error;
      toast.success('Đã hủy phân ca.');
      fetchData();
    } catch (err) {
      toast.error('Lỗi xóa: ' + err.message);
    }
  };

  if (loading) return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" /></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Calendar className="text-blue-600 w-7 h-7" /> Lập Lịch Phân Ca (TL.01)
        </h1>
        <p className="text-sm text-slate-500 mt-1">Chốt lịch trước ngày 25 hàng tháng. Hệ thống tự động chặn nhân sự chưa đủ điều kiện.</p>
      </div>

      {/* Bộ lọc ngày & ca */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 flex flex-wrap gap-4 items-center">
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase mr-2">Ngày làm việc:</label>
          <input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)} 
            className="px-3 py-2 border rounded-lg font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500" 
          />
        </div>
        <div className="h-8 w-px bg-slate-300 mx-2"></div>
        <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
          {SHIFT_TYPES.map(shift => (
            <button 
              key={shift.code}
              onClick={() => setSelectedShift(shift.code)}
              className={`px-4 py-1.5 text-sm font-bold rounded-md transition-all ${selectedShift === shift.code ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:bg-white/50'}`}
            >
              {shift.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: LỊCH CỦA CA ĐANG CHỌN */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-800 p-4 text-white font-bold flex justify-between items-center">
            <span>Danh sách nhân sự: {SHIFT_TYPES.find(s => s.code === selectedShift)?.label}</span>
            <span className="bg-blue-500 text-xs px-2 py-1 rounded">{currentShiftSchedules.length} người</span>
          </div>
          
          {currentShiftSchedules.length === 0 ? (
            <div className="p-10 text-center text-slate-500 italic">Chưa có ai được phân vào ca này.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 border-b">
                <tr>
                  <th className="p-3">Nhân viên</th>
                  <th className="p-3">Vị trí</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {currentShiftSchedules.map(schedule => {
                  const emp = employees.find(e => e.employee_id === schedule.employee_id);
                  if (!emp) return null;
                  return (
                    <tr key={schedule.schedule_id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-800">
                        {emp.full_name} <br/><span className="text-xs text-slate-500 font-normal">{emp.employee_id}</span>
                      </td>
                      <td className="p-3 text-slate-600">{emp.position_title}</td>
                      <td className="p-3 text-center">
                        <span className="text-emerald-600 text-xs font-bold flex items-center justify-center gap-1">
                          <CheckCircle2 size={14}/> Đã phân ca
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button onClick={() => handleRemoveShift(schedule.schedule_id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* CỘT PHẢI: DANH SÁCH NHÂN SỰ CÓ THỂ THÊM */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-100 p-4 font-bold text-slate-800 border-b flex items-center gap-2">
            <User size={18}/> Thêm nhân sự vào ca
          </div>
          <div className="max-h-[600px] overflow-y-auto p-2">
            {employees.filter(emp => !currentShiftSchedules.some(s => s.employee_id === emp.employee_id)).map(emp => {
              const isCertExpired = new Date(emp.food_safety_cert_expiry_date) < new Date(selectedDate);
              const isHealthExpired = new Date(emp.health_cert_expiry_date) < new Date(selectedDate);
              const isNotApproved = !emp.is_standalone_approved;
              const hasWarning = isCertExpired || isHealthExpired || isNotApproved;

              return (
                <div key={emp.employee_id} className="flex justify-between items-center p-3 border-b last:border-0 hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-sm text-slate-800">{emp.full_name}</div>
                    <div className="text-xs text-slate-500">{emp.position_title}</div>
                    {/* Hiển thị lý do cảnh báo */}
                    {hasWarning && (
                      <div className="mt-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded flex items-center gap-1 w-max">
                        <AlertTriangle size={10}/> 
                        {isCertExpired && 'Hết hạn ATTP'}
                        {isHealthExpired && 'Hết hạn Sức khỏe'}
                        {isNotApproved && 'Chưa duyệt ĐT.01'}
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => handleAssignShift(emp.employee_id)}
                    className={`p-2 rounded-lg transition-colors ${hasWarning ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                    title="Thêm vào ca"
                  >
                    <Plus size={18}/>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  );
}