import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, Plus, Search, Eye, X, Save,
  RefreshCw, Trash2, Truck, CheckCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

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

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form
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
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => o.po_code.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [orders, searchTerm]);

  // Xử lý Form
  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_key: '', quantity: '', unit: '', unit_price: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    
    // Tự động điền đơn vị và giá hiện tại khi chọn nguyên liệu
    if (field === 'ingredient_key') {
      const ing = ingredientPrices[value];
      if (ing) {
        newItems[index].unit = ing.unit;
        newItems[index].unit_price = ing.price.toString();
      }
    }
    setForm({ ...form, items: newItems });
  };

  // Tính tổng tiền Form
  const formTotal = useMemo(() => {
    return form.items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0);
  }, [form.items]);

  const handleSave = async () => {
    if (!form.po_code || !form.supplier_id) return alert('Vui lòng nhập mã PO và chọn NCC!');
    if (form.items.some(i => !i.ingredient_key || !i.quantity)) return alert('Vui lòng nhập đủ thông tin mặt hàng!');

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: header, error: headerError } = await supabase
        .from('purchase_orders')
        .insert([{
          po_code: form.po_code,
          supplier_id: form.supplier_id,
          order_date: form.order_date,
          expected_date: form.expected_date || null,
          notes: form.notes,
          total_amount: formTotal,
          status: 'SENT'
        }])
        .select()
        .single();
      
      if (headerError) throw headerError;

      // 2. Lưu Details
      const details = form.items.map(item => ({
        po_id: header.po_id,
        ingredient_key: item.ingredient_key,
        quantity: Number(item.quantity),
        unit: item.unit,
        unit_price: Number(item.unit_price),
        total_price: Number(item.quantity) * Number(item.unit_price)
      }));

      const { error: detailError } = await supabase.from('purchase_order_details').insert(details);
      if (detailError) throw detailError;

      alert('Tạo Đơn mua hàng thành công!');
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileText className="w-7 h-7 text-blue-600" /> Đơn Mua Hàng (PO)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Lên đơn đặt hàng trước khi NCC giao tới</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Đơn PO
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã PO..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã PO</th>
                <th className="px-4 py-3 font-semibold">Nhà cung cấp</th>
                <th className="px-4 py-3 font-semibold">Ngày đặt</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng tiền</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map(o => {
                const sup = suppliers.find(s => s.supplier_id === o.supplier_id);
                const st = STATUS[o.status] || STATUS.DRAFT;
                return (
                  <tr key={o.po_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{o.po_code}</td>
                    <td className="px-4 py-3 text-slate-600">{sup?.supplier_name || 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(o.order_date)}</td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(o.total_amount)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${st.color}`}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setViewOrder(o)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                        <Eye className="w-3.5 h-3.5"/> Xem
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PO */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Tạo Đơn Mua Hàng</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã PO <span className="text-red-500">*</span></label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-blue-600" value={form.po_code} onChange={e => setForm({...form, po_code: e.target.value})} placeholder="VD: PO-231102-01" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp <span className="text-red-500">*</span></label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.supplier_id} onChange={e => setForm({...form, supplier_id: e.target.value})}>
                    <option value="">-- Chọn NCC --</option>
                    {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày đặt</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày dự kiến giao</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.expected_date} onChange={e => setForm({...form, expected_date: e.target.value})} />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách mặt hàng đặt</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100">
                    <Plus className="w-3.5 h-3.5"/> Thêm dòng
                  </button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={item.ingredient_key} onChange={e => handleItemChange(idx, 'ingredient_key', e.target.value)}>
                          <option value="">-- Chọn mặt hàng --</option>
                          {Object.entries(ingredientPrices).map(([key, ing]) => (
                            <option key={key} value={key}>{ing.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="SL" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} />
                      </div>
                      <div className="w-16 pt-2"><span className="text-sm font-bold text-slate-600">{item.unit}</span></div>
                      <div className="w-32">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Đơn giá" value={item.unit_price} onChange={e => handleItemChange(idx, 'unit_price', e.target.value)} />
                      </div>
                      <div className="w-32 pt-2 text-right font-bold text-slate-700 text-sm">
                        {formatMoney(Number(item.quantity) * Number(item.unit_price))}
                      </div>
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
                <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Gửi Đơn PO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT (Rút gọn) */}
      {viewOrder && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> PO: {viewOrder.po_code}</h3>
              <button onClick={() => setViewOrder(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">NCC:</span> <span className="font-bold">{suppliers.find(s => s.supplier_id === viewOrder.supplier_id)?.supplier_name}</span></div>
                <div><span className="text-slate-500">Ngày đặt:</span> <span className="font-bold">{formatDate(viewOrder.order_date)}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Tổng tiền:</span> <span className="font-bold text-blue-600">{formatMoney(viewOrder.total_amount)}</span></div>
              </div>
              <p className="text-center text-slate-500 italic text-sm mt-4">Chi tiết mặt hàng sẽ được hiển thị tại đây.</p>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button onClick={() => setViewOrder(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}