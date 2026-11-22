import React, { useState, useEffect, useMemo } from 'react';
import {
  ChefHat, RefreshCw, Search, Calendar, FileSpreadsheet, Printer, Trash2, Edit3, CheckCircle, Filter
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function ClinicalOrdersTable() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSession, setSelectedSession] = useState('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');

  const fetchClinicalOrders = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_therapeutic_orders')
        .select('*')
        .eq('order_date', selectedDate)
        .order('meal_session', { ascending: true });
      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách y lệnh: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinicalOrders();
  }, [selectedDate]);

  // Lọc danh sách y lệnh theo từ khóa, khung giờ và khoa
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (selectedSession !== 'ALL' && order.meal_session !== selectedSession) return false;
      if (selectedDepartment !== 'ALL' && order.department_name !== selectedDepartment) return false;
      
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      const patientName = (order.patient_name || '').toLowerCase();
      const treatCode = (order.treatment_code || order.code || '').toLowerCase();
      const roomBed = (order.room_bed || '').toLowerCase();
      const dietCode = (order.diet_code || order.hospital_diet_code || '').toLowerCase();
      
      return patientName.includes(term) || treatCode.includes(term) || roomBed.includes(term) || dietCode.includes(term);
    });
  }, [orders, searchTerm, selectedSession, selectedDepartment]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800">
            <ChefHat className="h-8 w-8 text-sky-600" /> Quản lý Suất ăn Bệnh lý (Bạch Mai CS2)
          </h1>
          <p className="mt-1 text-sm text-slate-500 font-medium">
            Tiếp nhận mã trận Excel HIS, gói PDF/ZIP 6 khung giờ & xử lý biến động Zalo
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchClinicalOrders}
            className="flex items-center gap-2 rounded-xl bg-white border px-4 py-2 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới
          </button>
        </div>
      </div>

      {/* THANH LỌC VÀ TÌM KIẾM */}
      <div className="bg-white rounded-2xl border p-4 shadow-sm mb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Ngày y lệnh:</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
              <Calendar size={16} className="text-slate-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-bold text-slate-700 text-sm outline-none bg-transparent"
              />
            </div>
          </div>

          <div className="flex-1 max-w-md relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên NB, mã PID, giường, mã chế độ ăn (BT01, DD06)..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500 font-medium"
            />
          </div>
        </div>
      </div>

      {/* BẢNG HIỂN THỊ Y LỆNH (ĐÃ SỬA LỖI MAP TÊN BỆNH NHÂN) */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs text-slate-500 uppercase border-b">
              <tr>
                <th className="p-3.5 w-12 text-center">
                  <input type="checkbox" className="rounded" />
                </th>
                <th className="p-3.5 w-16">STT</th>
                <th className="p-3.5">Mã điều trị / PID</th>
                <th className="p-3.5">Họ tên bệnh nhân</th>
                <th className="p-3.5 text-center w-20">SL</th>
                <th className="p-3.5">Khung giờ</th>
                <th className="p-3.5">Buồng / Giường & Khoa</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order, index) => (
                <tr key={order.id || index} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 text-center">
                    <input type="checkbox" className="rounded" />
                  </td>
                  <td className="p-3.5 font-bold text-slate-600">{index + 1}</td>
                  <td className="p-3.5 font-mono font-bold text-sky-700">
                    {order.treatment_code || order.code || `TH-${order.id?.slice(0, 6)}`}
                  </td>
                  
                  {/* SỬA LỖI CHÍNH: LẤY ĐÚNG TÊN BỆNH NHÂN THAY VÌ HIỂN THỊ TÊN KHOA */}
                  <td className="p-3.5">
                    <div className="font-bold text-slate-800">
                      {order.patient_name || order.name || 'Bệnh nhân chưa cập nhật tên'}
                    </div>
                    <div className="text-[11px] font-semibold text-sky-700 mt-0.5">
                      Mã chế độ: <span className="font-mono">{order.hospital_diet_code || order.diet_code || 'BT01'}</span>
                    </div>
                  </td>

                  <td className="p-3.5 text-center">
                    <span className="inline-block rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-0.5 font-black text-sky-700">
                      {order.quantity || 1}
                    </span>
                  </td>

                  <td className="p-3.5">
                    <span className="font-semibold text-slate-700">
                      {order.meal_session_label || order.meal_session || 'Bữa chính'}
                    </span>
                  </td>

                  <td className="p-3.5">
                    <div className="font-semibold text-slate-800 text-xs">
                      {order.room_bed || order.room || 'Phòng khám/Buồng bệnh chung'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                      {order.department_name || order.department || 'Khoa lâm sàng'}
                    </div>
                  </td>

                  <td className="p-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                        title="Chỉnh sửa y lệnh"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition"
                        title="Xóa y lệnh"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredOrders.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400 text-sm font-medium">
                    Không tìm thấy y lệnh suất ăn nào phù hợp với điều kiện lọc trong ngày {selectedDate}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}