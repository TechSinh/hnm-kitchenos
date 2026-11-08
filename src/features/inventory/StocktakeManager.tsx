import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext'; // Lấy user_id
import { Save, AlertOctagon } from 'lucide-react';
import { errorMessage } from '../../utils/errorMessage';

export default function StocktakeManager() {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Giả sử bạn đã có state chứa ID của phiếu kiểm kê hiện tại
  const [currentStocktakeId] = useState<string | null>('uuid-cua-phieu-kiem-ke');

  const handleFinalizeStocktake = async () => {
    if (!currentStocktakeId || !user) return;
    
    const confirm = window.confirm(
      "Hệ thống sẽ tự động tạo Phiếu Điều Chỉnh Kho (Xuất/Nhập) dựa trên số liệu lệch. Bạn có chắc chắn chốt kiểm kê?"
    );
    
    if (!confirm) return;

    setIsSubmitting(true);
    
    try {
      // Gọi RPC xử lý Transaction
      const { error } = await supabase.rpc('fn_process_stocktake_adjustment', {
        p_stocktake_id: currentStocktakeId,
        p_user_id: user.id
      });

      if (error) throw error;

      toast.success('Chốt kiểm kê thành công! Đã tự động sinh phiếu điều chỉnh kho.');
      
      // Chuyển hướng hoặc load lại danh sách
      // navigate('/inventory/adjustments');

    } catch (error: unknown) {
      toast.error('Lỗi chốt kiểm kê: ' + errorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Kiểm Kê Kho</h1>
          <p className="text-sm text-slate-500">Nhập số liệu thực tế và chốt phiếu để tự động điều chỉnh</p>
        </div>
        
        <button
          onClick={handleFinalizeStocktake}
          disabled={isSubmitting}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
        >
          {isSubmitting ? 'Đang xử lý...' : <><Save size={18} /> Chốt Kiểm Kê & Điều Chỉnh</>}
        </button>
      </div>

      {/* Cảnh báo gian lận */}
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-lg mb-6 flex gap-3">
        <AlertOctagon className="shrink-0" />
        <p className="text-sm">
          <strong>Lưu ý:</strong> Mọi hành động chốt kiểm kê và điều chỉnh kho đều được ghi log (Audit Trail) kèm theo ID người thực hiện (<strong>{user?.email}</strong>). 
          Vui lòng kiểm tra kỹ số liệu trước khi chốt.
        </p>
      </div>

      {/* Bảng nhập liệu kiểm kê (Giả lập) */}
      <table className="w-full text-left border-collapse">
        {/* ... Code render danh sách sản phẩm, input actual_qty ... */}
      </table>
    </div>
  );
}