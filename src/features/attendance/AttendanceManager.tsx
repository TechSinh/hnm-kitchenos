import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, LogIn, LogOut, CheckCircle2, UserCircle2, Sunrise, Utensils } from 'lucide-react';

export default function AttendanceManager() {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [shift, setShift] = useState('Sáng');
  const [todayLogs, setTodayLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Lấy ngày hôm nay theo định dạng YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    // 1. Lấy danh sách nhân viên
    const { data: userData } = await supabase.from('users').select('*').eq('status', 'ACTIVE');
    if (userData && userData.length > 0) {
      setUsers(userData);
      setSelectedUser(userData[0].user_id);
    }

    // 2. Lấy lịch sử chấm công hôm nay
    const { data: logData } = await supabase
      .from('attendance')
      .select('*, users(full_name, role_code)')
      .eq('work_date', today)
      .order('check_in_time', { ascending: false });
    
    if (logData) setTodayLogs(logData);
    setLoading(false);
  }

  // Hàm xử lý Check-in
  async function handleCheckIn() {
    if (!selectedUser) return;
    setMessage({ text: '', type: '' });

    try {
      const now = new Date();
      const { error } = await supabase.from('attendance').insert({
        user_id: selectedUser,
        work_date: today,
        shift: shift,
        check_in_time: now.toISOString(),
        status: 'PRESENT'
      });

      if (error) {
        if (error.code === '23505') throw new Error('Nhân viên này đã chấm công ca này hôm nay rồi!');
        throw error;
      }

      // Kiểm tra xem có được ăn sáng không (Trước 5h00 sáng theo giờ VN)
      const vnHour = (now.getUTCHours() + 7) % 24;
      const vnMinute = now.getUTCMinutes();
      const isEarly = vnHour < 5 || (vnHour === 5 && vnMinute === 0);

      setMessage({ 
        text: `Check-in thành công! ${isEarly ? '🌟 Được cộng 15.000đ tiền ăn sáng.' : ''}`, 
        type: 'success' 
      });
      fetchData();
    } catch (err: any) {
      setMessage({ text: err.message, type: 'error' });
    }
  }

  // Hàm xử lý Check-out (Cập nhật giờ ra)
  async function handleCheckOut(logId: string) {
    try {
      const { error } = await supabase
        .from('attendance')
        .update({ check_out_time: new Date().toISOString() })
        .eq('id', logId);

      if (error) throw error;
      fetchData();
    } catch (err: any) {
      alert("Lỗi check-out: " + err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Máy Chấm Công</h1>
          <p className="text-sm text-slate-500">Hôm nay: {new Date().toLocaleDateString('vi-VN')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: FORM CHECK-IN */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <UserCircle2 className="text-emerald-600" /> Chấm công vào ca
          </h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Chọn nhân viên</label>
              <select 
                value={selectedUser} 
                onChange={e => setSelectedUser(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                {users.map(u => (
                  <option key={u.user_id} value={u.user_id}>{u.full_name} ({u.role_code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Ca làm việc</label>
              <div className="grid grid-cols-2 gap-2">
                {['Sáng', 'Trưa', 'Chiều', 'Đêm'].map(s => (
                  <button
                    key={s}
                    onClick={() => setShift(s)}
                    className={`py-2 rounded-lg text-sm font-semibold border transition ${
                      shift === s ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Ca {s}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={handleCheckIn}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md transition active:scale-95 flex items-center justify-center gap-2 mt-4"
            >
              <LogIn size={20} /> XÁC NHẬN VÀO CA
            </button>

            {message.text && (
              <div className={`p-3 rounded-lg text-sm font-medium text-center ${message.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
                {message.text}
              </div>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: LỊCH SỬ CHẤM CÔNG HÔM NAY */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock className="text-blue-500" /> Lịch sử vào ca hôm nay
            </h2>
            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">
              {todayLogs.length} lượt
            </span>
          </div>
          
          {loading ? (
            <div className="p-10 text-center">Đang tải...</div>
          ) : todayLogs.length === 0 ? (
            <div className="p-10 text-center text-slate-400">Chưa có ai chấm công hôm nay</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white text-slate-500 border-b">
                  <tr>
                    <th className="p-4">Nhân viên</th>
                    <th className="p-4">Ca</th>
                    <th className="p-4">Giờ vào</th>
                    <th className="p-4 text-center">Phúc lợi</th>
                    <th className="p-4 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {todayLogs.map((log) => {
                    const checkInTime = new Date(log.check_in_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    const isEarly = (new Date(log.check_in_time).getUTCHours() + 7) % 24 <= 5;
                    
                    return (
                      <tr key={log.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-800">{log.users?.full_name}</td>
                        <td className="p-4 font-medium">Ca {log.shift}</td>
                        <td className="p-4 text-emerald-600 font-bold">{checkInTime}</td>
                        <td className="p-4">
                          <div className="flex gap-2 justify-center">
                             <span title="1 suất cơm miễn phí (30k)" className="bg-emerald-100 text-emerald-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                               <Utensils size={14} /> Cơm
                             </span>
                             {isEarly && (
                               <span title="Ăn sáng (15k) do đi làm trước 5h" className="bg-amber-100 text-amber-700 p-1.5 rounded-md flex items-center gap-1 text-xs font-bold">
                                 <Sunrise size={14} /> Sáng
                               </span>
                             )}
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          {log.check_out_time ? (
                            <span className="text-slate-400 font-medium flex items-center justify-center gap-1 text-xs">
                              <CheckCircle2 size={14}/> Đã về ({new Date(log.check_out_time).toLocaleTimeString('vi-VN', {hour:'2-digit', minute:'2-digit'})})
                            </span>
                          ) : (
                            <button 
                              onClick={() => handleCheckOut(log.id)}
                              className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 mx-auto"
                            >
                              <LogOut size={14}/> Check-out
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}