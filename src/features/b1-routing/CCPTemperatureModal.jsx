import React, { useState } from 'react';
import { Thermometer, X, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';

export default function QATemperatureModal({ onClose, onSuccess }) {
  const { user } = useAuth();
  
  const [logType, setLogType] = useState('KHO_DONG');
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const tempValue = Number(temperature);
      if (isNaN(tempValue)) {
        throw new Error('Vui lòng nhập nhiệt độ hợp lệ.');
      }

      // Xác định trạng thái PASS/FAIL dựa trên Sổ tay B.9.1
      let isPass = false;
      if (logType === 'KHO_DONG' && tempValue <= -18) isPass = true;
      if (logType === 'KHO_LANH' && tempValue >= 0 && tempValue <= 4) isPass = true;
      if (logType === 'LUU_MAU' && tempValue >= 2 && tempValue <= 8) isPass = true;
      if (logType === 'GIAO_NHAN' && tempValue >= 50) isPass = true;
      if (logType === 'KHO_KHO' && tempValue >= 18 && tempValue <= 28) isPass = true;
      if (logType === 'CHE_BIEN' && tempValue >= 75) isPass = true;

      const status = isPass ? 'PASS' : 'FAIL';

      const payload = {
        log_type: logType,
        temperature: tempValue,
        recorded_by: user?.user_metadata?.full_name || user?.email || 'admin',
        status: status,
        notes: notes
      };

      const { error } = await supabase
        .from('hnm_temperature_logs')
        .insert([payload]);

      if (error) throw error;

      toast.success('Đã lưu nhật ký nhiệt độ!');
      onSuccess();
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Có lỗi xảy ra khi ghi nhận nhiệt độ.');
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getThresholdText = () => {
    switch (logType) {
      case 'KHO_DONG': return 'Ngưỡng chuẩn: ≤ -18°C';
      case 'KHO_LANH': return 'Ngưỡng chuẩn: 0°C đến 4°C';
      case 'LUU_MAU': return 'Ngưỡng chuẩn: 2°C đến 8°C';
      case 'GIAO_NHAN': return 'Ngưỡng chuẩn: ≥ 50°C';
      case 'KHO_KHO': return 'Ngưỡng chuẩn: 18°C đến 28°C';
      case 'CHE_BIEN': return 'Ngưỡng chuẩn: ≥ 75°C';
      default: return '';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
        <div className="bg-slate-900 px-5 py-4 flex justify-between text-white">
          <h3 className="font-bold flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-blue-400" /> Ghi nhận Nhiệt độ
          </h3>
          <button onClick={onClose}><X className="w-5 h-5"/></button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Chọn Điểm kiểm soát <span className="text-rose-500">*</span></label>
            <select aria-label="Chọn Điểm kiểm soát" 
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              value={logType}
              onChange={(e) => setLogType(e.target.value)}
            >
              <option value="KHO_DONG">Tủ đông B1 (Trừ đông)</option>
              <option value="KHO_LANH">Tủ mát sơ chế (Thịt/Rau)</option>
              <option value="LUU_MAU">Tủ mát lưu mẫu thức ăn</option>
              <option value="GIAO_NHAN">Giao nhận suất ăn (Bàn giao)</option>
              <option value="CHE_BIEN">Nhiệt độ tâm nấu chín (Món ăn)</option>
              <option value="KHO_KHO">Khu vực bảo quản khô</option>
            </select>
          </div>

          <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm font-semibold mb-2 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {getThresholdText()}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Nhiệt độ thực tế (°C) <span className="text-rose-500">*</span></label>
            <input aria-label="Nhiệt độ thực tế (°C)" 
              type="number" 
              required
              step="0.1"
              placeholder="Nhập nhiệt độ..."
              className="w-full px-4 py-3 text-2xl font-black text-blue-600 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              value={temperature} onChange={e => setTemperature(e.target.value)} 
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Ghi chú (Nếu có)</label>
            <textarea aria-label="Ghi chú (Nếu có)" 
              className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Ghi chú thêm..."
              value={notes} onChange={e => setNotes(e.target.value)} 
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-100 border border-rose-400 text-rose-700 rounded-lg flex items-start gap-2 animate-pulse">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div className="text-sm font-bold">{errorMsg}</div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button 
              type="button" 
              onClick={onClose}
              className="max-md:min-h-11 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
            >
              Hủy
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="max-md:min-h-11 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 flex justify-center items-center gap-2 disabled:opacity-50"
            >
              <CheckCircle className="w-5 h-5"/> 
              {loading ? 'Đang lưu...' : 'Lưu Nhật ký'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}