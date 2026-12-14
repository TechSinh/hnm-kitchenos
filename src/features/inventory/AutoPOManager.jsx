import React, { useCallback, useEffect, useState } from 'react';
import { ShoppingBag, Loader2, Save, RefreshCw, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function AutoPOManager() {
  const { user } = useAuth();
  const userId = user?.id;
  const [targetDate, setTargetDate] = useState(() => todayIso());
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSuggest = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Thu goi RPC tinh toan tu dong theo dinh muc ton an toan va nhu cau thuc don
      const { data: smartSuggestions, error: smartError } = await supabase.rpc(
        'fn_suggest_smart_auto_po',
        {
          p_target_date: targetDate,
          p_created_by: userId || null,
        }
      );

      if (!smartError && Array.isArray(smartSuggestions) && smartSuggestions.length > 0) {
        setData(smartSuggestions);
        return;
      }

      // 2. Fallback tinh toan truc tiep tu hnm_ingredients theo cong thuc QT.39.HNM:
      // Can mua = max(0, min_stock - current_stock)
      const { data: ingredients, error: ingError } = await supabase
        .from('hnm_ingredients')
        .select('*')
        .order('item_name');

      if (ingError) throw ingError;

      const calculated = (ingredients || [])
        .map((ing) => {
          const currentStock = Number(ing.stock_quantity ?? ing.current_stock ?? 0);
          const minStock = Number(ing.min_stock_level ?? ing.min_stock ?? 10);
          const suggestQty = Math.max(0, minStock - currentStock);
          return {
            ingredient_id: ing.ingredient_id || ing.id, // Bắt buộc dùng mã TEXT (e.g. BGV091) theo foreign key constraint hnm_po_items
            item_name: ing.item_name || 'Nguyên liệu',
            unit: ing.unit || 'Kg',
            stock_qty: currentStock,
            min_stock: minStock,
            suggest_qty: suggestQty,
            unit_price: Number(ing.standard_price || ing.unit_price || 0),
          };
        })
        .filter((i) => i.suggest_qty > 0);

      setData(calculated);
    } catch (err) {
      toast.error('Lỗi tải gợi ý Auto-PO: ' + (err?.message || 'Không xác định'));
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [targetDate, userId]);

  useEffect(() => {
    fetchSuggest();
  }, [fetchSuggest]);

  const handleCreatePO = async () => {
    if (data.length === 0) return toast.warning('Không có nguyên liệu nào cần nhập!');
    setSaving(true);
    try {
      const poCode = 'PO-' + new Date().getTime().toString().slice(-6);
      const totalAmount = data.reduce(
        (sum, item) => sum + Number(item.suggest_qty || 0) * Number(item.unit_price || 0),
        0
      );

      const { data: po, error: poErr } = await supabase
        .from('hnm_purchase_orders')
        .insert({
          po_code: poCode,
          supplier_name: 'Nhà cung cấp tổng hợp',
          total_amount: totalAmount,
          status: 'PENDING',
        })
        .select()
        .single();

      if (poErr) throw poErr;

      const itemsToInsert = data.map((i) => ({
        po_id: po.id,
        ingredient_id: i.ingredient_id,
        quantity: Number(i.suggest_qty || 0),
        unit_price: Number(i.unit_price || 0),
        total_price: Number(i.suggest_qty || 0) * Number(i.unit_price || 0),
      }));

      const { error: itemErr } = await supabase.from('hnm_po_items').insert(itemsToInsert);
      if (itemErr) throw itemErr;

      toast.success(`Đã tạo Đơn mua hàng ${poCode} thành công!`);
    } catch (err) {
      toast.error('Lỗi tạo PO: ' + (err?.message || 'Không xác định'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShoppingBag className="text-blue-600" /> Gợi ý Đơn mua hàng (Smart Auto-PO)
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Tự động đề xuất mua theo ngày kế hoạch ({targetDate}) và mức tồn kho tối thiểu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold">
            <Calendar className="w-4 h-4 text-slate-500" />
            <input aria-label="Chọn ngày"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="bg-transparent outline-none"
            />
          </div>

          <button
            type="button"
            onClick={fetchSuggest}
            disabled={loading}
            className="max-md:min-h-11 px-3.5 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold inline-flex items-center gap-2 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Tính lại
          </button>

          <button
            type="button"
            onClick={handleCreatePO}
            disabled={saving || data.length === 0}
            className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg font-bold inline-flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Tạo Đơn Mua Hàng
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white">
            <tr>
              <th className="p-4">Nguyên liệu</th>
              <th className="p-4 text-center">Tồn hiện tại</th>
              <th className="p-4 text-center">Định mức Min</th>
              <th className="p-4 text-center">SL Cần mua</th>
              <th className="p-4 text-right">Đơn giá</th>
              <th className="p-4 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan="6" className="text-center py-8">
                  <Loader2 className="animate-spin mx-auto text-blue-500" />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-8 text-slate-500">
                  Kho đang đủ hàng, không cần mua thêm!
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={row.ingredient_id || idx} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-800">{row.item_name || row.ingredient_name}</td>
                  <td className="p-4 text-center font-bold text-rose-600">
                    {row.stock_qty} {row.unit}
                  </td>
                  <td className="p-4 text-center text-slate-500">{row.min_stock}</td>
                  <td className="p-4 text-center font-black text-blue-600 bg-blue-50/50">
                    {row.suggest_qty}
                  </td>
                  <td className="p-4 text-right">
                    {Number(row.unit_price || 0).toLocaleString('vi-VN')} đ
                  </td>
                  <td className="p-4 text-right font-bold text-slate-800">
                    {Number((row.suggest_qty || 0) * (row.unit_price || 0)).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}