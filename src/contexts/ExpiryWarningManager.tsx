import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { AlertTriangle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';

type BatchWarning = {
  batch_id: string;
  product_code: string;
  product_name: string;
  batch_number: string;
  quantity: number;
  expiry_date: string;
  days_left: number;
  warning_level: 'CRITICAL' | 'RED' | 'YELLOW' | 'GREEN';
};

export default function ExpiryWarningManager() {
  const [data, setData] = useState<BatchWarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchWarnings = async () => {
      const { data: result, error } = await supabase.rpc('fn_get_expiry_warnings');
      if (!active) return;
      if (error) {
        setLoadError(error.message);
        toast.error('Lỗi tải dữ liệu hạn dùng: ' + error.message);
      } else {
        setData(result || []);
      }
      setLoading(false);
    };
    void fetchWarnings();
    return () => { active = false; };
  }, []);

  const getLevelBadge = (level: string, daysLeft: number) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="flex items-center gap-1 text-red-700 bg-red-100 px-2 py-1 rounded text-xs font-bold"><XCircle size={14}/> Đã hết hạn ({Math.abs(daysLeft)} ngày)</span>;
      case 'RED':
        return <span className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded text-xs font-bold"><AlertTriangle size={14}/> Cận hạn ({daysLeft} ngày)</span>;
      case 'YELLOW':
        return <span className="flex items-center gap-1 text-yellow-600 bg-yellow-50 px-2 py-1 rounded text-xs font-bold"><Clock size={14}/> Cảnh báo ({daysLeft} ngày)</span>;
      default:
        return <span className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded text-xs font-bold"><CheckCircle size={14}/> An toàn ({daysLeft} ngày)</span>;
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Cảnh báo Hạn dùng (FIFO)</h1>
          <p className="text-sm text-slate-500">Danh sách lô hàng ưu tiên xử lý (Hết hạn trước - Xuất trước)</p>
        </div>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b text-sm text-slate-600">
              <th className="p-3 font-semibold">Mã SP</th>
              <th className="p-3 font-semibold">Tên Nguyên Liệu</th>
              <th className="p-3 font-semibold">Số Lô</th>
              <th className="p-3 font-semibold text-right">Tồn Kho</th>
              <th className="p-3 font-semibold">Hạn Sử Dụng</th>
              <th className="p-3 font-semibold">Trạng Thái</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? (
              <tr><td colSpan={6} className="p-4 text-center">Đang quét dữ liệu...</td></tr>
            ) : loadError ? (
              <tr><td colSpan={6} role="alert" className="p-4 text-center text-red-700">Không tải được dữ liệu hạn dùng: {loadError}</td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={6} className="p-4 text-center text-green-600">Tuyệt vời! Không có lô hàng nào sắp hết hạn.</td></tr>
            ) : (
              data.map((item) => (
                <tr key={item.batch_id} className="hover:bg-slate-50">
                  <td className="p-3 font-medium text-slate-700">{item.product_code}</td>
                  <td className="p-3 font-semibold text-slate-800">{item.product_name}</td>
                  <td className="p-3 text-slate-600">{item.batch_number}</td>
                  <td className="p-3 text-right font-bold text-blue-600">{item.quantity}</td>
                  <td className="p-3">{new Date(item.expiry_date).toLocaleDateString('vi-VN')}</td>
                  <td className="p-3">{getLevelBadge(item.warning_level, item.days_left)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}