import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom'; // 🟢 Import useNavigate
import { supabase } from '../lib/supabase';
import { Bell, AlertTriangle } from 'lucide-react';

export default function ExpiryAlertBell() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate(); // 🟢 Khởi tạo hàm chuyển trang

  // Lấy danh sách lô hàng sắp hết hạn
  const { data: alerts = [] } = useQuery({
    queryKey: ['expiry-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('view_expiry_alerts').select('*');
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 60000,
  });

  const handleItemClick = () => {
    setIsOpen(false); // Đóng popup
    navigate('/expiry'); // 🟢 Chuyển hướng sang trang Cảnh báo hết hạn
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        aria-label="Cảnh báo hạn dùng"
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 transition-colors focus:outline-none"
      >
        <Bell size={22} className="text-slate-600" />
        {alerts.length > 0 && (
          <span className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white border-2 border-white animate-pulse">
            {alerts.length}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border z-50 overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 text-white px-4 py-3 font-bold text-sm flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400"/> Cảnh báo hết hạn (7 ngày)
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              {alerts.length === 0 ? (
                <p className="text-center text-slate-500 text-sm py-4">Không có lô hàng nào sắp hết hạn.</p>
              ) : (
                alerts.map(a => (
                  <div 
                    key={a.id} 
                    onClick={handleItemClick} // 🟢 Gắn sự kiện click vào từng thông báo
                    className="bg-red-50 p-3 rounded-lg border border-red-100 text-sm hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <p className="font-bold text-slate-800">{a.name} <span className="text-slate-500 font-mono text-xs">({a.batch_code})</span></p>
                    <p className="text-slate-600 text-xs mt-1">Kho: {a.warehouse} - Tồn: {a.qty} {a.unit}</p>
                    <p className="text-red-600 font-bold mt-1">Chỉ còn {a.days_left} ngày!</p>
                  </div>
                ))
              )}
            </div>
            {alerts.length > 0 && (
              <div 
                onClick={handleItemClick}
                className="bg-slate-50 text-center py-2 text-xs font-bold text-blue-600 cursor-pointer hover:bg-slate-100 border-t"
              >
                Xem tất cả cảnh báo →
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}