import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function PosTerminal() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCheckout = async () => {
    setLoading(true);
    setErrorMsg('');

    try {
      // Chỉ gửi các trường cơ bản chuẩn xác có trong bảng sales_transactions
      const payload = {
        item_name: 'Cơm Bữa Chính',
        quantity: 1,
        unit_price: 40000,
        total_price: 40000,
        payment_method: 'CASH'
      };

      const { data, error } = await supabase
        .from('sales_transactions')
        .insert([payload])
        .select();

      if (error) throw error;

      toast.success('Phát suất ăn thành công!');
      console.log('Giao dịch thành công:', data);
    } catch (err) {
      console.error('Lỗi chi tiết:', err);
      setErrorMsg(err.message || 'Lỗi cơ sở dữ liệu khi ghi nhận giao dịch.');
      toast.error('Lỗi: ' + (err.message || 'Không xác định'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-900 min-h-screen text-white">
      <div className="max-w-4xl mx-auto bg-slate-800 rounded-xl p-6 shadow-xl border border-slate-700">
        <h1 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <span>🍽️</span> QUẦY PHÁT CƠM (POS SIÊU THỊ)
        </h1>
        
        {errorMsg && (
          <div className="bg-red-950/80 border border-red-500 text-red-200 p-3 rounded-lg mb-4 text-sm flex items-center justify-between">
            <span>⚠️ <strong>Lỗi hệ thống:</strong> {errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-xs underline hover:text-white">Đóng</button>
          </div>
        )}

        <div className="bg-slate-700/50 p-4 rounded-lg mb-6 border border-slate-600">
          <p className="text-sm text-slate-300">Suất ăn tiêu chuẩn:</p>
          <p className="text-xl font-bold text-green-400 mt-1">Cơm Bữa Chính - 40.000 đ</p>
        </div>

        <button
          onClick={handleCheckout}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
        >
          {loading ? 'Đang xử lý giao dịch...' : 'PHÁT 1 SUẤT'}
        </button>
      </div>
    </div>
  );
}