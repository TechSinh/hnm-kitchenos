import React, { useState, useEffect, useMemo } from 'react';
import {
  Coffee, Plus, Search, Edit2, Trash2, X, Save,
  Calculator, ListPlus, RefreshCw, AlertCircle, CupSoda, Citrus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

const CATEGORIES = {
  COFFEE: { label: 'Cà phê', icon: Coffee, color: 'text-amber-700 bg-amber-100' },
  TEA: { label: 'Trà trái cây', icon: CupSoda, color: 'text-emerald-700 bg-emerald-100' },
  JUICE: { label: 'Nước ép', icon: Citrus, color: 'text-orange-700 bg-orange-100' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function DrinkRecipeManager() {
  const { ingredientPrices } = useERP(); // KẾT NỐI VỚI ERP CONTEXT

  const [drinks, setDrinks] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showDrinkModal, setShowDrinkModal] = useState(false);
  const [showRecipeModal, setShowRecipeModal] = useState(null); // Chứa object drink
  const [editingId, setEditingId] = useState(null);
  
  // Form State
  const [drinkForm, setDrinkForm] = useState({ drink_name: '', category: 'COFFEE', selling_price: '' });
  const [recipeForm, setRecipeForm] = useState({ ingredient_key: '', quantity: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resDrinks, resRecipes] = await Promise.all([
        supabase.from('drinks').select('*').order('created_at', { ascending: false }),
        supabase.from('drink_recipes').select('*')
      ]);
      if (resDrinks.error) throw resDrinks.error;
      if (resRecipes.error) throw resRecipes.error;
      setDrinks(resDrinks.data || []);
      setRecipes(resRecipes.data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Lọc danh sách
  const filteredDrinks = useMemo(() => {
    return drinks.filter(d => d.drink_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [drinks, searchTerm]);

  // ==========================================
  // TÍNH GIÁ VỐN (Dựa trên ERPContext)
  // ==========================================
  const calculateCost = (drinkId) => {
    const drinkRecipes = recipes.filter(r => r.drink_id === drinkId);
    return drinkRecipes.reduce((total, recipe) => {
      const ing = ingredientPrices[recipe.ingredient_key];
      if (!ing) return total;
      
      // Quy đổi đơn vị: Nếu giá tính theo kg/lon, nhưng số lượng nhập là gram/ml
      let factor = 1;
      if (ing.unit === 'kg') factor = 1000; // VD: 20g cafe = 20/1000 kg
      if (ing.unit === 'lon') factor = 380; // VD: 30g sữa đặc = 30/380 lon (giả định lon 380g)
      
      const cost = (recipe.quantity / factor) * ing.price;
      return total + cost;
    }, 0);
  };

  // ==========================================
  // ACTIONS
  // ==========================================
  const handleSaveDrink = async () => {
    if (!drinkForm.drink_name || !drinkForm.selling_price) return alert('Vui lòng nhập Tên và Giá bán!');
    
    setSaving(true);
    try {
      const payload = { ...drinkForm, selling_price: Number(drinkForm.selling_price) };
      if (editingId) {
        await supabase.from('drinks').update(payload).eq('drink_id', editingId);
      } else {
        await supabase.from('drinks').insert([payload]);
      }
      setShowDrinkModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecipe = async () => {
    if (!recipeForm.ingredient_key || !recipeForm.quantity) return alert('Chọn nguyên liệu và nhập số lượng!');
    
    setSaving(true);
    try {
      // Kiểm tra xem nguyên liệu đã có trong công thức chưa
      const existing = recipes.find(r => r.drink_id === showRecipeModal.drink_id && r.ingredient_key === recipeForm.ingredient_key);
      
      if (existing) {
        await supabase.from('drink_recipes').update({ quantity: existing.quantity + Number(recipeForm.quantity) }).eq('recipe_id', existing.recipe_id);
      } else {
        await supabase.from('drink_recipes').insert([{ 
          drink_id: showRecipeModal.drink_id, 
          ingredient_key: recipeForm.ingredient_key, 
          quantity: Number(recipeForm.quantity) 
        }]);
      }
      setRecipeForm({ ingredient_key: '', quantity: '' });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    if(!window.confirm('Xóa nguyên liệu này khỏi công thức?')) return;
    await supabase.from('drink_recipes').delete().eq('recipe_id', recipeId);
    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Coffee className="w-7 h-7 text-blue-600" /> Đồ uống & Pha chế
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý công thức (BOM) và tính giá vốn cho từng ly nước</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => { setDrinkForm({ drink_name: '', category: 'COFFEE', selling_price: '' }); setEditingId(null); setShowDrinkModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Đồ uống
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm tên đồ uống..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* DANH SÁCH ĐỒ UỐNG */}
      {loading ? (
        <div className="text-center py-20 text-slate-500"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2"/> Đang tải dữ liệu...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDrinks.map(drink => {
            const cat = CATEGORIES[drink.category] || CATEGORIES.COFFEE;
            const Icon = cat.icon;
            const cost = calculateCost(drink.drink_id);
            const profit = drink.selling_price - cost;
            const margin = drink.selling_price > 0 ? (profit / drink.selling_price) * 100 : 0;

            return (
              <div key={drink.drink_id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-2 ${cat.color}`}>
                      <Icon className="w-3 h-3" /> {cat.label}
                    </span>
                    <h3 className="font-bold text-lg text-slate-800 leading-tight">{drink.drink_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setDrinkForm(drink); setEditingId(drink.drink_id); setShowDrinkModal(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
                    <button onClick={async () => { if(window.confirm('Xóa đồ uống?')) { await supabase.from('drinks').delete().eq('drink_id', drink.drink_id); fetchData(); } }} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-lg p-3 mb-4 space-y-2 border border-slate-100">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Giá bán:</span>
                    <span className="font-bold text-blue-600">{formatMoney(drink.selling_price)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Giá vốn (COGS):</span>
                    <span className="font-bold text-rose-600">{formatMoney(cost)}</span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-slate-200 pt-2 mt-1">
                    <span className="text-slate-500 font-semibold">Lãi gộp:</span>
                    <span className={`font-bold ${profit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatMoney(profit)} <span className="text-xs font-normal">({margin.toFixed(1)}%)</span>
                    </span>
                  </div>
                </div>

                <button onClick={() => setShowRecipeModal(drink)} className="w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 transition flex items-center justify-center gap-2">
                  <Calculator className="w-4 h-4" /> Quản lý Công thức
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL THÊM/SỬA ĐỒ UỐNG */}
      {showDrinkModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Coffee className="w-5 h-5 text-blue-400"/> {editingId ? 'Sửa Đồ uống' : 'Thêm Đồ uống'}</h3>
              <button onClick={() => setShowDrinkModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên đồ uống</label>
                <input type="text" className={INPUT_CLS} value={drinkForm.drink_name} onChange={e => setDrinkForm({...drinkForm, drink_name: e.target.value})} placeholder="VD: Cà phê sữa đá" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                  <select className={INPUT_CLS} value={drinkForm.category} onChange={e => setDrinkForm({...drinkForm, category: e.target.value})}>
                    {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" className={INPUT_CLS} value={drinkForm.selling_price} onChange={e => setDrinkForm({...drinkForm, selling_price: e.target.value})} placeholder="VD: 25000" />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowDrinkModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleSaveDrink} disabled={saving} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL QUẢN LÝ CÔNG THỨC (BOM) */}
      {showRecipeModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold flex items-center gap-2"><ListPlus className="w-5 h-5 text-emerald-400"/> Công thức pha chế</h3>
                <p className="text-xs text-slate-400 mt-0.5">Món: {showRecipeModal.drink_name}</p>
              </div>
              <button onClick={() => setShowRecipeModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5">
              {/* Form thêm nguyên liệu */}
              <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chọn nguyên liệu (Từ kho ERP)</label>
                  <select className={INPUT_CLS} value={recipeForm.ingredient_key} onChange={e => setRecipeForm({...recipeForm, ingredient_key: e.target.value})}>
                    <option value="">-- Chọn --</option>
                    {Object.entries(ingredientPrices)
                      .filter(([k]) => ['cafe_hat', 'sua_dac', 'tra_tui_loc', 'dao_ngam', 'cam_tuoi', 'duong', 'da_vien'].includes(k))
                      .map(([key, ing]) => (
                        <option key={key} value={key}>{ing.name} ({formatMoney(ing.price)}/{ing.unit})</option>
                    ))}
                  </select>
                </div>
                <div className="w-32">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Định lượng</label>
                  <input type="number" step="0.1" className={INPUT_CLS} value={recipeForm.quantity} onChange={e => setRecipeForm({...recipeForm, quantity: e.target.value})} placeholder="VD: 20" />
                </div>
                <button onClick={handleAddRecipe} disabled={saving} className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700">
                  <Plus className="w-4 h-4"/> Thêm
                </button>
              </div>

              {/* Bảng công thức */}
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
                  {recipes.filter(r => r.drink_id === showRecipeModal.drink_id).map(recipe => {
                    const ing = ingredientPrices[recipe.ingredient_key];
                    if (!ing) return null;
                    
                    let factor = 1;
                    if (ing.unit === 'kg') factor = 1000;
                    if (ing.unit === 'lon') factor = 380;
                    const lineCost = (recipe.quantity / factor) * ing.price;

                    return (
                      <tr key={recipe.recipe_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{ing.name}</td>
                        <td className="px-3 py-2 text-right text-slate-600">{formatMoney(ing.price)} / {ing.unit}</td>
                        <td className="px-3 py-2 text-center font-bold text-blue-600">
                          {recipe.quantity} {ing.unit === 'kg' ? 'g' : ing.unit === 'lon' ? 'g' : 'ml'}
                        </td>
                        <td className="px-3 py-2 text-right font-bold">{formatMoney(lineCost)}</td>
                        <td className="px-3 py-2 text-center">
                          <button onClick={() => handleDeleteRecipe(recipe.recipe_id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button>
                        </td>
                      </tr>
                    );
                  })}
                  {recipes.filter(r => r.drink_id === showRecipeModal.drink_id).length === 0 && (
                    <tr><td colSpan="5" className="text-center py-6 text-slate-400 italic">Chưa có công thức nào.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
              <div className="font-bold text-slate-600">Tổng giá vốn (COGS):</div>
              <div className="text-xl font-black text-rose-600">{formatMoney(calculateCost(showRecipeModal.drink_id))}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}