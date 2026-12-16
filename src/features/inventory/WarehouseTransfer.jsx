import React, { useState, useEffect, useRef } from 'react';
import { ArrowRightLeft, Loader2, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// 🟢 Danh sách kho mặc định của hệ thống (Luôn hiển thị kể cả khi chưa có hàng)
const DEFAULT_WAREHOUSES = ['Tủ mát', 'Kho khô', 'Tủ đông', 'Kho Bếp', 'Kho Siêu thị'];

export default function WarehouseTransfer() {
  const idemKeyRef = useRef(crypto.randomUUID()); // một khoá cho mỗi lần chuyển; đổi khi thành công
  const [ingredients, setIngredients] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({ ingredient_id: '', from_wh: '', to_wh: '', qty: '', notes: '' });

  useEffect(() => {
    const fetchInfo = async () => {
      setLoading(true);
      try {
        const [resIng, resBatch] = await Promise.all([
          supabase.from('hnm_ingredients').select('ingredient_id, item_name, unit'),
          // Lấy các kho đang có hàng trong thực tế
          supabase.from('hnm_inventory_batches').select('warehouse').gt('qty', 0)
        ]);
        
        setIngredients(resIng.data || []);
        
        // 🟢 Gộp Kho mặc định + Kho thực tế trong DB (loại bỏ trùng lặp)
        const dbWarehouses = [...new Set((resBatch.data || []).map(b => b.warehouse))].filter(Boolean);
        const allWarehouses = [...new Set([...DEFAULT_WAREHOUSES, ...dbWarehouses])].sort();
        setWarehouses(allWarehouses);

      } catch (err) {
        toast.error("Lỗi tải dữ liệu: " + err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, []);

  const handleTransfer = async () => {
    if (!form.ingredient_id || !form.from_wh || !form.to_wh || !form.qty) return toast.warning("Vui lòng nhập đủ thông tin!");
    if (form.from_wh === form.to_wh) return toast.warning("Kho nguồn và kho đích phải khác nhau!");
    if (Number(form.qty) <= 0) return toast.warning("Số lượng phải lớn hơn 0!");

    setSaving(true);
    try {
      const { error } = await supabase.rpc('fn_transfer_stock', {
        p_ingredient_id: form.ingredient_id,
        p_from_wh: form.from_wh,
        p_to_wh: form.to_wh,
        p_qty: Number(form.qty),
        p_notes: form.notes,
        p_idempotency_key: idemKeyRef.current
      });
      if (error) throw error;
      idemKeyRef.current = crypto.randomUUID();
      toast.success("Chuyển kho thành công!");
      setForm({ ...form, qty: '', notes: '' }); // Reset số lượng
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6 text-center"><Loader2 className="animate-spin mx-auto text-blue-600"/></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6">
        <ArrowRightLeft className="text-blue-600"/> Chuyển Kho Nội Bộ
      </h1>
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 max-w-2xl space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Nguyên liệu</label>
          <select aria-label="Nguyên liệu" value={form.ingredient_id} onChange={e=>setForm({...form, ingredient_id: e.target.value})} className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="">-- Chọn NVL --</option>
            {ingredients.map(i => <option key={i.ingredient_id} value={i.ingredient_id}>{i.item_name}</option>)}
          </select>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Từ Kho (Nguồn)</label>
            <select aria-label="Từ Kho (Nguồn)" value={form.from_wh} onChange={e=>setForm({...form, from_wh: e.target.value})} className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">-- Chọn Kho --</option>
              {warehouses.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Đến Kho (Đích)</label>
            <select aria-label="Đến Kho (Đích)" value={form.to_wh} onChange={e=>setForm({...form, to_wh: e.target.value})} className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">-- Chọn Kho --</option>
              {warehouses.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Số lượng chuyển</label>
          <input aria-label="Số lượng chuyển" type="number" min="0.1" step="0.1" value={form.qty} onChange={e=>setForm({...form, qty: e.target.value})} className="w-full mt-1 p-2 border rounded-lg font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nhập số lượng..." />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Ghi chú</label>
          <input aria-label="Ghi chú" type="text" value={form.notes} onChange={e=>setForm({...form, notes: e.target.value})} className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Lý do chuyển..." />
        </div>

        <button onClick={handleTransfer} disabled={saving} className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold flex justify-center items-center gap-2 hover:bg-blue-700 disabled:opacity-50 mt-4 transition">
          {saving ? <Loader2 className="animate-spin w-5 h-5"/> : <Save className="w-5 h-5" />} Xác nhận Chuyển Kho
        </button>
      </div>
    </div>
  );
}