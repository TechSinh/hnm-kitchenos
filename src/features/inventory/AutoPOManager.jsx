import React, { useState, useEffect } from 'react';
import { ShoppingBag, Loader2, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function AutoPOManager() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSuggest = async () => {
      const { data: suggestions, error } = await supabase.rpc('fn_suggest_auto_po');
      if (!error) setData(suggestions || []);
      setLoading(false);
    };
    fetchSuggest();
  }, []);

  const handleCreatePO = async () => {
    if (data.length === 0) return toast.warning("Không có nguyên liệu nào cần nhập!");
    setSaving(true);
    try {
      const poCode = 'PO-' + new Date().getTime().toString().slice(-6);
      const totalAmount = data.reduce((sum, item) => sum + (item.suggest_qty * item.unit_price), 0);
      
      const { data: po, error: poErr } = await supabase.from('hnm_purchase_orders').insert({
        po_code: poCode, supplier_name: 'Nhà cung cấp tổng hợp', total_amount: totalAmount, status: 'PENDING'
      }).select().single();
      
      if (poErr) throw poErr;

      const itemsToInsert = data.map(i => ({
        po_id: po.id, 
        ingredient_id: i.ingredient_id, 
        quantity: i.suggest_qty, 
        unit_price: i.unit_price, 
        total_price: i.suggest_qty * i.unit_price
      }));
      const { error: itemErr } = await supabase.from('hnm_po_items').insert(itemsToInsert);
      if (itemErr) throw itemErr;

      toast.success(`Đã tạo Đơn mua hàng ${poCode} thành công!`);
    } catch (err) {
      toast.error("Lỗi tạo PO: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShoppingBag className="text-blue-600"/> Gợi ý Đơn mua hàng (Auto PO)
          </h1>
          <p className="text-slate-500 text-sm mt-1">Tự động đề xuất mua dựa trên mức tồn kho tối thiểu</p>
        </div>
        <button 
          onClick={handleCreatePO} 
          disabled={saving || data.length === 0} 
          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Tạo Đơn Mua Hàng
        </button>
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
              <tr><td colSpan="6" className="text-center py-8"><Loader2 className="animate-spin mx-auto text-blue-500"/></td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500">Kho đang đủ hàng, không cần mua thêm!</td></tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-800">{row.item_name}</td>
                  <td className="p-4 text-center font-bold text-rose-600">{row.stock_qty} {row.unit}</td>
                  <td className="p-4 text-center text-slate-500">{row.min_stock}</td>
                  <td className="p-4 text-center font-black text-blue-600 bg-blue-50/50">{row.suggest_qty}</td>
                  <td className="p-4 text-right">{Number(row.unit_price).toLocaleString('vi-VN')} đ</td>
                  <td className="p-4 text-right font-bold text-slate-800">{Number(row.suggest_qty * row.unit_price).toLocaleString('vi-VN')} đ</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}