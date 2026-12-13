// src/components/PeriodClosingPanel.tsx
import { useState } from 'react';
import { closePeriod } from '../services/documentLifecycle'; // 🛑 ĐÃ SỬA THÀNH ../
import { confirmAction } from './ui/ConfirmDialog';

interface Props {
  branchId: string;
  userId: string;
}

export default function PeriodClosingPanel({ branchId, userId }: Props) {
  const currentDate = new Date();
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [year, setYear] = useState(currentDate.getFullYear());
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleClose = async () => {
    if (!(await confirmAction(`Bạn có chắc chắn muốn KHÓA SỔ kỳ Tháng ${month}/${year}? Mọi thao tác ghi sổ trong kỳ này sẽ bị chặn.`))) return;
    
    setLoading(true); setMessage(null);
    try {
      await closePeriod({ branchId, year, month, userId });
      setMessage({ type: 'success', text: `Đã khóa sổ thành công kỳ Tháng ${month}/${year}!` });
    } catch (e) {
      setMessage({ type: 'error', text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-lg shadow border max-w-md space-y-4">
      <div>
        <h2 className="text-lg font-bold text-gray-800">Khóa Sổ Kỳ Kế Toán</h2>
        <p className="text-sm text-gray-500 mt-1">
          Sau khi khóa sổ, hệ thống sẽ chặn mọi hành động Ghi sổ (Post) hoặc Huỷ (Reverse) chứng từ trong tháng đó.
        </p>
      </div>
      
      <div className="flex gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1 text-gray-700">Tháng</label>
          <select aria-label="Tháng" value={month} onChange={(e) => setMonth(Number(e.target.value))} className="w-full border rounded p-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>Tháng {m}</option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium mb-1 text-gray-700">Năm</label>
          <input aria-label="Năm" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-full border rounded p-2" />
        </div>
      </div>

      {message && (
        <div className={`p-3 rounded text-sm font-medium ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <button onClick={handleClose} disabled={loading} className="max-md:min-h-11 w-full py-2 bg-gray-800 text-white rounded font-medium hover:bg-gray-900 disabled:opacity-50">
        {loading ? 'Đang xử lý...' : 'Khóa sổ kỳ này'}
      </button>
    </div>
  );
}