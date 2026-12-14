import React, { useState, useEffect, useMemo } from 'react';
import {
  Coffee, Plus, Search, Edit2, Trash2, X, Save,
  Calculator, ListPlus, RefreshCw, CupSoda, Citrus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/erpContextValue';
import { confirmAction } from '../../components/ui/ConfirmDialog';
import { toast } from 'sonner';

const formatMoney = (val) => Math.round(Number(val) || 0).toLocaleString('vi-VN') + ' đ';

const CATEGORIES = {
  COFFEE: { label: 'Cà phê', dbCategory: 'Đồ uống', codePrefix: 'CF', icon: Coffee, color: 'text-amber-700 bg-amber-100' },
  TEA: { label: 'Trà trái cây', dbCategory: 'Đồ uống', codePrefix: 'TR', icon: CupSoda, color: 'text-emerald-700 bg-emerald-100' },
  JUICE: { label: 'Nước ép', dbCategory: 'Đồ uống', codePrefix: 'NE', icon: Citrus, color: 'text-orange-700 bg-orange-100' },
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const mapCategoryKey = (categoryVal) => {
  const normalized = String(categoryVal || '').toLowerCase();
  if (normalized.includes('trà') || normalized.includes('tea')) return 'TEA';
  if (normalized.includes('ép') || normalized.includes('juice')) return 'JUICE';
  return 'COFFEE';
};

export default function DrinkRecipeManager() {
  const { ingredientPrices } = useERP(); // KẾT NỐI VỚI ERP CONTEXT

  const [drinks, setDrinks] = useState([]);
  const [bomVersions, setBomVersions] = useState([]);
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
      const [resDishes, resVersions, resBom] = await Promise.all([
        supabase
          .from('hnm_dishes')
          .select('id, dish_code, dish_name, category, price, standard_price, status, created_at')
          .neq('category', 'Bệnh lý')
          .order('created_at', { ascending: false }),
        supabase
          .from('hnm_bom_versions')
          .select('id, dish_id, version, status, created_at')
          .order('version', { ascending: false }),
        supabase
          .from('hnm_dish_bom')
          .select('id, bom_version_id, dish_id, ingredient_id, raw_ingredient_code, quantity_per_serving, quantity_per_portion, unit, waste_percent, loss_rate_percent, created_at')
      ]);

      if (resDishes.error) throw resDishes.error;
      if (resVersions.error) throw resVersions.error;
      if (resBom.error) throw resBom.error;

      const normalizedDrinks = (resDishes.data || []).map((row) => ({
        id: row.id,
        drink_id: row.id,
        dish_code: row.dish_code || '',
        drink_name: row.dish_name || '',
        category: mapCategoryKey(row.category),
        raw_category: row.category || 'Đồ uống',
        selling_price: Number(row.price ?? row.standard_price ?? 0),
        status: row.status || 'ACTIVE',
      }));

      setDrinks(normalizedDrinks);
      setBomVersions(resVersions.data || []);
      setRecipes(resBom.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resolveBomVersionIdForDrink = async (drink) => {
    const candidates = bomVersions.filter(
      (v) =>
        String(v.dish_id) === String(drink.id) ||
        (drink.dish_code && String(v.dish_id) === String(drink.dish_code))
    );
    const approved = candidates.find((v) => String(v.status).toUpperCase() === 'APPROVED');
    if (approved) return approved.id;
    if (candidates.length > 0) return candidates[0].id;

    const nextVersion =
      candidates.reduce((maxVal, item) => Math.max(maxVal, Number(item.version) || 0), 0) + 1;

    const { data: createdVersion, error } = await supabase
      .from('hnm_bom_versions')
      .insert([
        {
          dish_id: String(drink.id),
          version: nextVersion,
          status: 'DRAFT',
        },
      ])
      .select('id')
      .single();

    if (error) throw error;
    return createdVersion.id;
  };

  // Lọc danh sách
  const filteredDrinks = useMemo(() => {
    return drinks.filter((d) =>
      String(d.drink_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [drinks, searchTerm]);

  // ==========================================
  // TÍNH GIÁ VỐN (Dựa trên ERPContext)
  // ==========================================
  const calculateCost = (drinkId) => {
    const drinkRecipes = recipes.filter(
      (r) => String(r.dish_id) === String(drinkId) || String(r.drink_id) === String(drinkId)
    );
    return drinkRecipes.reduce((total, recipe) => {
      const ingKey = recipe.ingredient_id || recipe.raw_ingredient_code || recipe.ingredient_key;
      const qty = Number(recipe.quantity_per_serving ?? recipe.quantity_per_portion ?? recipe.quantity ?? 0);
      const ing = ingredientPrices?.[ingKey];
      if (!ing) return total;

      // Quy đổi đơn vị: Nếu giá tính theo kg/lon, nhưng số lượng nhập là gram/ml
      let factor = 1;
      if (ing.unit === 'kg') factor = 1000; // VD: 20g cafe = 20/1000 kg
      if (ing.unit === 'lon') factor = 380; // VD: 30g sữa đặc = 30/380 lon (giả định lon 380g)

      const cost = (qty / factor) * Number(ing.price || 0);
      return total + cost;
    }, 0);
  };

  // ==========================================
  // ACTIONS
  // ==========================================
  const handleSaveDrink = async () => {
    const trimmedName = String(drinkForm.drink_name || '').trim();
    const numericPrice = Number(drinkForm.selling_price);
    if (!trimmedName || Number.isNaN(numericPrice) || drinkForm.selling_price === '') {
      return toast.warning('Vui lòng nhập Tên và Giá bán!');
    }

    setSaving(true);
    try {
      const catMeta = CATEGORIES[drinkForm.category] || CATEGORIES.COFFEE;
      const payload = {
        dish_name: trimmedName,
        category: catMeta.dbCategory,
        price: numericPrice,
        standard_price: numericPrice,
        status: 'ACTIVE',
      };

      if (editingId) {
        const { error } = await supabase
          .from('hnm_dishes')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const generatedCode = `${catMeta.codePrefix}-${Date.now().toString().slice(-4)}`;
        const { error } = await supabase
          .from('hnm_dishes')
          .insert([{ ...payload, dish_code: generatedCode }]);
        if (error) throw error;
      }
      setShowDrinkModal(false);
      await fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecipe = async () => {
    const qtyToAdd = Number(recipeForm.quantity);
    if (!recipeForm.ingredient_key || !showRecipeModal || Number.isNaN(qtyToAdd) || qtyToAdd <= 0) {
      return toast.warning('Chọn nguyên liệu và nhập số lượng lớn hơn 0!');
    }

    setSaving(true);
    try {
      const bomVersionId = await resolveBomVersionIdForDrink(showRecipeModal);
      if (!bomVersionId) {
        throw new Error('Không xác định được phiên bản BOM hợp lệ cho món.');
      }

      const ingMeta = ingredientPrices?.[recipeForm.ingredient_key];
      const baseUnit =
        ingMeta?.unit === 'kg' || ingMeta?.unit === 'lon'
          ? 'g'
          : String(ingMeta?.unit || 'g').trim() || 'g';

      const existing = recipes.find(
        (r) =>
          (String(r.dish_id) === String(showRecipeModal.id) || String(r.drink_id) === String(showRecipeModal.id)) &&
          String(r.bom_version_id) === String(bomVersionId) &&
          String(r.ingredient_id || r.raw_ingredient_code || r.ingredient_key) === String(recipeForm.ingredient_key)
      );

      if (existing) {
        const currentQty = Number(existing.quantity_per_serving ?? existing.quantity_per_portion ?? existing.quantity ?? 0);
        const nextQty = currentQty + qtyToAdd;
        const { error } = await supabase
          .from('hnm_dish_bom')
          .update({
            quantity_per_serving: nextQty,
            quantity_per_portion: nextQty,
            unit: existing.unit || baseUnit,
          })
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('hnm_dish_bom')
          .insert([
            {
              bom_version_id: bomVersionId,
              dish_id: showRecipeModal.id,
              ingredient_id: String(recipeForm.ingredient_key),
              raw_ingredient_code: String(recipeForm.ingredient_key),
              quantity_per_serving: qtyToAdd,
              quantity_per_portion: qtyToAdd,
              unit: baseUnit,
              waste_percent: 0,
              loss_rate_percent: 0,
            },
          ]);
        if (error) throw error;
      }
      setRecipeForm({ ingredient_key: '', quantity: '' });
      await fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecipe = async (recipeId) => {
    if (!(await confirmAction('Xóa nguyên liệu này khỏi công thức?'))) return;
    const { error } = await supabase.from('hnm_dish_bom').delete().eq('id', recipeId);
    if (error) {
      return toast.error('Lỗi xóa nguyên liệu: ' + error.message);
    }
    await fetchData();
  };

  const modalRecipes = useMemo(() => {
    if (!showRecipeModal) return [];
    return recipes.filter(
      (r) => String(r.dish_id) === String(showRecipeModal.id) || String(r.drink_id) === String(showRecipeModal.id)
    );
  }, [recipes, showRecipeModal]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Coffee className="w-7 h-7 text-blue-600" /> Đồ uống &amp; Pha chế
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý công thức (BOM) và tính giá vốn cho từng ly nước</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="max-md:min-h-11 px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button
            onClick={() => {
              setDrinkForm({ drink_name: '', category: 'COFFEE', selling_price: '' });
              setEditingId(null);
              setShowDrinkModal(true);
            }}
            className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Thêm Đồ uống
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm tên đồ uống..."
            className={INPUT_CLS + ' pl-9'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* DANH SÁCH ĐỒ UỐNG */}
      {loading ? (
        <div className="text-center py-20 text-slate-500">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" /> Đang tải dữ liệu...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDrinks.map((drink) => {
            const cat = CATEGORIES[drink.category] || CATEGORIES.COFFEE;
            const Icon = cat.icon;
            const cost = calculateCost(drink.id);
            const profit = drink.selling_price - cost;
            const margin = drink.selling_price > 0 ? (profit / drink.selling_price) * 100 : 0;

            return (
              <div
                key={drink.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition"
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold mb-2 ${cat.color}`}>
                      <Icon className="w-3 h-3" /> {cat.label}
                    </span>
                    <h3 className="font-bold text-lg text-slate-800 leading-tight">{drink.drink_name}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setDrinkForm({
                          drink_name: drink.drink_name,
                          category: drink.category,
                          selling_price: String(drink.selling_price || ''),
                        });
                        setEditingId(drink.id);
                        setShowDrinkModal(true);
                      }}
                      className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!(await confirmAction('Xóa đồ uống?'))) return;
                        const { error } = await supabase.from('hnm_dishes').delete().eq('id', drink.id);
                        if (error) return toast.error('Lỗi xóa đồ uống: ' + error.message);
                        await fetchData();
                      }}
                      className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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

                <button
                  onClick={() => setShowRecipeModal(drink)}
                  className="max-md:min-h-11 w-full py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-200 hover:bg-blue-100 transition flex items-center justify-center gap-2"
                >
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
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Coffee className="w-5 h-5 text-blue-400" /> {editingId ? 'Sửa Đồ uống' : 'Thêm Đồ uống'}
              </h3>
              <button onClick={() => setShowDrinkModal(false)} className="hover:text-red-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên đồ uống</label>
                <input aria-label="Tên đồ uống"
                  type="text"
                  className={INPUT_CLS}
                  value={drinkForm.drink_name}
                  onChange={(e) => setDrinkForm({ ...drinkForm, drink_name: e.target.value })}
                  placeholder="VD: Cà phê sữa đá"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                  <select aria-label="Phân loại"
                    className={INPUT_CLS}
                    value={drinkForm.category}
                    onChange={(e) => setDrinkForm({ ...drinkForm, category: e.target.value })}
                  >
                    {Object.entries(CATEGORIES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input aria-label="Giá bán (VNĐ)"
                    type="number"
                    className={INPUT_CLS}
                    value={drinkForm.selling_price}
                    onChange={(e) => setDrinkForm({ ...drinkForm, selling_price: e.target.value })}
                    placeholder="VD: 25000"
                  />
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setShowDrinkModal(false)}
                className="max-md:min-h-11 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveDrink}
                disabled={saving}
                className="max-md:min-h-11 px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Lưu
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
                <h3 className="font-bold flex items-center gap-2">
                  <ListPlus className="w-5 h-5 text-emerald-400" /> Công thức pha chế
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Món: {showRecipeModal.drink_name}</p>
              </div>
              <button onClick={() => setShowRecipeModal(null)} className="hover:text-red-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5">
              {/* Form thêm nguyên liệu */}
              <div className="flex gap-2 items-end mb-6 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Chọn nguyên liệu (Từ kho ERP)
                  </label>
                  <select aria-label="Chọn nguyên liệu (Từ kho ERP)"
                    className={INPUT_CLS}
                    value={recipeForm.ingredient_key}
                    onChange={(e) => setRecipeForm({ ...recipeForm, ingredient_key: e.target.value })}
                  >
                    <option value="">-- Chọn --</option>
                    {Object.entries(ingredientPrices || {})
                      .filter(([k]) => ['cafe_hat', 'sua_dac', 'tra_tui_loc', 'dao_ngam', 'cam_tuoi', 'duong', 'da_vien'].includes(k))
                      .map(([key, ing]) => (
                        <option key={key} value={key}>
                          {ing.name} ({formatMoney(ing.price)}/{ing.unit})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="w-32">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Định lượng</label>
                  <input aria-label="Định lượng"
                    type="number"
                    step="0.1"
                    className={INPUT_CLS}
                    value={recipeForm.quantity}
                    onChange={(e) => setRecipeForm({ ...recipeForm, quantity: e.target.value })}
                    placeholder="VD: 20"
                  />
                </div>
                <button
                  onClick={handleAddRecipe}
                  disabled={saving}
                  className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white font-bold rounded-lg h-[38px] flex items-center gap-1 hover:bg-emerald-700"
                >
                  <Plus className="w-4 h-4" /> Thêm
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
                  {modalRecipes.map((recipe) => {
                    const ingKey = recipe.ingredient_id || recipe.raw_ingredient_code || recipe.ingredient_key;
                    const qty = Number(recipe.quantity_per_serving ?? recipe.quantity_per_portion ?? recipe.quantity ?? 0);
                    const ing = ingredientPrices?.[ingKey];
                    if (!ing) return null;

                    let factor = 1;
                    if (ing.unit === 'kg') factor = 1000;
                    if (ing.unit === 'lon') factor = 380;
                    const lineCost = (qty / factor) * Number(ing.price || 0);

                    return (
                      <tr key={recipe.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{ing.name}</td>
                        <td className="px-3 py-2 text-right text-slate-600">
                          {formatMoney(ing.price)} / {ing.unit}
                        </td>
                        <td className="px-3 py-2 text-center font-bold text-blue-600">
                          {qty} {ing.unit === 'kg' ? 'g' : ing.unit === 'lon' ? 'g' : 'ml'}
                        </td>
                        <td className="px-3 py-2 text-right font-bold">{formatMoney(lineCost)}</td>
                        <td className="px-3 py-2 text-center">
                          <button
                            onClick={() => handleDeleteRecipe(recipe.id)}
                            className="max-md:min-h-11 max-md:min-w-11 text-red-500 hover:bg-red-50 p-1 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {modalRecipes.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center py-6 text-slate-400 italic">
                        Chưa có công thức nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
              <div className="font-bold text-slate-600">Tổng giá vốn (COGS):</div>
              <div className="text-xl font-black text-rose-600">{formatMoney(calculateCost(showRecipeModal.id))}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}