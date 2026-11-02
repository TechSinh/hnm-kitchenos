import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, X, Users,
  Sun, Sunset, Moon, Save, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner'; // Đã thêm thư viện Toast

const getMonday = (d) => {
  d = new Date(d);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};
const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
const formatDateStr = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
};
const formatDateDisplay = (date) => {
  const d = new Date(date);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
};

const SHIFT_TYPES = {
  MORNING: { label: 'Ca Sáng', icon: Sun, color: 'bg-amber-100 text-amber-700', time: '06:00 - 14:00' },
  AFTERNOON: { label: 'Ca Chiều', icon: Sunset, color: 'bg-blue-100 text-blue-700', time: '14:00 - 22:00' },
  EVENING: { label: 'Ca Tối', icon: Moon, color: 'bg-indigo-100 text-indigo-700', time: '22:00 - 06:00' },
};

export default function ScheduleManager() {
  const [currentMonday, setCurrentMonday] = useState(getMonday(new Date()));
  const [shifts, setShifts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');

  const weekDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) days.push(addDays(currentMonday, i));
    return days;
  }, [currentMonday]);

  const weekDatesStr = useMemo(() => weekDays.map(formatDateStr), [weekDays]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách nhân viên đang hoạt động
      const { data: uData, error: uError } = await supabase.from('users').select('*').eq('status', 'ACTIVE');
      if (uError) throw uError;
      setUsers(uData || []);

      // 2. Lấy lịch trực trong tuần
      const start = weekDatesStr[0];
      const end = weekDatesStr[6];
      const { data: sData, error: sError } = await supabase
        .from('shifts')
        .select('*')
        .gte('shift_date', start)
        .lte('shift_date', end);
      if (sError) throw sError;
      setShifts(sData || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [currentMonday]);

  const handleAssign = async () => {
    if (!selectedUserId) return toast.warning('Vui lòng chọn nhân viên!');
    try {
      const { error } = await supabase.from('shifts').insert([{
        user_id: selectedUserId,
        shift_date: showModal.date,
        shift_type: showModal.type
      }]);
      
      if (error) {
        if (error.code === '23505') toast.error('Nhân viên này đã được xếp vào ca này rồi!');
        else throw error;
        return;
      }
      toast.success('Xếp lịch thành công!');
      setShowModal(null);
      setSelectedUserId('');
      fetchData();
    } catch (err) { toast.error("Lỗi: " + err.message); }
  };

  const handleRemove = async (shiftId) => {
    if (!window.confirm('Hủy ca trực này của nhân viên?')) return;
    try {
      await supabase.from('shifts').delete().eq('shift_id', shiftId);
      toast.success('Đã hủy ca trực');
      fetchData();
    } catch (err) { toast.error("Lỗi: " + err.message); }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><CalendarDays className="w-7 h-7 text-blue-600" /> Lịch Trực Nhân Sự</h1>
          <p className="text-slate-500 mt-1 text-sm">Xếp ca làm việc và quản lý lịch trực của nhân viên</p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg shadow-sm p-1">
          <button onClick={() => setCurrentMonday(addDays(currentMonday, -7))} className="p-2 hover:bg-slate-100 rounded-md transition"><ChevronLeft className="w-5 h-5 text-slate-600"/></button>
          <button onClick={() => setCurrentMonday(getMonday(new Date()))} className="px-4 py-1.5 text-sm font-bold text-blue-600 hover:bg-blue-50 rounded-md transition">Tuần này</button>
          <button onClick={() => setCurrentMonday(addDays(currentMonday, 7))} className="p-2 hover:bg-slate-100 rounded-md transition"><ChevronRight className="w-5 h-5 text-slate-600"/></button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="p-3 border border-slate-700 w-32 text-left">Ca trực</th>
                {weekDays.map((day, idx) => {
                  const isToday = formatDateStr(day) === formatDateStr(new Date());
                  return (
                    <th key={idx} className={`p-3 border border-slate-700 text-center min-w-[140px] ${isToday ? 'bg-blue-600' : ''}`}>
                      <div className="text-xs text-slate-300 uppercase">{['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][idx]}</div>
                      <div className="text-lg font-black">{formatDateDisplay(day)}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {Object.entries(SHIFT_TYPES).map(([typeKey, typeInfo]) => {
                const TypeIcon = typeInfo.icon;
                return (
                  <tr key={typeKey} className="border-b border-slate-200">
                    <td className={`p-3 border-r border-slate-200 align-top ${typeInfo.color.split(' ')[0]}`}>
                      <div className={`font-bold flex items-center gap-2 ${typeInfo.color.split(' ')[1]}`}><TypeIcon className="w-4 h-4" /> {typeInfo.label}</div>
                      <div className="text-[10px] text-slate-500 font-medium mt-1">{typeInfo.time}</div>
                    </td>
                    {weekDatesStr.map(dateStr => {
                      const cellShifts = shifts.filter(s => s.shift_date === dateStr && s.shift_type === typeKey);
                      return (
                        <td key={dateStr} className="p-2 border-r border-slate-200 align-top bg-slate-50/50 hover:bg-slate-50 transition">
                          <div className="space-y-1.5 min-h-[60px]">
                            {cellShifts.map(shift => {
                              const user = users.find(u => u.user_id === shift.user_id);
                              if (!user) return null;
                              return (
                                <div key={shift.shift_id} className="group flex items-center justify-between bg-white px-2 py-1.5 rounded shadow-sm border border-slate-200 text-xs">
                                  <span className="font-semibold text-slate-700 truncate">{user.full_name}</span>
                                  <button onClick={() => handleRemove(shift.shift_id)} className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><X className="w-3.5 h-3.5" /></button>
                                </div>
                              );
                            })}
                            <button onClick={() => setShowModal({ date: dateStr, type: typeKey })} className="w-full py-1.5 border border-dashed border-slate-300 rounded text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition flex items-center justify-center gap-1 text-xs font-semibold"><Plus className="w-3.5 h-3.5" /> Thêm</button>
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

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2"><Users className="w-5 h-5 text-blue-400"/> Xếp Ca</h3>
                <p className="text-xs text-slate-400 mt-0.5">{SHIFT_TYPES[showModal.type].label} • {formatDateDisplay(showModal.date)}</p>
              </div>
              <button onClick={() => setShowModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <label className="block text-xs font-bold text-slate-600 mb-2 uppercase">Chọn nhân viên</label>
              <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                <option value="">-- Chọn nhân viên --</option>
                {users.map(u => (<option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>))}
              </select>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleAssign} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Xếp lịch</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}