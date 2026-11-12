import React, { useState } from 'react';
import { Thermometer, X, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function CCPTemperatureModal({ group, onClose, onSuccess }) {
  const [temp, setTemp] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      // 🟢 Lấy ID mẻ nấu (bỏ tiền tố GENERAL__) và Tên món từ group
      const batchKey = group.key.replace('GENERAL__', '');
      const dishName = group.diet || 'Món ăn';

      // 🟢 Gọi RPC với đúng tham số mới
      const { data, error } = await supabase.rpc('record_ccp_and_complete_dish', {
        p_batch_key: batchKey,
        p_dish_name: dishName,
        p_core_temp: Number(temp),
        p_notes: notes
      });

      if (error) throw error;

      toast.success("Đã ghi nhận nhiệt độ và hoàn thành món!");
      onSuccess(); // Load lại danh sách
      onClose();
    } catch (err) {
      // Bắt lỗi từ trigger (Nếu < 70 độ)
      setErrorMsg(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-slate-900 px-5 py-4 flex justify-between text-white">
          <h3 className="font-bold flex items-center gap-2">
            <Thermometer className="w-5 h-5 text-rose-400" /> Kiểm soát Nhiệt độ (CCP)
          </h3>
          <button onClick={onClose}><X className="w-5 h-5"/></button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm font-semibold mb-2">
            Món: {group?.diet || 'Chưa xác định'}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Nhiệt độ lõi đo được (°C)</label>
            <input 
              type="number" 
              required
              step="0.1"
              placeholder="VD: 75.5"
              className="w-full px-4 py-3 text-2xl font-black text-rose-600 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              value={temp} onChange={e => setTemp(e.target.value)} 
            />
            <p className="text-xs text-slate-500 mt-1">* Tiêu chuẩn an toàn thực phẩm: Nhiệt độ lõi ≥ 70°C</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Ghi chú (Nếu có)</label>
            <textarea 
              className="w-full px-3 py-2 border rounded-lg text-sm" 
              placeholder="VD: Thịt đã chín mềm, màu hồng đều..."
              value={notes} onChange={e => setNotes(e.target.value)} 
            />
          </div>

          {/* CẢNH BÁO ĐỎ NẾU NHIỆT ĐỘ THẤP */}
          {errorMsg && (
            <div className="p-3 bg-rose-100 border border-rose-400 text-rose-700 rounded-lg flex items-start gap-2 animate-pulse">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div className="text-sm font-bold">{errorMsg}</div>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 flex justify-center items-center gap-2 text-lg"
          >
            <CheckCircle className="w-5 h-5"/> 
            {loading ? 'Đang ghi nhận...' : 'Xác nhận & Hoàn thành món'}
          </button>
        </form>
      </div>
    </div>
  );
}