import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function WarehouseManager() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Trạng thái form nhập kho
  const [selectedIng, setSelectedIng] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchIngredients();
  }, []);

  async function fetchIngredients() {
    setLoading(true);
    const { data } = await supabase.from('ingredients').select('*').order('item_name');
    if (data) {
      setIngredients(data);
      if (data.length > 0) {
        setSelectedIng(data[0].ingredient_id);
        setUnitPrice(data[0].standard_price.toString());
      }
    }
    setLoading(false);
  }

  // Khi chọn nguyên liệu khác, tự động điền giá cũ vào ô đơn giá
  const handleIngredientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedIng(id);
    const ing = ingredients.find(i => i.ingredient_id === id);
    if (ing) setUnitPrice(ing.standard_price.toString());
  };

  // Xử lý lưu phiếu nhập kho
  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedIng) return;
    setIsSubmitting(true);

    const totalCost = Number(quantity) * Number(unitPrice);

    try {
      // 1. Tạo phiếu nhập kho tổng
      const { data: txnData, error: txnError } = await supabase
        .from('warehouse_transactions')
        .insert({
          type: 'IN_PURCHASE',
          total_cost: totalCost,
          kcs_status: 'PASSED'
        })
        .select()
        .single();

      if (txnError) throw txnError;

      // 2. Thêm chi tiết phiếu nhập (món gì, số lượng bao nhiêu, giá bao nhiêu)
      const { error: lineError } = await supabase
        .from('warehouse_transaction_lines')
        .insert({
          txn_id: txnData.txn_id,
          ingredient_id: selectedIng,
          quantity: Number(quantity),
          unit_price: Number(unitPrice)
        });

      if (lineError) throw lineError;

      // 3. CẬP NHẬT GIÁ MỚI NHẤT VÀO DANH MỤC NGUYÊN LIỆU
      // (Để các món ăn tự động tính lại giá vốn theo giá thực tế vừa mua)
      await supabase
        .from('ingredients')
        .update({ standard_price: Number(unitPrice) })
        .eq('ingredient_id', selectedIng);

      alert(`Đã nhập ${quantity} kg thành công! Đã cập nhật đơn giá mới.`);
      fetchIngredients(); // Load lại danh sách
      
    } catch (error: any) {
      alert("Lỗi: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-4xl space-y-6">
        
        {/* FORM NHẬP KHO */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-5 bg-blue-600 text-white">
            <h1 className="text-2xl font-bold">📦 Nhập kho Nguyên vật liệu</h1>
            <p className="text-blue-100 text-sm mt-1">Cập nhật số lượng và giá mua thực tế từ nhà cung cấp</p>
          </div>
          
          <form onSubmit={handleImport} className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1">
              <label className="text-sm font-medium text-slate-700 block mb-1">Nguyên liệu</label>
              <select value={selectedIng} onChange={handleIngredientChange} className="w-full border border-slate-300 rounded-lg p-2.5">
                {ingredients.map(i => (
                  <option key={i.ingredient_id} value={i.ingredient_id}>{i.item_name} ({i.unit})</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Số lượng nhập</label>
              <input type="number" step="0.1" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>
            
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Đơn giá (VNĐ/đvị)</label>
              <input type="number" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5" required />
            </div>

            <div>
              <button type="submit" disabled={isSubmitting} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition">
                {isSubmitting ? 'Đang lưu...' : 'Xác nhận Nhập'}
              </button>
            </div>
          </form>
        </div>

        {/* DANH SÁCH NGUYÊN LIỆU HIỆN TẠI */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-bold text-slate-800">Danh mục Nguyên liệu & Giá hiện tại</h2>
          </div>
          {loading ? <div className="p-6 text-center">Đang tải...</div> : (
            <table className="w-full text-left">
              <thead className="bg-white text-slate-500 text-sm border-b">
                <tr>
                  <th className="p-4">Mã NVL</th>
                  <th className="p-4">Tên nguyên liệu</th>
                  <th className="p-4 text-right">Giá nhập hiện tại</th>
                  <th className="p-4 text-center">Đơn vị</th>
                  <th className="p-4 text-center">Tỷ lệ thu hồi</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ing) => (
                  <tr key={ing.ingredient_id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4 text-xs font-mono text-slate-400">{ing.item_code}</td>
                    <td className="p-4 font-semibold text-slate-800">{ing.item_name}</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(ing.standard_price).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center text-slate-500">{ing.unit}</td>
                    <td className="p-4 text-center text-slate-500">{(ing.standard_yield_rate * 100).toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  );
}