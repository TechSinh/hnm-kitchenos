import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Plus, ChefHat, X, Save, Loader2 } from 'lucide-react';
import DishBomManager from './DishBomManager';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/errorMessage';

type Dish = {
  id: string;
  name: string;
  category: string | null;
  selling_price: number;
};

export default function DishBOManager() {
  const { role } = useAuth();
  const isAdmin = ['ADMIN', 'QUẢN TRỊ VIÊN'].includes(role.toUpperCase());
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Cơm',
    selling_price: ''
  });

  // 🟢 GỌI RPC ĐỂ LẤY DANH SÁCH (Tránh lỗi cache 400)
  const fetchDishes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_all_dishes');
      
      if (error) throw error;
      setDishes(data || []);
    } catch (err: unknown) {
      console.error("Lỗi tải danh sách:", err);
      toast.error('Không thể tải danh sách món: ' + errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDishes();
  }, []);

  // 🟢 GỌI RPC ĐỂ THÊM MÓN MỚI (Tránh lỗi cache 400)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.selling_price) {
      toast.error('Vui lòng nhập đủ Tên món và Giá bán!');
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase.rpc('fn_create_dish', {
        p_name: formData.name,
        p_category: formData.category,
        p_price: Number(formData.selling_price)
      });

      if (error) throw error;
      
      const result = data as { success: boolean; message?: string };
      
      if (result.success) {
        toast.success('Đã thêm món ăn thành công!');
        setIsModalOpen(false);
        setFormData({ name: '', category: 'Cơm', selling_price: '' });
        fetchDishes(); // Load lại danh sách
      } else {
        throw new Error(result.message || 'Lỗi từ Database');
      }

    } catch (err: unknown) {
      console.error("Lỗi lưu món:", err);
      toast.error('KHÔNG LƯU ĐƯỢC: ' + errorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ChefHat className="text-orange-500" /> Quản lý Món ăn & BOM
          </h1>
          <p className="text-sm text-slate-500 mt-1">Thiết lập công thức & Tính giá vốn (Food Cost)</p>
        </div>
        {isAdmin && <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition shadow-sm flex items-center gap-2"
        >
          <Plus size={18} /> Thêm Món ăn
        </button>}
      </div>

      {/* DANH SÁCH MÓN ĂN */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-[#1e293b] text-white text-sm">
            <tr>
              <th className="p-4 font-semibold">Tên món ăn</th>
              <th className="p-4 font-semibold">Loại món</th>
              <th className="p-4 font-semibold text-right">Giá bán (VND)</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? (
              <tr>
                <td colSpan={3} className="p-10 text-center text-slate-400">
                  <Loader2 className="animate-spin mx-auto mb-2" /> Đang tải dữ liệu...
                </td>
              </tr>
            ) : dishes.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-10 text-center text-slate-400 italic">
                  Chưa có món ăn nào. Hãy bấm "Thêm Món ăn" để tạo mới.
                </td>
              </tr>
            ) : (
              dishes.map((dish) => (
                <tr key={dish.id} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-800">{dish.name}</td>
                  <td className="p-4">
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">
                      {dish.category || 'Chưa phân loại'}
                    </span>
                  </td>
                  <td className="p-4 text-right font-semibold text-blue-600">
                    {new Intl.NumberFormat('vi-VN').format(dish.selling_price)} đ
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <DishBomManager />

      {/* MODAL THÊM MÓN */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="bg-[#1e293b] p-4 flex justify-between items-center text-white">
              <h2 className="font-bold flex items-center gap-2"><ChefHat size={18} /> Thêm Món ăn</h2>
              <button onClick={() => setIsModalOpen(false)} className="hover:bg-slate-700 p-1 rounded"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">TÊN MÓN ĂN</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="VD: Cơm sườn nướng"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">LOẠI MÓN</label>
                  <select 
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Cơm">Cơm</option>
                    <option value="Món nước">Món nước</option>
                    <option value="Đồ uống">Đồ uống</option>
                    <option value="Ăn vặt">Ăn vặt</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">GIÁ BÁN (VND)</label>
                  <input 
                    type="number" 
                    value={formData.selling_price}
                    onChange={(e) => setFormData({...formData, selling_price: e.target.value})}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="VD: 45000"
                    required
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3 justify-end">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={isSaving}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? <><Loader2 className="animate-spin" size={18} /> Đang lưu...</> : <><Save size={18} /> Lưu</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}