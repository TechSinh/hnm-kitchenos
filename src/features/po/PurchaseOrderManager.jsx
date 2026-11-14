import React, { useState, useEffect, useMemo } from 'react';
import { FileText, Plus, Search, X, Save, Trash2, CheckCircle2, Truck, PackagePlus, Eye, FileCheck, Clock } from 'lucide-react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { calculateMaster02 } from './master02Rules.mjs';
import { assertSupplierPoAllowed, mockSuppliers } from '../supplier-management/supplierMockStore.mjs';
import { assertSupplierPriceWriteAvailable, supplierPriceWriteBlockedMessage } from '../pricing/supplierPriceGuard.mjs';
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
  PENDING: { label: 'Chờ duyệt', color: 'bg-amber-100 text-amber-700', icon: Clock },
  DRAFT: { label: 'Nháp', color: 'bg-slate-100 text-slate-700', icon: FileText },
  SENT: { label: 'Đã gửi NCC', color: 'bg-blue-100 text-blue-700', icon: Truck },
  COMPLETED: { label: 'Đã nhận hàng', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  RECEIVED: { label: 'Đã nhận hàng', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 }, // Tương thích ngược
  REJECTED: { label: 'Đã từ chối', color: 'bg-rose-100 text-rose-700', icon: X },
};
const emptyItem = () => ({ ingredient_id: '', unit_price: '', cleanNormPerServing: '', estimatedServings: '', recoveryRate: '', approvedBufferRate: '0', packageSize: '' });
const mockOrders = [];
const mockDetails = new Map();
const mockIngredients = [{ ingredient_id: 'mock-ingredient', item_name: 'Nguyên liệu mẫu', unit: 'kg', standard_price: 40000 }];

