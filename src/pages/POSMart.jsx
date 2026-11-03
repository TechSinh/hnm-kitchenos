import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

export default function POSMart() {
  const [loading, setLoading] = useState(false);

  const handleTestCheckout = async () => {
    setLoading(true);
    try {
      // Test insert bảng sales_transactions với các trường cơ bản nhất
      const { data, error } = await supabase
        .from('sales_transactions')
        .insert([
          {
            item_name: 'Test Com',
            quantity: 1,
            unit_price: 40000,
            total_price: 40000,
            payment_method: 'CASH'
          }
        ])
        .select();

      if (error) throw error;
      
      console.log('Test thành công:', data);
      toast.success('Test phát suất ăn thành công!');
    } catch (err) {
      console.error('Lỗi test:', err);
      toast.error('Lỗi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 bg-slate-900 min-h-screen text-white flex flex-col items-center justify-center">
      <div className="bg-slate-800 p-6 rounded-xl shadow-xl text-center max-w-md w-full">
        <h1 className="text-xl font-bold mb-4">TEST NHANH POS MART</h1>
        <button
          onClick={handleTestCheckout}
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-lg transition-all"
        >
          {loading ? 'Đang test...' : 'CHẠY TEST INSERT NGAY'}
        </button>
      </div>
    </div>
  );
}