import React, { useState, useEffect, useMemo } from 'react';
import { ChefHat, Plus, Search, Edit2, Trash2, X, Save, Calculator, Utensils, Coffee, Soup, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const DISH_TYPES = {
  COM: { label: 'Cơm', icon: Utensils, color: 'text-orange-600 bg-orange-100' },
  PHO: { label: 'Phở', icon: Soup, color: 'text-blue-600 bg-blue-100' },
  BUN: { label: 'Bún', icon: Utensils, color: 'text-emerald-600 bg-emerald-100' },
  CHAO: { label: 'Cháo', icon: Soup, color: 'text-amber-600 bg-amber-100' },
  CAFE: { label: 'Cafe', icon: Coffee, color: 'text-rose-600 bg-rose-100' },
};

export default function DishBOManager() {
  const [dishes, setDishes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [bomDetails, setBomDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDishModal, setShowDishModal] = useState(false);
  const [showBOMModal, setShowBOMModal] = useState(null);
  const [editingDishId, setEditingDishId] = useState(null);
  const [dishForm, setDishForm] = useState({ dish_name: '', dish_type: 'COM', selling_price: '' });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resDishes, resIng, resBom] = await Promise.all([
        supabase.from('dishes').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*'),
        supabase.from('dish_bom_details').select('*')
      ]);
      if (resDishes.error) throw resDishes.error;
      if (resIng.error) throw resIng.error;
      if (resBom.error) throw resBom.error;
      
      setDishes(resDishes.data || []);
      setIngredients(resIng.data || []);
      setBomDetails(resBom.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredDishes = useMemo(() => {
    return dishes.filter(d => d.dish_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [dishes, searchTerm]);

  const getFoodCost = (dishId) => {
    return bomDetails.filter(b => b.dish_id === dishId).reduce((total, bom) => {
      const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
      return total + (ing ? (ing.standard_price * bom.quantity) : 0);
    }, 0);
  };

  // LƯU MÓN ĂN (Có bắt lỗi chi tiết)
  const handleSaveDish = async () => {
    if (!dishForm.dish_name || !dishForm.selling_price) return alert('Vui lòng nhập Tên và Giá bán!');
    
    const payload = { 
      dish_name: dishForm.dish_name,
      dish_type: dishForm.dish_type,
      selling_price: Number(dishForm.selling_price),
      status: 'ACTIVE'
    };
    
    try {
      if (editingDishId) {
        const { error } = await supabase.from('dishes').update(payload).eq('dish_id', editingDishId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dishes').insert([payload]);
        if (error) throw error;
      }
      setShowDishModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi Supabase (Không thể lưu món): " + err.message);
      console.error(err);
    }
  };

  const handleDeleteDish = async (id) => {
    if (window.confirm('Xóa món ăn này và toàn bộ định mức của nó?')) {
      try {
        const { error } = await supabase.from('dishes').delete().eq('dish_id', id);
        if (error) throw error;
        fetchData();
      } catch (err) {
        alert("Lỗi khi xóa món: " + err.message);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><ChefHat className="w-7 h-7 text-blue-600" /> Quản lý Món ăn & BOM</h1>
          <p className="text-slate-500 text-sm mt-1">Thiết lập công thức & Tính giá vốn (Food Cost)</p>
        </div>
        <button onClick={() => { setDishForm({ dish_name: '', dish_type: 'COM', selling_price: '' }); setEditingDishId(null); setShowDishModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 shadow-sm">
          <Plus className="w-4 h-4" /> Thêm Món ăn
        </button>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên món ăn..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* DANH SÁCH MÓN */}
      {loading ? (
        <div className="text-center py-20 text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2"/> Đang tải...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDishes.map(dish => {
            const type = DISH_TYPES[dish.dish_type] || DISH_TYPES.COM;
            const Icon = type.icon;
            const foodCost = getFoodCost(dish.dish_id);
            const profit = dish.selling_price - foodCost;
            
            return (
              <div key={dish.dish_id} className="bg-white rounded-xl border p-4 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-1 ${type.color}`}><Icon className="w-3 h-3" /> {type.label}</span>
                    <h3 className="font-bold text-lg text-slate-800">{dish.dish_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setDishForm(dish); setEditingDishId(dish.dish_id); setShowDishModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={() => handleDeleteDish(dish.dish_id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm space-y-1.5 border">
                  <div className="flex justify-between"><span className="text-slate-500">Giá bán:</span><span className="font-bold text-blue-600">{formatMoney(dish.selling_price)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Giá vốn:</span><span className="font-bold text-rose-600">{formatMoney(foodCost)}</span></div>
                  <div className="flex justify-between border-t pt-1 mt-1"><span className="text-slate-500 font-semibold">Lãi gộp:</span><span className={`font-bold ${profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>{formatMoney(profit)}</span></div>
                </div>

                <button onClick={() => setShowBOMModal(dish)} className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 flex justify-center gap-2 transition">
                  <Calculator className="w-4 h-4" /> Định mức BOM
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM/SỬA MÓN */}
      {showDishModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white rounded-t-xl">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> {editingDishId ? 'Sửa Món ăn' : 'Thêm Món ăn'}</h3>
              <button onClick={() => setShowDishModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Món ăn</label>
                <input type="text" className={INPUT_CLS} value={dishForm.dish_name} onChange={e => setDishForm({...dishForm, dish_name: e.target.value})} placeholder="VD: Cơm sườn nướng" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại món</label>
                  <select className={INPUT_CLS} value={dishForm.dish_type} onChange={e => setDishForm({...dishForm, dish_type: e.target.value})}>
                    {Object.entries(DISH_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" className={INPUT_CLS} value={dishForm.selling_price} onChange={e => setDishForm({...dishForm, selling_price: e.target.value})} placeholder="VD: 45000" />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 rounded-b-xl">
              <button onClick={() => setShowDishModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
              <button onClick={handleSaveDish} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg flex items-center gap-1"><Save className="w-4 h-4"/> Lưu</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BOM */}
      {showBOMModal && (
        <BOMModal dish={showBOMModal} ingredients={ingredients} bomDetails={bomDetails} getFoodCost={getFoodCost} onClose={() => setShowBOMModal(null)} onRefresh={fetchData} />
      )}
    </div>
  );
}

// ==========================================
// COMPONENT CON: BOM MODAL
// ==========================================
function BOMModal({ dish, ingredients, bomDetails, getFoodCost, onClose, onRefresh }) {
  const [bomForm, setBomForm] = useState({ ingredient_id: '', quantity: '' });
  const [isSaving, setIsSaving] = useState(false);

  // THÊM BOM (Có bắt lỗi chi tiết)
  const handleAddBOM = async () => {
    if (!bomForm.ingredient_id || !bomForm.quantity) return alert('Vui lòng chọn nguyên liệu và nhập số lượng!');
    
    setIsSaving(true);
    try {
      const existing = bomDetails.find(b => b.dish_id === dish.dish_id && b.ingredient_id === bomForm.ingredient_id);
      
      if (existing) {
        const { error } = await supabase.from('dish_bom_details').update({ quantity: existing.quantity + Number(bomForm.quantity) }).eq('bom_id', existing.bom_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('dish_bom_details').insert([{ dish_id: dish.dish_id, ingredient_id: bomForm.ingredient_id, quantity: Number(bomForm.quantity) }]);
        if (error) throw error;
      }
      
      setBomForm({ ingredient_id: '', quantity: '' });
      onRefresh();
    } catch (err) {
      alert("Lỗi Supabase (Không thể thêm BOM): " + err.message);
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  // XÓA BOM (Có bắt lỗi)
  const handleDeleteBOM = async (bomId) => {
    if(!window.confirm('Xóa nguyên liệu này khỏi định mức?')) return;
    try {
      const { error } = await supabase.from('dish_bom_details').delete().eq('bom_id', bomId);
      if (error) throw error;
      onRefresh();
    } catch (err) {
      alert("Lỗi khi xóa BOM: " + err.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Calculator className="w-5 h-5 text-emerald-400"/> Định mức nguyên liệu</h3>
            <p className="text-xs text-slate-400 mt-0.5">Món: {dish.dish_name}</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5"/></button>
        </div>
        
        <div className="p-5">
          <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nguyên liệu</label>
              <select className={INPUT_CLS} value={bomForm.ingredient_id} onChange={e => setBomForm({...bomForm, ingredient_id: e.target.value})}>
                <option value="">-- Chọn --</option>
                {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name} ({ing.unit}) - {formatMoney(ing.standard_price)}</option>)}
              </select>
            </div>
            <div className="w-32">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số lượng</label>
              <input type="number" step="0.01" className={INPUT_CLS} value={bomForm.quantity} onChange={e => setBomForm({...bomForm, quantity: e.target.value})} placeholder="VD: 0.2" />
            </div>
            <button onClick={handleAddBOM} disabled={isSaving} className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700 disabled:opacity-50">
              {isSaving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Plus className="w-4 h-4"/>} Thêm
            </button>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Nguyên liệu</th>
                <th className="px-3 py-2 font-semibold text-right">Đơn giá</th>
                <th className="px-3 py-2 font-semibold text-center">Định lượng</th>
                <th className="px-3 py-2 font-semibold text-right">Thành tiền</th>
                <th className="px-3 py-2 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bomDetails.filter(b => b.dish_id === dish.dish_id).map(bom => {
                const ing = ingredients.find(i => i.ingredient_id === bom.ingredient_id);
                if (!ing) return null;
                return (
                  <tr key={bom.bom_id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium">{ing.item_name}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{formatMoney(ing.standard_price)} / {ing.unit}</td>
                    <td className="px-3 py-2 text-center font-bold text-blue-600">{bom.quantity} {ing.unit}</td>
                    <td className="px-3 py-2 text-right font-bold">{formatMoney(ing.standard_price * bom.quantity)}</td>
                    <td className="px-3 py-2 text-center"><button onClick={() => handleDeleteBOM(bom.bom_id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button></td>
                  </tr>
                );
              })}
              {bomDetails.filter(b => b.dish_id === dish.dish_id).length === 0 && (
                <tr><td colSpan="5" className="text-center py-6 text-slate-400 italic">Chưa có định mức nguyên liệu.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
          <div className="font-bold text-slate-600">Tổng giá vốn (Food Cost):</div>
          <div className="text-xl font-black text-rose-600">{formatMoney(getFoodCost(dish.dish_id))}</div>
        </div>
      </div>
    </div>
  );
}