export default function PurchaseOrderManager() {
  const { role } = useAuth();
  const canCreatePo = isMockDataEnabled || ['ADMIN', 'FINANCE'].includes(String(role || '').toUpperCase());
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(null); 
  const [showDetailModal, setShowDetailModal] = useState(null);
  const [showContractManager, setShowContractManager] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contracts, setContracts] = useState([]);
  const [contractsLoading, setContractsLoading] = useState(false);
  const [contractError, setContractError] = useState('');
  const [contractSaving, setContractSaving] = useState(false);
  const [contractIdempotencyKey, setContractIdempotencyKey] = useState(() => crypto.randomUUID());
  const [contractForm, setContractForm] = useState({
    supplier_id: '',
    ingredient_id: '',
    contract_unit_price: '',
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: ''
  });

  // Form Tạo PO State
  const [form, setForm] = useState({
    po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0], notes: '', items: [emptyItem()]
  });
  const [poKey, setPoKey] = useState(() => crypto.randomUUID());

  // Form Nhận Hàng State
  const [receiveItems, setReceiveItems] = useState([]);
  const [detailItems, setDetailItems] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (isMockDataEnabled) {
        setOrders([...mockOrders]); setSuppliers(mockSuppliers); setIngredients(mockIngredients);
        return;
      }

      // 🟢 Đã đổi sang bảng hnm_*
      const [resOrders, resSup, resIng] = await Promise.all([
        supabase.from('hnm_purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('suppliers').select('*').eq('status', 'ACTIVE'),
        supabase.from('hnm_ingredients').select('*').order('item_name')
      ]);
      if (resOrders.error) throw resOrders.error;
      if (resSup.error) throw resSup.error;
      if (resIng.error) throw resIng.error;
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
    return orders.filter(o => (o.po_code || '').toLowerCase().includes((searchTerm || '').toLowerCase()));
  }, [orders, searchTerm]);

  const fetchContracts = async () => {
    setContractsLoading(true);
    setContractError('');
    try {
      const { data, error } = await supabase
        .from('confidential_supplier_contracts')
        .select('contract_id, supplier_id, ingredient_id, contract_unit_price, effective_from, effective_to, is_active')
        .order('effective_from', { ascending: false });
      if (error) throw error;
      setContracts(data || []);
    } catch (err) {
      setContractError(err.message);
      toast.error(`Không thể tải hợp đồng giá: ${err.message}`);
    } finally {
      setContractsLoading(false);
    }
  };

  const openContractManager = () => {
    setShowContractManager(true);
    fetchContracts();
  };

  const updateContractForm = (field, value) => {
    setContractForm(current => ({ ...current, [field]: value }));
    setContractIdempotencyKey(crypto.randomUUID());
  };

  const handleSaveContract = async (e) => {
    e.preventDefault();
    try { await assertSupplierPriceWriteAvailable(supabase); } catch (error) { return toast.error(error.message); }
    if (contractsLoading || contractError) {
      return toast.error('Không thể kiểm tra hợp đồng hiện có; vui lòng tải lại trước khi thêm giá mới.');
    }

    const price = Number(contractForm.contract_unit_price);
    if (!contractForm.supplier_id || !contractForm.ingredient_id) {
      return toast.warning('Vui lòng chọn nhà cung cấp và nguyên liệu.');
    }
    if (!Number.isFinite(price) || price < 0) {
      return toast.warning('Đơn giá hợp đồng phải là số không âm.');
    }
    if (!contractForm.effective_from) {
      return toast.warning('Vui lòng nhập ngày bắt đầu hiệu lực.');
    }
    if (contractForm.effective_to && contractForm.effective_to < contractForm.effective_from) {
      return toast.warning('Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.');
    }

    const overlaps = contracts.some(contract =>
      contract.is_active
      && contract.supplier_id === contractForm.supplier_id
      && contract.ingredient_id === contractForm.ingredient_id
      && contract.effective_from <= (contractForm.effective_to || '9999-12-31')
      && (contract.effective_to || '9999-12-31') >= contractForm.effective_from
    );
    if (overlaps) {
      return toast.error('Đã có hợp đồng đang hiệu lực trùng khoảng ngày cho nhà cung cấp và nguyên liệu này.');
    }

    setContractSaving(true);
    try {
      const { error } = await supabase.rpc('fn_create_supplier_contract', {
        p_supplier_id: contractForm.supplier_id,
        p_ingredient_id: contractForm.ingredient_id,
        p_contract_unit_price: price,
        p_effective_from: contractForm.effective_from,
        p_effective_to: contractForm.effective_to || null,
        p_idempotency_key: contractIdempotencyKey
      });
      if (error) throw error;

      toast.success('Đã lưu giá hợp đồng.');
      setContractIdempotencyKey(crypto.randomUUID());
      setContractForm({
        supplier_id: '',
        ingredient_id: '',
        contract_unit_price: '',
        effective_from: new Date().toISOString().split('T')[0],
        effective_to: ''
      });
      await fetchContracts();
    } catch (err) {
      toast.error(`Không thể lưu giá hợp đồng: ${err.message}`);
    } finally {
      setContractSaving(false);
    }
  };

  // 🟢 HÀM CẬP NHẬT TRẠNG THÁI (DUYỆT / TỪ CHỐI)
  const handleUpdateStatus = async (po_id, status) => {
    if (status === 'REJECTED' && !window.confirm("Bạn có chắc muốn từ chối đơn hàng này?")) return;
    try {
      // Sử dụng client update trực tiếp thay vì RPC để đồng bộ với bảng mới
      const { error } = await supabase.from('hnm_purchase_orders').update({ status }).eq('id', po_id);
      if (error) throw error;
      toast.success(status === 'SENT' ? 'Đã duyệt đơn hàng!' : 'Đã từ chối đơn hàng!');
      fetchData();
    } catch (err) {
      toast.error("Lỗi cập nhật trạng thái: " + err.message);
    }
  };

  // --- XỬ LÝ TẠO PO ---
  const handleAddItem = () => { setForm({ ...form, items: [...form.items, emptyItem()] }); setPoKey(crypto.randomUUID()); };
  const handleRemoveItem = (index) => { setForm({ ...form, items: form.items.filter((_, i) => i !== index) }); setPoKey(crypto.randomUUID()); };
  
  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    if (field === 'ingredient_id') {
      const ing = ingredients.find(i => i.ingredient_id === value);
      if (ing) newItems[index].unit_price = ing.standard_price == null ? '' : String(ing.standard_price);
    }
    setForm({ ...form, items: newItems });
    setPoKey(crypto.randomUUID());
  };

  const formTotal = useMemo(() => {
    try {
      return form.items.reduce((sum, item) => {
        if (item.unit_price === '' || !Number.isFinite(Number(item.unit_price)) || Number(item.unit_price) < 0) throw new Error('Đơn giá không hợp lệ.');
        return sum + calculateMaster02(item) * Number(item.unit_price);
      }, 0);
    } catch { return null; }
  }, [form.items]);

  const handleSavePO = async () => {
    if (!canCreatePo) return toast.error('Chỉ ADMIN hoặc FINANCE được phát hành PO.');
    if (!form.po_code || !form.supplier_id) return toast.warning('Nhập mã PO và chọn NCC!');
    if (form.items.some(i => !i.ingredient_id)) return toast.warning('Nhập đủ thông tin mặt hàng!');
    try {
      form.items.forEach(item => {
        calculateMaster02(item);
        if (item.unit_price === '' || !Number.isFinite(Number(item.unit_price)) || Number(item.unit_price) < 0) throw new Error('Đơn giá không hợp lệ.');
      });
    } catch (error) { toast.error(error.message); return; }

    setSaving(true);
    try {
      if (isMockDataEnabled) {
        assertSupplierPoAllowed(form.supplier_id);
        if (!mockOrders.some(order => order.po_id === poKey)) {
          const details = form.items.map(item => {
            const quantity = calculateMaster02(item);
            return { ...item, quantity, unit: ingredients.find(i => i.ingredient_id === item.ingredient_id)?.unit, total_price: quantity * Number(item.unit_price) };
          });
          mockDetails.set(poKey, details);
          mockOrders.unshift({ ...form, po_id: poKey, status: 'SENT', total_amount: formTotal });
        }
      } else {
        // 🟢 LƯU TRỰC TIẾP VÀO BẢNG HNM_*
        const supplierName = suppliers.find(s => s.supplier_id === form.supplier_id)?.supplier_name || 'N/A';
        
        const { data: po, error: poErr } = await supabase.from('hnm_purchase_orders').insert({
          po_code: form.po_code,
          supplier_name: supplierName,
          total_amount: formTotal,
          status: 'PENDING'
        }).select().single();
        if (poErr) throw poErr;

        const itemsToInsert = form.items.map(item => {
          const qty = calculateMaster02(item);
          return {
            po_id: po.id,
            ingredient_id: item.ingredient_id,
            quantity: qty,
            unit_price: Number(item.unit_price),
            total_price: qty * Number(item.unit_price)
          };
        });
        const { error: itemErr } = await supabase.from('hnm_po_items').insert(itemsToInsert);
        if (itemErr) throw itemErr;
      }

      toast.success('Tạo Đơn mua hàng thành công!');
      setShowCreateModal(false);
      setForm({ po_code: '', supplier_id: '', order_date: new Date().toISOString().split('T')[0], notes: '', items: [emptyItem()] });
      setPoKey(crypto.randomUUID());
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
      // 🟢 TRUY VẤN BẢNG HNM_PO_ITEMS
      const { data: details, error } = isMockDataEnabled ? { data: mockDetails.get(po.id) || [], error: null } : await supabase.from('hnm_po_items').select('*').eq('po_id', po.id);
      if (error) throw error;
      
      const mappedDetails = details.map(d => ({
        ...d,
        name: ingredients.find(i => i.ingredient_id === d.ingredient_id)?.item_name || 'Không xác định',
        unit: ingredients.find(i => i.ingredient_id === d.ingredient_id)?.unit || ''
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
      if (isMockDataEnabled) throw new Error('Mock Data chưa hỗ trợ nhận hàng PO; cần Supabase để nhập kho.');
      // 🟢 TRUY VẤN BẢNG HNM_PO_ITEMS
      const { data: details, error } = await supabase.from('hnm_po_items').select('*').eq('po_id', po.id);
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
          expiry_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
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
        p_po_id: showReceiveModal.id,
        p_received_items: payloadItems,
        p_idempotency_key: `purchase-order-receive:${showReceiveModal.id}`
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
    if (isMockDataEnabled) { toast.error('Mock Data không hỗ trợ xóa PO đã phát hành.'); return; }
    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng ${po_code}? Thao tác này không thể hoàn tác.`)) return;
    try {
      // 🟢 XÓA TRÊN BẢNG HNM_PURCHASE_ORDERS
      const { error } = await supabase.from('hnm_purchase_orders').delete().eq('id', po_id);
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
        {isMockDataEnabled && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">MOCK DATA — PO mẫu chỉ lưu trong bộ nhớ, không gửi NCC hay nhập kho thật.</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={openContractManager} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
              <FileCheck className="w-4 h-4" /> Giá hợp đồng NCC
          </button>
          <button disabled={!canCreatePo} onClick={() => setShowCreateModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 shadow-sm">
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
              // 🟢 Lấy tên nhà cung cấp trực tiếp từ bảng hnm_purchase_orders
              const supplierName = o.supplier_name || 'N/A';
              const st = STATUS[o.status] || STATUS.DRAFT;
              const StIcon = st.icon;
              
              return (
                <tr key={o.id} className="hover:bg-slate-50 transition group">
                  <td className="px-4 py-3 font-bold text-slate-800">{o.po_code || 'N/A'}</td>
                  <td className="px-4 py-3 text-slate-600">{supplierName}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(o.created_at || o.order_date)}</td>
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
                      
                      {(o.status === 'PENDING' || o.status === 'DRAFT') && (
                        <>
                          <button onClick={() => handleUpdateStatus(o.id, 'SENT')} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded text-xs font-bold flex items-center gap-1" title="Duyệt đơn">
                            <CheckCircle2 className="w-3.5 h-3.5"/> Duyệt
                          </button>
                          <button onClick={() => handleUpdateStatus(o.id, 'REJECTED')} className="px-3 py-1.5 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded text-xs font-bold flex items-center gap-1" title="Từ chối đơn">
                            <X className="w-3.5 h-3.5"/> Từ chối
                          </button>
                        </>
                      )}

                      {o.status === 'SENT' && (
                        <>
                          <button onClick={() => handleOpenReceiveModal(o)} className="px-3 py-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded text-xs font-bold flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5"/> Nhận hàng
                          </button>
                          <button onClick={() => handleDeletePO(o.id, o.po_code)} className="p-1.5 text-red-500 hover:text-red-600 hover:bg-red-50 rounded" title="Xóa đơn">
                            <Trash2 className="w-4 h-4"/>
                          </button>
                        </>
                      )}
                      
                      {(o.status === 'COMPLETED' || o.status === 'RECEIVED') && (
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

      {showContractManager && (
        <div className="fixed inset-0 bg-slate-900/70 z-[70] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h2 className="font-bold text-lg">Quản lý giá hợp đồng nhà cung cấp</h2>
                <p className="text-xs text-slate-300 mt-1">Thông tin giá được bảo vệ theo quyền truy cập hợp đồng.</p>
              </div>
              <button onClick={() => setShowContractManager(false)} className="hover:text-red-300" aria-label="Đóng quản lý hợp đồng">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-6">
              <p role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{supplierPriceWriteBlockedMessage}</p>
              <form onSubmit={handleSaveContract} className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 border border-sky-200 bg-sky-50 rounded-lg">
                <label className="text-xs font-semibold text-slate-700">
                  Nhà cung cấp
                  <select required value={contractForm.supplier_id} onChange={e => updateContractForm('supplier_id', e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm">
                    <option value="">-- Chọn nhà cung cấp --</option>
                    {suppliers.map(supplier => <option key={supplier.supplier_id} value={supplier.supplier_id}>{supplier.supplier_name}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Nguyên liệu
                  <select required value={contractForm.ingredient_id} onChange={e => updateContractForm('ingredient_id', e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm">
                    <option value="">-- Chọn nguyên liệu --</option>
                    {ingredients.map(ingredient => <option key={ingredient.ingredient_id} value={ingredient.ingredient_id}>{ingredient.item_name}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Đơn giá hợp đồng (VND)
                  <input required min="0" step="0.01" type="number" value={contractForm.contract_unit_price} onChange={e => updateContractForm('contract_unit_price', e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm" />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Hiệu lực từ
                  <input required type="date" value={contractForm.effective_from} onChange={e => updateContractForm('effective_from', e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm" />
                </label>
                <label className="text-xs font-semibold text-slate-700">
                  Hiệu lực đến
                  <input type="date" min={contractForm.effective_from} value={contractForm.effective_to} onChange={e => updateContractForm('effective_to', e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm" />
                </label>
                <div className="flex items-end">
                  <button type="submit" disabled={contractSaving || contractsLoading || Boolean(contractError)} className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 flex justify-center items-center gap-2">
                    <Save className="w-4 h-4" /> {contractSaving ? 'Đang lưu...' : 'Thêm giá hợp đồng'}
                  </button>
                </div>
              </form>

              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-3 py-2">Nhà cung cấp</th>
                      <th className="px-3 py-2">Nguyên liệu</th>
                      <th className="px-3 py-2 text-right">Đơn giá</th>
                      <th className="px-3 py-2">Thời hạn</th>
                      <th className="px-3 py-2">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {contractsLoading ? (
                      <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-500">Đang tải hợp đồng...</td></tr>
                    ) : contractError ? (
                      <tr><td colSpan="5" className="px-3 py-6 text-center text-red-600">{contractError}</td></tr>
                    ) : contracts.length === 0 ? (
                      <tr><td colSpan="5" className="px-3 py-6 text-center text-slate-500">Chưa có hợp đồng giá.</td></tr>
                    ) : contracts.map(contract => {
                      const supplier = suppliers.find(item => String(item.supplier_id) === String(contract.supplier_id));
                      const ingredient = ingredients.find(item => String(item.ingredient_id) === String(contract.ingredient_id));
                      const isCurrent = contract.is_active
                        && contract.effective_from <= new Date().toISOString().slice(0, 10)
                        && (!contract.effective_to || contract.effective_to >= new Date().toISOString().slice(0, 10));
                      return (
                        <tr key={contract.contract_id}>
                          <td className="px-3 py-2">{supplier?.supplier_name || contract.supplier_id}</td>
                          <td className="px-3 py-2">{ingredient?.item_name || contract.ingredient_id}</td>
                          <td className="px-3 py-2 text-right font-semibold">{formatMoney(contract.contract_unit_price)}</td>
                          <td className="px-3 py-2">{formatDate(contract.effective_from)} – {contract.effective_to ? formatDate(contract.effective_to) : 'Không thời hạn'}</td>
                          <td className="px-3 py-2">{isCurrent ? 'Đang hiệu lực' : contract.is_active ? 'Ngoài thời hạn' : 'Đã ngừng'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-500">Giá hợp đồng đã lưu được giữ nguyên làm lịch sử đối chiếu; hãy tạo kỳ hiệu lực mới thay vì sửa giá của kỳ cũ.</p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT ĐƠN HÀNG */}
      {showDetailModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400"/> Chi tiết: {showDetailModal.po_code || 'N/A'}</h3>
                <p className="text-xs text-slate-400 mt-1">Ngày đặt: {formatDate(showDetailModal.created_at || showDetailModal.order_date)}</p>
              </div>
              <button onClick={() => setShowDetailModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="bg-slate-50 border rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Nhà cung cấp:</span> <span className="font-bold">{showDetailModal.supplier_name || 'N/A'}</span></div>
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

      {/* MODAL TẠO PO */}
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
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-blue-600" value={form.po_code} onChange={e => { setForm({...form, po_code: e.target.value}); setPoKey(crypto.randomUUID()); }} placeholder="VD: PO-231102-01" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Nhà cung cấp <span className="text-red-500">*</span></label>
                  <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.supplier_id} onChange={e => { setForm({...form, supplier_id: e.target.value}); setPoKey(crypto.randomUUID()); }}>
                    <option value="">-- Chọn NCC --</option>
                    {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày đặt</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={form.order_date} onChange={e => { setForm({...form, order_date: e.target.value}); setPoKey(crypto.randomUUID()); }} />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách mặt hàng đặt</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100"><Plus className="w-3.5 h-3.5"/> Thêm dòng</button>
                </div>
                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex flex-wrap gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" value={item.ingredient_id} onChange={e => handleItemChange(idx, 'ingredient_id', e.target.value)}>
                          <option value="">-- Chọn mặt hàng --</option>
                          {ingredients.map(ing => <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name}</option>)}
                        </select>
                      </div>
                      <div className="w-32">
                        <input type="number" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" placeholder="Đơn giá" value={item.unit_price} onChange={e => handleItemChange(idx, 'unit_price', e.target.value)} />
                      </div>
                      <button onClick={() => handleRemoveItem(idx)} disabled={form.items.length === 1} className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"><Trash2 className="w-4 h-4"/></button>
                      <div className="grid w-full grid-cols-2 md:grid-cols-5 gap-2">
                        {[['cleanNormPerServing', 'Định mức sạch / suất'], ['estimatedServings', 'Số suất'], ['recoveryRate', 'Tỷ lệ thu hồi (0–1)'], ['approvedBufferRate', 'Hệ số bù (0,1 = 10%)'], ['packageSize', 'Quy cách đóng gói']].map(([field, label]) => (
                          <label key={field} className="text-xs text-slate-600">{label}
                            <input type="number" step="any" min="0" className="mt-1 w-full rounded border px-2 py-2 text-sm" value={item[field]} onChange={e => handleItemChange(idx, field, e.target.value)} />
                          </label>
                        ))}
                      </div>
                      <p className="w-full text-sm font-semibold">Số lượng PO dự kiến: {(() => { try { return calculateMaster02(item); } catch { return 'Chưa đủ dữ liệu'; } })()}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="text-lg font-black text-blue-600">Tổng: {formTotal === null ? 'Chưa đủ dữ liệu' : formatMoney(formTotal)}</div>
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
              <h3 className="font-bold text-lg flex items-center gap-2"><PackagePlus className="w-5 h-5"/> Nhận Hàng & Nhập Kho: {showReceiveModal.po_code || 'N/A'}</h3>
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