import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, Plus, Search, Eye, X, Save,
  RefreshCw, Trash2, Printer, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';
import { formatDate, formatMoney, INPUT_CLS } from '../../utils/formatters';

const STATUS = {
  DRAFT: { label: 'Nháp', color: 'bg-slate-100 text-slate-700' },
  SENT: { label: 'Đã gửi NCC', color: 'bg-blue-100 text-blue-700' },
  RECEIVED: { label: 'Đã nhận hàng', color: 'bg-emerald-100 text-emerald-700' },
  CANCELLED: { label: 'Đã hủy', color: 'bg-red-100 text-red-700' },
};

export default function PurchaseOrderManager() {
  const { ingredientPrices } = useERP();
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);
  const [poDetails, setPoDetails] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0],
    expected_date: '', notes: '', items: [{ ingredient_key: '', quantity: '', unit: '', unit_price: '' }]
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resOrders, resSup] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('suppliers').select('*')
      ]);
      if (resOrders.error) throw resOrders.error;
      if (resSup.error) throw resSup.error;
      setOrders(resOrders.data || []);
      setSuppliers(resSup.data || []);
    } catch (err) {
      console.error("Lỗi tải dữ liệu PO:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => o.po_code.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [orders, searchTerm]);

  const handleViewDetails = async (po) => {
    setViewOrder(po);
    setLoadingDetails(true);
    try {
      const { data, error } = await supabase.from('purchase_order_details').select('*').eq('po_id', po.po_id);
      if (error) throw error;
      setPoDetails(data || []);
    } catch (err) {
      console.error("Lỗi tải chi tiết PO:", err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleUpdateStatus = async (poId, newStatus) => {
    try {
      const { error } = await supabase.from('purchase_orders').update({ status: newStatus }).eq('po_id', poId);
      if (error) throw error;
      alert('Cập nhật trạng thái thành công!');
      setViewOrder({ ...viewOrder, status: newStatus });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    }
  };

  // Xử lý Form
  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_key: '', quantity: '', unit: '', unit_price: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    if (field === 'ingredient_key') {
      const ing = ingredientPrices[value];
      if (ing) {
        newItems[index].unit = ing.unit;
        newItems[index].unit_price = ing.price.toString();
      }
    }
    setForm({ ...form, items: newItems });
  };

  const formTotal = useMemo(() => {
    return form.items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0);
  }, [form.items]);

  const handleSave = async () => {
    if (!form.po_code || !form.supplier_id) return alert('Vui lòng nhập mã PO và chọn NCC!');
    if (form.items.some(i => !i.ingredient_key || !i.quantity)) return alert('Vui lòng nhập đủ thông tin mặt hàng!');

    setSaving(true);
    try {
      const rpcPayload = {
        p_po_code: form.po_code,
        p_supplier_id: form.supplier_id,
        p_order_date: form.order_date,
        p_expected_date: form.expected_date || null,
        p_notes: form.notes,
        p_total_amount: formTotal,
        p_items: form.items.map(i => ({
          ingredient_key: i.ingredient_key,
          quantity: Number(i.quantity),
          unit: i.unit,
          unit_price: Number(i.unit_price),
          total_price: Number(i.quantity) * Number(i.unit_price)
        }))
      };

      const { error: rpcError } = await supabase.rpc('create_purchase_order_atomic', rpcPayload);

      if (rpcError) {
        console.warn("RPC lỗi, chuyển sang Fallback:", rpcError);
        // Fallback
        const { data: header, error: headerError } = await supabase.from('purchase_orders').insert([{
          po_code: form.po_code, supplier_id: form.supplier_id, order_date: form.order_date, expected_date: form.expected_date || null, notes: form.notes, total_amount: formTotal, status: 'SENT'
        }]).select().single();
        
        if (headerError) throw headerError;

        await supabase.from('purchase_order_details').insert(
          form.items.map(i => ({ po_id: header.po_id, ingredient_key: i.ingredient_key, quantity: Number(i.quantity), unit: i.unit, unit_price: Number(i.unit_price), total_price: Number(i.quantity) * Number(i.unit_price) }))
        );
        
        // Fallback cập nhật công nợ (nếu DB chưa có RPC)
        await supabase.rpc('increment_supplier_debt', { supplier_id: form.supplier_id, amount: formTotal }).catch(() => {});
        alert('Đã tạo đơn hàng (Fallback không qua RPC)!');
      } else {
        alert('Tạo Đơn mua hàng thành công!');
      }

      setShowModal(false);
      setForm({ po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0], expected_date: '', notes: '', items: [{ ingredient_key: '', quantity: '', unit: '', unit_price: '' }] });
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* CSS IN ẤN */}
      <style>{`
        @media print {
          body * { visibility: hidden; background-color: white; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; padding: 0; margin: 0; }
          .no-print { display: none !important; }
          @page { size: A4; margin: 15mm; }
        }
      `}</style>

      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><FileText className="w-7 h-7 text-blue-600" /> Đơn Mua Hàng (PO)</h1>
          <p className="text-slate-500 mt-1 text-sm">Lên đơn đặt hàng trước khi NCC giao tới</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới</button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Tạo Đơn PO</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 no-print">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã PO..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-800 text-white">
            <tr><th className="px-4 py-3 font-semibold">Mã PO</th><th className="px-4 py-3 font-semibold">Nhà cung cấp</th><th className="px-4 py-3 font-semibold">Ngày đặt</th><th className="px-4 py-3 font-semibold text-right">Tổng tiền</th><th className="px-4 py-3 font-semibold text-center">Trạng thái</th><th className="px-4 py-3 font-semibold text-right">Thao tác</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (<tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>) : filteredOrders.map(o => {
              const sup = suppliers.find(s => s.supplier_id === o.supplier_id);
              const st = STATUS[o.status] || STATUS.DRAFT;
              return (
                <tr key={o.po_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-bold text-slate-800">{o.po_code}</td>
                  <td className="px-4 py-3 text-slate-600">{sup?.supplier_name || 'N/A'}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(o.order_date)}</td>
                  <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(o.total_amount)}</td>
                  <td className="px-4 py-3 text-center"><span className={`px-2.5 py-1 rounded-md text-xs font-bold ${st.color}`}>{st.label}</span></td>
                  <td className="px-4 py-3 text-right"><button onClick={() => handleViewDetails(o)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto"><Eye className="w-3.5 h-3.5"/> Xem</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL TẠO PO */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto no-print">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Tạo Đơn Mua Hàng</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã PO <span className="text-red-500">*</span></label><input type="text" className={INPUT_CLS + " font-bold text-blue-600"} value={form.po_code} onChange={e => setForm({...form, po_code: e.target.value})} placeholder="VD: PO-231102-01" /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp <span className="text-red-500">*</span></label><select className={INPUT_CLS} value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}><option value="">-- Chọn NCC --</option>{suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}</select></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày đặt</label><input type="date" className={INPUT_CLS} value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} /></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày dự kiến giao</label><input type="date" className={INPUT_CLS} value={form.expected_date} onChange={e => setForm({...form, expected_date: e.target.value})} /></div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách mặt hàng đặt</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100"><Plus className="w-3.5 h-3.5"/> Thêm dòng</button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select className={INPUT_CLS} value={item.ingredient_key} onChange={e => handleItemChange(idx, 'ingredient_key', e.target.value)}>
                          <option value="">-- Chọn mặt hàng --</option>
                          {Object.entries(ingredientPrices).map(([key, ing]) => <option key={key} value={key}>{ing.name}</option>)}
                        </select>
                      </div>
                      <div className="w-20"><input type="number" className={INPUT_CLS} placeholder="SL" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} /></div>
                      <div className="w-12 pt-2"><span className="text-sm font-bold text-slate-600">{item.unit}</span></div>
                      <div className="w-28"><input type="number" className={INPUT_CLS} placeholder="Đơn giá" value={item.unit_price} onChange={e => handleItemChange(idx, 'unit_price', e.target.value)} /></div>
                      <div className="w-32 pt-2 text-right font-bold text-slate-700 text-sm">{formatMoney(Number(item.quantity) * Number(item.unit_price))}</div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="text-lg font-black text-blue-600">Tổng tiền: {formatMoney(formTotal)}</div>
              <div className="flex gap-2">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">{saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Gửi Đơn PO</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT */}
      {viewOrder && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh] print-area">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white no-print">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> PO: {viewOrder.po_code}</h3>
              <button onClick={() => setViewOrder(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-black uppercase">Đơn Đặt Hàng (PO)</h2>
                <p className="text-slate-500 font-semibold">Mã: {viewOrder.po_code} • Ngày đặt: {formatDate(viewOrder.order_date)}</p>
                <p className="text-slate-600 mt-1">NCC: {suppliers.find(s => s.supplier_id === viewOrder.supplier_id)?.supplier_name}</p>
              </div>
              
              <table className="w-full text-sm border-collapse border border-slate-300">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left font-bold">Mặt hàng</th>
                    <th className="border border-slate-300 px-3 py-2 text-center font-bold">SL</th>
                    <th className="border border-slate-300 px-3 py-2 text-center font-bold">Đơn vị</th>
                    <th className="border border-slate-300 px-3 py-2 text-right font-bold">Đơn giá</th>
                    <th className="border border-slate-300 px-3 py-2 text-right font-bold">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingDetails ? (
                    <tr><td colSpan="5" className="text-center py-4 text-slate-500">Đang tải...</td></tr>
                  ) : poDetails.map(d => (
                    <tr key={d.detail_id}>
                      <td className="border border-slate-300 px-3 py-2 font-medium">{ingredientPrices[d.ingredient_key]?.name || d.ingredient_key}</td>
                      <td className="border border-slate-300 px-3 py-2 text-center font-bold">{d.quantity}</td>
                      <td className="border border-slate-300 px-3 py-2 text-center">{d.unit}</td>
                      <td className="border border-slate-300 px-3 py-2 text-right">{formatMoney(d.unit_price)}</td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-bold">{formatMoney(d.total_price)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50">
                    <td colSpan="4" className="border border-slate-300 px-3 py-2 text-right font-bold">Tổng cộng:</td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-black text-blue-600">{formatMoney(viewOrder.total_amount)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="mt-12 flex justify-between px-10 hidden print:flex">
                <div className="text-center"><p className="font-bold">Người lập phiếu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold">Giám đốc duyệt</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
            
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0 no-print">
              <div className="flex gap-2">
                <select 
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={viewOrder.status} 
                  onChange={(e) => handleUpdateStatus(viewOrder.po_id, e.target.value)}
                >
                  {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4"/> In đơn PO</button>
                <button onClick={() => setViewOrder(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg">Đóng</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}