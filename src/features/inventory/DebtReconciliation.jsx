import React, { useState, useEffect } from 'react';
import { Banknote, Loader2, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function DebtReconciliation() {
  const [debts, setDebts] = useState({}); // { 'Supplier A': { po: 100, paid: 50 } }
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ supplier_name: '', amount: '', notes: '' });

  const fetchDebts = async () => {
    setLoading(true);
    // Lấy tổng mua (PO) và tổng đã trả (Payments)
    const [{ data: pos }, { data: pays }] = await Promise.all([
      supabase.from('hnm_purchase_orders').select('supplier_name, total_amount'),
      supabase.from('hnm_supplier_payments').select('supplier_name, amount')
    ]);

    const map = {};
    (pos || []).forEach(p => {
      if (!map[p.supplier_name]) map[p.supplier_name] = { po: 0, paid: 0 };
      map[p.supplier_name].po += Number(p.total_amount);
    });
    (pays || []).forEach(p => {
      if (!map[p.supplier_name]) map[p.supplier_name] = { po: 0, paid: 0 };
      map[p.supplier_name].paid += Number(p.amount);
    });

    setDebts(map);
    setLoading(false);
  };

  useEffect(() => { fetchDebts(); }, []);

  const handlePayment = async () => {
    if (!form.supplier_name || !form.amount) return toast.warning("Nhập đủ NCC và số tiền!");
    setLoading(true);
    try {
      const { error } = await supabase.from('hnm_supplier_payments').insert({
        supplier_name: form.supplier_name, amount: Number(form.amount), notes: form.notes
      });
      if (error) throw error;
      toast.success("Đã ghi nhận thanh toán!");
      setForm({ supplier_name: '', amount: '', notes: '' });
      fetchDebts();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6"><Banknote className="text-emerald-600"/> Đối soát Công nợ Nhà cung cấp</h1>
      
      <div className="bg-white p-6 rounded-xl shadow-sm border mb-6">
        <h2 className="font-bold mb-4">Ghi nhận Thanh toán mới</h2>
        <div className="flex gap-4">
          <select value={form.supplier_name} onChange={e=>setForm({...form, supplier_name: e.target.value})} className="flex-1 p-2 border rounded-lg">
            <option value="">-- Chọn NCC --</option>
            {Object.keys(debts).map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <input type="number" value={form.amount} onChange={e=>setForm({...form, amount: e.target.value})} className="w-48 p-2 border rounded-lg" placeholder="Số tiền (VNĐ)" />
          <button onClick={handlePayment} disabled={loading} className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700">Thanh toán</button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-800 text-white">
            <tr><th className="p-4">Nhà Cung Cấp</th><th className="p-4 text-right">Tổng Tiền Mua (PO)</th><th className="p-4 text-right">Đã Thanh Toán</th><th className="p-4 text-right">Còn Nợ Lại</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? <tr><td colSpan="4" className="text-center py-8"><Loader2 className="animate-spin mx-auto"/></td></tr> :
             Object.keys(debts).length === 0 ? <tr><td colSpan="4" className="text-center py-8 text-slate-500">Chưa có dữ liệu công nợ.</td></tr> :
             Object.entries(debts).map(([name, d]) => {
               const no = d.po - d.paid;
               return (
                 <tr key={name} className="hover:bg-slate-50">
                   <td className="p-4 font-bold text-slate-800">{name}</td>
                   <td className="p-4 text-right">{d.po.toLocaleString('vi-VN')} đ</td>
                   <td className="p-4 text-right text-emerald-600">{d.paid.toLocaleString('vi-VN')} đ</td>
                   <td className={`p-4 text-right font-black ${no > 0 ? 'text-rose-600' : 'text-slate-400'}`}>{no.toLocaleString('vi-VN')} đ</td>
                 </tr>
               );
             })}
          </tbody>
        </table>
      </div>
    </div>
  );
}