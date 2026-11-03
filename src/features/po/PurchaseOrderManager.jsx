import React, { useState, useEffect, useMemo } from 'react';
import { FileText, Plus, Search, X, Save, Trash2, CheckCircle2, Truck, PackagePlus, Eye, Clock, AlertCircle, FileCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { vi } from 'date-fns/locale';
import { registerLocale } from 'react-datepicker';

registerLocale('vi', vi);

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const STATUS = {
  DRAFT: { label: 'Nháp', color: 'bg-slate-100 text-slate-700', icon: FileText },
  SENT: { label: 'Đã gửi NCC', color: 'bg-blue-100 text-blue-700', icon: Truck },
  RECEIVED: { label: 'Đã nhận hàng', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
};

export default function PurchaseOrderManager() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(null); 
  const [showDetailModal, setShowDetailModal] = useState(null); // State cho Modal xem chi tiết
  const [saving, setSaving] = useState(false);

  // Form Tạo PO State
  const [form, setForm] = useState({
    po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0], notes: '', items: [{ ingredient_id: '', quantity: '', unit_price: '' }]
  });

  // Form Nhận Hàng State
  const [receiveItems, setReceiveItems] = useState([]);
  const [detailItems, setDetailItems] = useState([]); // State cho Chi tiết xem

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resOrders, resSup, resIng] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('suppliers').select('*').eq('status', 'ACTIVE'),
        supabase.from('ingredients').select('*').order('item_name')
      ]);
      setOrders(resOrders.data || []);
      setSuppliers(resSup.data || []);
      setIngredients(resIng.data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => o.po_code.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [orders, searchTerm]);

  // --- XỬ LÝ TẠO PO ---
  const handleAddItem = () => setForm({ ...form, items: [...form.items, { ingredient_id: '', quantity: '', unit_price: '' }] });
  const handleRemoveItem = (index) => setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    if (field === 'ingredient_id') {
      const ing = ingredients.find(i => i.ingredient_id === value);
      if (ing) newItems[index].unit_price = ing.standard_price.toString();
    }
    setForm({ ...form, items: newItems });
  };

  const formTotal = useMemo(() => form.items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unit_price)), 0), [form.items]);

  const handleSavePO = async () => {
    if (!form.po_code || !form.supplier_id) return toast.warning('Nhập mã PO và chọn NCC!');
    if (form.items.some(i => !i.ingredient_id || !i.quantity)) return toast.warning('Nhập đủ thông tin mặt hàng!');

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: header, error: headerError } = await supabase.from('purchase_orders').insert([{
        po_code: form.po_code,
        supplier_id: form.supplier_id,
        order_date: form.order_date,
        notes: form.notes,
        total_amount: formTotal,
        status: 'SENT'
      }]).select().single();

      if (headerError) throw headerError;

      // 2. Lưu Details
      const details = form.items.map(item => ({
        po_id: header.po_id,
        ingredient_id: item.ingredient_id,
        quantity: Number(item.quantity),
        unit: ingredients.find(i => i.ingredient_id === item.ingredient_id)?.unit || '',
        unit_price: Number(item.unit_price),
        total_price: Number(item.quantity) * Number(item.unit_price)
      }));
      
      const { error: detailError } = await supabase.from('purchase_order_details').insert(details);
      if (detailError) throw detailError;

      toast.success('Tạo Đơn mua hàng thành công!');
      setShowCreateModal(false);
      setForm({ po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0], notes: '', items: [{ ingredient_id: '', quantity: '', unit_price: '' }] });
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // --- XỬ LÝ XEM CHI TIẾT ---
  const handleViewDetails = async (po) => {
    try {
      const { data: details, error } = await supabase.from('purchase_order_details').select('*').eq('po_id', po.po_id);
      if (error) throw error;
      
      // Map dữ liệu để lấy tên nguyên liệu
      const mappedDetails = details.map(d => ({
        ...d,
        name: ingredients.find(i => i.ingredient_id === d.ingredient_id)?.item_name || 'Không xác định'
      }));
      
      setDetailItems(mappedDetails);
      setShowDetailModal(po);
    } catch (err) {
      toast.error("Lỗi tải chi tiết: " + err.message);
    }
  };

  // --- XỬ LÝ NHẬN HÀNG ---
  const handleOpenReceiveModal = async (po) => {
    try {
      const { data: details, error } = await supabase.from('purchase_order_details').select('*').eq('po_id', po.po_id);
      if (error) throw error;
      
      if (!details || details.length === 0) {
        return toast.error("Đơn hàng này chưa có chi tiết mặt hàng! Vui lòng xóa và tạo lại đơn mới.");
      }
      
      const initialReceive = details.map(d => {
        const ing = ingredients.find(i => i.ingredient_id === d.ingredient_id);
        return {
          ingredient_id: d.ingredient_id,
          name: ing ? ing.item_name : 'Không xác định',
          unit: ing ? ing.unit : '',
          qty: d.quantity,
          unit_price: d.unit_price,
          batch_code: `LOT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random()*100)}`,
          expiry_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // Mặc định 30 ngày
        };
      });
      
      setReceiveItems(initialReceive);
      setShowReceiveModal(po);
    } catch (err) {
      toast.error("Lỗi tải chi tiết PO: " + err.message);
    }
  };

  const handleConfirmReceive = async () => {
    if (receiveItems.some(i => !i.batch_code || !i.expiry_date)) return toast.warning('Vui lòng nhập Mã Lô và Hạn sử dụng!');
    
    setSaving(true);
    try {
      const payloadItems = receiveItems.map(i => ({
        ingredient_id: i.ingredient_id,
        qty: Number(i.qty),
        batch_code: i.batch_code,
        expiry_date: i.expiry_date instanceof Date ? i.expiry_date.toISOString().split('T')[0] : i.expiry_date
      }));

      const { error } = await supabase.rpc('fn_receive_purchase_order', {
        p_po_id: showReceiveModal.po_id,
        p_received_items: payloadItems
      });

      if (error) throw error;

      toast.success('Đã nhận hàng! Tự động cộng tồn kho & tạo Lô thành công.');
      setShowReceiveModal(null);
      fetchData();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // --- XỬ LÝ XÓA ĐƠN HÀNG ---
  const handleDeletePO = async (po_id, po_code) => {
    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng ${po_code}? Thao tác này không thể hoàn tác.`)) return;
    try {
      const { error } = await supabase.from('purchase_orders').delete().eq('po_id', po_id);
      if (error) throw error;
      toast.success('Đã xóa đơn hàng thành công!');
      fetchData();
    } catch (err) {
      toast.error("Lỗi khi xóa: " + err.message);
    }
  };


  return (
    <div className="max-w-6xl mx-auto space-y-6 font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><FileText className="w-7 h-7 text-blue-600" /> Đơn Mua Hàng (PO)</h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý đặt hàng và tự động nhập kho khi hàng về.</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
          <Plus className="w-4 h-4" /> Tạo Đơn PO
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Tìm mã PO..." className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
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
            {loading ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải...</td></tr>
            ) : filteredOrders.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500 italic">Chưa có đơn hàng nào.</td></tr>
            ) : filteredOrders.map(o => {
              const sup = suppliers.find(s => s.supplier_id === o.supplier_id);
              const st = STATUS[o.status] || STATUS.DRAFT;
              const StIcon = st.icon;
              
              return (
                <tr key={o.po_id} className="hover:bg-slate-50 transition group">
                  <td className="px-4 py-3 font-bold text-slate-800">{o.po_code}</td>
                  <td className="px-4 py-3 text-slate-600">{sup?.supplier_name || 'N/A'}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(o.order_date)}</td>
                  <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(o.total_amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${st.color}`}>
                      <StIcon size={14} /> {st.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition">
                      <button onClick={() => handleViewDetails(o)} className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded" title="Xem chi tiết">
                        <Eye className="w-4 h-4"/>
                      </button>
                      
                      {o.status === 'SENT' && (
                        <>
                          <button onClick={() => handleOpenReceiveModal(o)} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded text-xs font-bold flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5"/> Nhận hàng
                          </button>
                          <button onClick={() => handleDeletePO(o.po_id, o.po_code)} className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded" title="Xóa đơn">
                            <Trash2 className="w-4 h-4"/>
                          </button>
                        </>
                      )}
                      
                      {o.status === 'RECEIVED' && (
                         <span className="text-xs text-emerald-600 font-bold flex items-center justify-end gap-1 px-2"><CheckCircle2 className="w-3.5 h-3.5"/> Đã nhập kho</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL XEM CHI TIẾT ĐƠN HÀNG */}
      {showDetailModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Chi tiết: {showDetailModal.po_code}</h3>
                <p className="text-xs text-slate-400 mt-1">Ngày đặt: {formatDate(showDetailModal.order_date)}</p>
              </div>
              <button onClick={() => setShowDetailModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="bg-slate-50 border rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Nhà cung cấp:</span> <span className="font-bold">{suppliers.find(s => s.supplier_id === showDetailModal.supplier_id)?.supplier_name}</span></div>
                <div className="text-right"><span className="text-slate-500">Tổng cộng:</span> <span className="font-bold text-blue-600">{formatMoney(showDetailModal.total_amount)}</span></div>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Mặt hàng</th>
                    <th className="px-3 py-2 text-center">SL Đặt</th>
                    <th className="px-3 py-2 text-right">Đơn giá</th>
                    <th className="px-3 py-2 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {detailItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-bold text-slate-800">{item.name} <span className="text-xs text-slate-400 font-normal">({item.unit})</span></td>
                      <td className="px-3 py-2 text-center font-bold">{item.quantity}</td>
                      <td className="px-3 py-2 text-right">{formatMoney(item.unit_price)}</td>
                      <td className="px-3 py-2 text-right font-bold text-rose-600">{formatMoney(item.total_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setShowDetailModal(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠO PO (Giữ nguyên chức năng, thêm nút Hủy) */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Tạo Đơn Mua Hàng</h3>
              <button onClick={() => setShowCreateModal(false)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                        <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={item.ingredient_id} onChange={e => handleItemChange(idx, 'ingredient_id', e.target.value)}>
                          <option value="">-- Chọn mặt hàng --</option>
                          {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name}</option>)}
                        </select>
                      </div>
                      <div className="w-24">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="SL" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} />
                      </div>
                      <div className="w-32">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Đơn giá" value={item.unit_price} onChange={e => handleItemChange(idx, 'unit_price', e.target.value)} />
                      </div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="text-lg font-black text-blue-600">Tổng: {formatMoney(formTotal)}</div>
              <div className="flex gap-2">
                <button onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
                <button onClick={handleSavePO} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2">
                  {saving ? 'Đang lưu...' : <><Save className="w-4 h-4"/> Gửi Đơn PO</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NHẬN HÀNG */}
      {showReceiveModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-emerald-600 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><PackagePlus className="w-5 h-5"/> Nhận Hàng & Nhập Kho: {showReceiveModal.po_code}</h3>
              <button onClick={() => setShowReceiveModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <p className="text-sm text-slate-600">Vui lòng khai báo <strong>Mã Lô</strong> và <strong>Hạn sử dụng</strong> cho từng mặt hàng thực nhận. Hệ thống sẽ tự động cộng tồn kho.</p>
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left">Mặt hàng</th>
                    <th className="px-3 py-2 text-center w-24">SL Nhận</th>
                    <th className="px-3 py-2 text-left w-40">Mã Lô</th>
                    <th className="px-3 py-2 text-center w-48">Hạn sử dụng</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {receiveItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-bold">{item.name} <span className="text-xs text-slate-400 font-normal">({item.unit})</span></td>
                      <td className="px-3 py-2 text-center">
                        <input type="number" className="w-full px-2 py-1 border rounded text-center font-bold text-emerald-600" value={item.qty} onChange={e => {
                          const newItems = [...receiveItems];
                          newItems[idx].qty = e.target.value;
                          setReceiveItems(newItems);
                        }} />
                      </td>
                      <td className="px-3 py-2">
                        <input type="text" className="w-full px-2 py-1 border rounded font-mono text-xs" value={item.batch_code} onChange={e => {
                          const newItems = [...receiveItems];
                          newItems[idx].batch_code = e.target.value;
                          setReceiveItems(newItems);
                        }} />
                      </td>
                      <td className="px-3 py-2">
                        <DatePicker 
                          selected={item.expiry_date} 
                          onChange={(date) => {
                            const newItems = [...receiveItems];
                            newItems[idx].expiry_date = date;
                            setReceiveItems(newItems);
                          }} 
                          dateFormat="dd/MM/yyyy" locale="vi" className="w-full px-2 py-1 border rounded text-sm text-center" 
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button onClick={() => setShowReceiveModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleConfirmReceive} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2">
                {saving ? 'Đang xử lý...' : <><CheckCircle2 className="w-4 h-4"/> Xác nhận Nhập Kho</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}