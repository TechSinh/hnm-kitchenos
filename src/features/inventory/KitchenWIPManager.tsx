import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { 
  PackageOpen, ArrowRightLeft, CheckCircle2, 
  Loader2, AlertTriangle
} from 'lucide-react';

type Product = {
  product_id: string;
  product_name: string;
  unit: string;
};
const WIP_TRANSFER_AVAILABLE = false;

export default function KitchenWIPManager() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  
  const [isTransferring, setIsTransferring] = useState(false);

  // Lấy danh sách nguyên liệu/món ăn để chuyển kho
  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('product_id, product_name, unit')
        .order('product_name');
      
      if (error) {
        toast.error('Lỗi tải danh mục sản phẩm: ' + error.message);
      } else if (data) {
        setProducts(data);
      }
    };
    fetchProducts();
  }, []);

  // 🟢 HÀM 1: CHUYỂN KHO TỔNG -> KHO BẾP
  const handleTransferToWIP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!WIP_TRANSFER_AVAILABLE) {
      toast.error('Chuyển WIP cũ bị khóa: chưa có giao dịch theo ca và lô an toàn.');
      return;
    }
    const parsedQuantity = Number(quantity);
    if (!user || !selectedProduct || !quantity || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      toast.error('Vui lòng đăng nhập, chọn nguyên liệu và nhập số lượng lớn hơn 0!');
      return;
    }

    setIsTransferring(true);
    try {
      const { data, error } = await supabase.rpc('fn_transfer_to_wip', {
        p_product_id: selectedProduct,
        p_quantity: parsedQuantity,
        p_user_id: user.id
      });

      if (error) throw error;
      
      const result = data as { success: boolean; message: string };
      if (result.success) {
        toast.success(result.message);
        setQuantity(''); // Reset form
      } else {
        toast.error(result.message);
      }
    } catch (err: unknown) {
      toast.error('Lỗi chuyển kho: ' + errorMessage(err));
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <PackageOpen className="text-orange-500" /> Quản lý Kho Bếp (WIP)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Chuyển và quyết toán WIP đang khóa đến khi có dữ liệu ca, lô và BOM đáng tin cậy.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CỘT TRÁI: CHUYỂN KHO */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2 text-blue-600">
            <ArrowRightLeft /> Cấp phát nguyên liệu đầu ca
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Xuất nguyên liệu từ Kho Tổng sang Kho Bếp để chuẩn bị nấu ăn.
          </p>

          <form onSubmit={handleTransferToWIP} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Chọn nguyên liệu</label>
              <select aria-label="Chọn nguyên liệu" 
                value={selectedProduct} 
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                <option value="">-- Chọn nguyên liệu --</option>
                {products.map(p => (
                  <option key={p.product_id} value={p.product_id}>{p.product_name} ({p.unit})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Số lượng xuất</label>
              <div className="flex gap-2">
                <input aria-label="Số lượng xuất" 
                  type="number" 
                  step="0.1" 
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="VD: 50"
                  required
                />
                <button 
                  type="submit" 
                  disabled={!WIP_TRANSFER_AVAILABLE || isTransferring}
                  className="max-md:min-h-11 bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition flex items-center gap-2 whitespace-nowrap"
                >
                  {isTransferring ? <Loader2 className="animate-spin" size={18} /> : 'Xuất Kho (chưa khả dụng)'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* CỘT PHẢI: CHỐT CA */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-200 bg-orange-50/30">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2 text-orange-600">
            <CheckCircle2 /> Quyết toán cuối ca (Backflushing)
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Chức năng quyết toán theo số suất bán và định mức BOM chưa được kết nối với ca thực tế.
          </p>

          <div className="bg-white p-4 rounded-xl border border-orange-100 mb-6">
            <div className="flex items-start gap-2 text-sm text-orange-700">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <p>Chưa thể chốt ca: cần kết nối ca đang mở, dữ liệu POS và BOM. Không sử dụng mã ca giả để ghi kho.</p>
            </div>
          </div>

          <button 
            disabled
            className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold hover:bg-orange-700 transition flex justify-center items-center gap-2 shadow-lg shadow-orange-200"
          >
            Chốt ca & Quyết toán kho Bếp (chưa khả dụng)
          </button>
        </div>

      </div>
    </div>
  );
}