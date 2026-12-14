import React, { useState, useEffect } from 'react';
import { ChefHat, Loader2, Save, Calculator } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function KitchenProduction() {
  const [dishes, setDishes] = useState([]);
  const [bomVersions, setBomVersions] = useState([]);
  const [bomItems, setBomItems] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  
  const [selectedDish, setSelectedDish] = useState('');
  const [servings, setServings] = useState(10);
  const [notes, setNotes] = useState('');
  const [calculatedItems, setCalculatedItems] = useState([]);

  // Tải toàn bộ dữ liệu BOM (Món, Phiên bản, Định mức, Nguyên liệu)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data, error } = await supabase.rpc('fn_get_dish_bom_snapshot');
        if (error) throw error;
        
        if (data) {
          setDishes(data.dishes || []);
          setBomVersions(data.versions || []);
          setBomItems(data.items || []);
          setIngredients(data.ingredients || []);
        }
      } catch (err) {
        toast.error('Lỗi tải dữ liệu BOM: ' + err.message);
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, []);

  // 🟢 TỰ ĐỘNG TÍNH TOÁN KHI CHỌN MÓN HOẶC ĐỔI SỐ SUẤT
  useEffect(() => {
    if (!selectedDish || servings <= 0) {
      setCalculatedItems([]);
      return;
    }

    // 1. Tìm phiên bản BOM đã được APPROVED của món này
    const approvedVersion = bomVersions.find(v => v.dish_id === selectedDish && v.status === 'APPROVED');
    
    if (!approvedVersion) {
      setCalculatedItems([]);
      return;
    }

    // 2. Lấy các nguyên liệu của phiên bản đó
    const activeItems = bomItems.filter(i => i.bom_version_id === approvedVersion.id);
    
    // 3. Tính toán số lượng thực tế (Định mức + Hao hụt) * Số suất
    const mapped = activeItems.map(item => {
      const ing = ingredients.find(i => i.ingredient_id === item.ingredient_id);
      const wasteMultiplier = 1 + (item.waste_percent / 100); // Cộng % hao hụt
      const totalQty = item.quantity_per_serving * wasteMultiplier * Number(servings);
      
      return {
        ingredient_id: item.ingredient_id,
        name: ing?.item_name || item.ingredient_id,
        unit: item.unit || ing?.unit || '',
        quantity: Number(totalQty.toFixed(4)), // Làm tròn 4 chữ số thập phân
      };
    });
    
    setCalculatedItems(mapped);
  }, [selectedDish, servings, bomVersions, bomItems, ingredients]);

  const handleCook = async () => {
    if (!selectedDish) return toast.warning("Vui lòng chọn món ăn!");
    if (calculatedItems.length === 0) return toast.warning("Món này chưa có định mức BOM được duyệt!");
    
    const dishName = dishes.find(d => d.dish_id === selectedDish)?.dish_name || dishes.find(d => d.dish_id === selectedDish)?.name;
    setLoading(true);
    
    try {
      const { error } = await supabase.rpc('fn_record_kitchen_production', {
        p_dish_name: dishName,
        p_quantity: Number(servings),
        p_items: calculatedItems.map(i => ({ ingredient_id: i.ingredient_id, quantity: i.quantity })),
        p_notes: notes
      });
      
      if (error) throw error;
      
      toast.success(`Đã xuất kho cho mẻ nấu: ${dishName} thành công!`);
      setSelectedDish('');
      setServings(10);
      setNotes('');
      setCalculatedItems([]);
    } catch (err) {
      toast.error("Lỗi xuất kho: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-10 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-orange-500"/></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6">
        <ChefHat className="text-orange-500 w-7 h-7"/> Sản xuất & Nấu ăn (Tự động theo BOM)
      </h1>
      
      <div className="bg-white p-6 rounded-xl shadow-sm border max-w-3xl space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Chọn Món Ăn / Mẻ Nấu</label>
            <select aria-label="Chọn Món Ăn / Mẻ Nấu" value={selectedDish} onChange={e=>setSelectedDish(e.target.value)} className="w-full mt-1 p-2 border rounded-lg font-bold text-slate-800">
              <option value="">-- Chọn món từ thực đơn --</option>
              {dishes.map(d => {
                const hasApproved = bomVersions.some(v => v.dish_id === d.dish_id && v.status === 'APPROVED');
                return (
                  <option key={d.dish_id} value={d.dish_id}>
                    {d.dish_name || d.name} {hasApproved ? '✓ (Đã có BOM)' : '(Chưa duyệt BOM)'}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Số lượng suất / Mẻ</label>
            <input aria-label="Số lượng suất / Mẻ" type="number" min="1" value={servings} onChange={e=>setServings(e.target.value)} className="w-full mt-1 p-2 border rounded-lg font-bold text-blue-600" />
          </div>
        </div>
        
        <div className="bg-slate-50 rounded-lg p-4 border">
          <h3 className="font-bold text-sm text-slate-700 mb-3 flex items-center gap-2">
            <Calculator className="w-4 h-4"/> Hệ thống tự động tính nguyên liệu (Bao gồm hao hụt)
          </h3>
          {calculatedItems.length === 0 ? (
            <p className="text-sm text-slate-500 italic">
              {selectedDish ? 'Món này chưa có BOM được duyệt. Vui lòng vào trang "Định mức Món ăn" để duyệt BOM trước.' : 'Vui lòng chọn món ăn để xem nguyên liệu.'}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-slate-500 border-b">
                <tr><th className="text-left pb-2">Nguyên liệu</th><th className="text-right pb-2">Số lượng cần xuất</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {calculatedItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-medium">{item.name}</td>
                    <td className="py-2 text-right font-black text-rose-600">{item.quantity} {item.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Ghi chú (Người nấu, ca trực...)</label>
          <input aria-label="Ghi chú (Người nấu, ca trực...)" type="text" value={notes} onChange={e=>setNotes(e.target.value)} className="w-full mt-1 p-2 border rounded-lg" placeholder="VD: Ca sáng, Bếp chính Hoa..." />
        </div>

        <button onClick={handleCook} disabled={loading || calculatedItems.length === 0} className="w-full py-3 bg-orange-600 text-white rounded-lg font-bold flex justify-center gap-2 hover:bg-orange-700 disabled:opacity-50">
          {loading ? <Loader2 className="animate-spin"/> : <Save />} Xác nhận Xuất kho cho Bếp
        </button>
      </div>
    </div>
  );
}