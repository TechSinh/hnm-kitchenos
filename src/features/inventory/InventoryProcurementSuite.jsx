import React, { useState, useEffect, useMemo } from 'react';
import { Box, Search, Plus, Scale, Loader2, ArrowRight, Printer, Tag, AlertTriangle, Pencil, Save, X, FileText } from 'lucide-react'; // 🟢 Thêm FileText
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';

// 🟢 IMPORT BỘ 3 COMPONENTS VÀ ERROR BOUNDARY
import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });

const EMPTY_ING_FORM = {
  ingredient_id: '',
  item_name: '',
  specification: '',
  unit: '',
  category_large: '',
  category_small: '',
  storage_type: 'Kho khô',
  initial_stock: 0,
  stock_quantity: 0,
  standard_price: 0,
  recovery_rate: 100,
  waste_rate: 0,
};

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('INVENTORY'); // INVENTORY | PROCUREMENT
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null); // 🟢 Thêm state lỗi

  const [pos, setPos] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [batches, setBatches] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [isIngModalOpen, setIsIngModalOpen] = useState(false);
  const [editingIng, setEditingIng] = useState(null);
  const [ingForm, setIngForm] = useState(EMPTY_ING_FORM);
  const [savingIng, setSavingIng] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const [resPos, resIng, resBatches] = await Promise.all([
        supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name'),
        loadCompletePages(
          (from, to) => supabase.from('inventory_batches')
            .select('id,name,batch_code,warehouse,qty,unit,expiry_date', { count: 'exact' })
            .gt('qty', 0).order('id').range(from, to),
          batch => batch.id
        )
      ]);
      
      if (resPos.error) throw resPos.error;
      if (resIng.error) throw resIng.error;
      
      setPos(resPos.data || []);
      setIngredients(resIng.data || []);
      setBatches(resBatches);
    } catch (err) {
      setFetchError(err.message);
      // Reset data nếu có lỗi để tránh hiển thị dữ liệu cũ
      setPos([]);
      setIngredients([]);
      setBatches([]);
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchData(); }, []);

  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length;
    const totalInvValue = ingredients.reduce((sum, item) => sum + ((item.stock_quantity || 0) * item.standard_price), 0);
    const danger = ingredients.filter(i => (i.stock_quantity || 0) < 10).length;
    return { pendingValue, totalInvValue, danger };
  }, [pos, ingredients]);

  const filteredIngredients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter(i =>
      String(i.item_name || '').toLowerCase().includes(q) ||
      String(i.ingredient_id || '').toLowerCase().includes(q) ||
      String(i.category_large || '').toLowerCase().includes(q) ||
      String(i.category_small || '').toLowerCase().includes(q)
    );
  }, [ingredients, searchTerm]);

  const handlePrintBatch = batch => {
    try {
      printThermalLabel('TEM LÔ NGUYÊN LIỆU',
        [['Nguyên liệu', batch.name], ['Mã lô', batch.batch_code], ['Kho', batch.warehouse], ['HSD', batch.expiry_date]],
        batch.id);
    } catch (error) { toast.error(`Không mở được cửa sổ in: ${error.message}`); }
  };

  const openCreateIng = () => {
    setEditingIng(null);
    setIngForm({ ...EMPTY_ING_FORM });
    setIsIngModalOpen(true);
  };

  const openEditIng = (ing) => {
    setEditingIng(ing);
    setIngForm({
      ingredient_id: ing.ingredient_id || '',
      item_name: ing.item_name || ing.ingredient_name || '',
      specification: ing.specification || '',
      unit: ing.unit || ing.unit_of_measure || '',
      category_large: ing.category_large || '',
      category_small: ing.category_small || '',
      storage_type: ing.storage_type || 'Kho khô',
      initial_stock: ing.initial_stock ?? 0,
      stock_quantity: ing.stock_quantity ?? 0,
      standard_price: ing.standard_price ?? 0,
      recovery_rate: ing.recovery_rate ?? 100,
      waste_rate: ing.waste_rate ?? 0,
    });
    setIsIngModalOpen(true);
  };

  const handleSaveIng = async (e) => {
    e.preventDefault();
    if (!ingForm.ingredient_id.trim() || !ingForm.item_name.trim() || !ingForm.unit.trim()) {
      toast.error('Vui lòng nhập Mã NVL, Tên NVL và Đơn vị tính');
      return;
    }
    setSavingIng(true);
    
    const payload = {
      ingredient_id: ingForm.ingredient_id.trim(),
      item_name: ingForm.item_name.trim(),
      specification: ingForm.specification.trim() || null,
      unit: ingForm.unit.trim(),
      category_large: ingForm.category_large.trim() || null,
      category_small: ingForm.category_small.trim() || null,
      storage_type: ingForm.storage_type,
      initial_stock: Number(ingForm.initial_stock) || 0,
      stock_quantity: Number(ingForm.stock_quantity) || 0,
      standard_price: Number(ingForm.standard_price) || 0,
      recovery_rate: Number(ingForm.recovery_rate) || 0,
      waste_rate: Number(ingForm.waste_rate) || 0,
    };

    const { error } = editingIng
      ? await supabase.from('ingredients').update(payload).eq('ingredient_id', editingIng.ingredient_id)
      : await supabase.from('ingredients').insert([payload]);

    setSavingIng(false);
    if (error) {
      toast.error('Lỗi lưu NVL: ' + error.message);
      return;
    }
    toast.success(editingIng ? 'Đã cập nhật NVL' : 'Đã thêm NVL mới');
    setIsIngModalOpen(false);
    setEditingIng(null);
    setIngForm({ ...EMPTY_ING_FORM });
    fetchData();
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Box className="w-7 h-7 text-blue-600" /> Quản trị Kho
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Giám sát giá trị kho, đơn mua hàng và số lượng tồn thực tế</p>
          </div>
          <div className="flex gap-2">
            <Link to="/import" className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 shadow-sm">
              <Plus size={16}/> Nhập Kho
            </Link>
            <Link to="/export" className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-slate-900 shadow-sm">
              <ArrowRight size={16}/> Xuất Kho
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><Scale size={14}/> Tổng giá trị tồn kho</span>
            <div className="text-2xl font-bold text-blue-600 mt-2">{formatMoney(kpis.totalInvValue)}</div>
          </div>
          <div className="bg-amber-50 rounded-xl border border-amber-200 p-5 shadow-sm">
            <span className="text-xs font-bold text-amber-700 uppercase flex items-center gap-1"><Box size={14}/> PO chờ kiểm định</span>
            <div className="text-2xl font-bold text-amber-700 mt-2">{kpis.pendingValue} <span className="text-sm font-normal">đơn</span></div>
          </div>
          <div className="bg-red-50 rounded-xl border border-red-200 p-5 shadow-sm">
            <span className="text-xs font-bold text-red-700 uppercase flex items-center gap-1"><AlertTriangle size={14}/> NVL sắp hết (Tồn &lt; 10)</span>
            <div className="text-2xl font-bold text-red-700 mt-2">{kpis.danger} <span className="text-sm font-normal">mặt hàng</span></div>
          </div>
        </div>

        <div className="flex border-b border-slate-200 mb-6">
          <button onClick={() => setActiveTab('INVENTORY')} className={`px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'INVENTORY' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Tồn kho Thực tế</button>
          <button onClick={() => setActiveTab('PROCUREMENT')} className={`px-6 py-3 font-bold text-sm border-b-2 ${activeTab === 'PROCUREMENT' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Đơn mua hàng (PO)</button>
        </div>

        {activeTab === 'INVENTORY' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fadeIn">
            <div className="xl:col-span-2 space-y-4">
              <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                <div className="p-4 border-b bg-slate-50 flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-3">
                    <h2 className="font-bold text-slate-800">Danh mục Nguyên vật liệu</h2>
                    <button onClick={openCreateIng} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-700 shadow-sm transition">
                      <Plus size={14}/> Thêm NVL
                    </button>
                  </div>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="text" placeholder="Tìm NVL / nhóm / mã..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                </div>
                <div className="overflow-x-auto max-h-[600px]">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-600 sticky top-0">
                      <tr>
                        <th className="p-3">Tên NVL / Quy cách</th>
                        <th className="p-3">Nhóm</th>
                        <th className="p-3">Kho</th>
                        <th className="p-3 text-right">Giá nhập</th>
                        <th className="p-3 text-right">Tồn TT</th>
                        <th className="p-3 text-center">Sửa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fetchError ? (
                        <tr>
                          <td colSpan="6" className="p-4">
                            <ErrorState title="Không thể tải danh mục NVL" message={fetchError} onRetry={fetchData} />
                          </td>
                        </tr>
                      ) : loading ? (
                        <tr>
                          <td colSpan="6" className="p-4">
                            <LoadingState rows={5} variant="row" label="Đang tải danh mục NVL..." />
                          </td>
                        </tr>
                      ) : filteredIngredients.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-12">
                            <EmptyState icon={Box} title="Chưa có nguyên vật liệu" description={searchTerm ? "Không tìm thấy NVL phù hợp với từ khóa." : "Bấm 'Thêm NVL' để bắt đầu tạo danh mục kho."} />
                          </td>
                        </tr>
                      ) : filteredIngredients.map(i => (
                        <tr key={i.ingredient_id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3">
                            <p className="font-bold text-slate-800">{i.item_name}</p>
                            <p className="text-xs text-slate-500">{i.specification || '—'}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{i.ingredient_id}</p>
                          </td>
                          <td className="p-3 text-xs text-slate-600">
                            {i.category_large || '—'}{i.category_small ? ` / ${i.category_small}` : ''}
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                              i.storage_type === 'Tủ mát' ? 'bg-sky-100 text-sky-700' :
                              i.storage_type === 'Tủ đông' ? 'bg-indigo-100 text-indigo-700' :
                              'bg-slate-100 text-slate-600'
                            }`}>
                              {i.storage_type || 'Kho khô'}
                            </span>
                          </td>
                          <td className="p-3 text-right text-slate-600">{formatMoney(i.standard_price)}</td>
                          <td className="p-3 text-right">
                            <span className={`px-2 py-1 rounded font-bold ${(i.stock_quantity || 0) < 10 ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                              {formatNum(i.stock_quantity)} {i.unit}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button onClick={() => openEditIng(i)} className="p-1.5 text-amber-500 hover:bg-amber-50 rounded" title="Sửa NVL"><Pencil size={16}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="xl:col-span-1">
              <div className="bg-white rounded-xl border shadow-sm p-4">
                <h2 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Tag size={18} className="text-blue-600"/> In tem Lô đang tồn</h2>
                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {fetchError ? (
                    <p className="text-sm text-red-500 p-2">Không thể tải danh sách lô do lỗi kết nối.</p>
                  ) : loading ? (
                    <LoadingState variant="row" rows={4} />
                  ) : batches.length === 0 ? (
                    <div className="py-8 text-center">
                      <p className="text-sm text-slate-500">Không có lô còn tồn.</p>
                    </div>
                  ) : batches.map(batch => (
                    <div key={batch.id} className="flex justify-between items-center p-2 rounded border border-slate-100 bg-slate-50 text-sm hover:border-blue-300 transition-colors">
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-800 truncate">{batch.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{batch.batch_code} · {batch.warehouse}</p>
                      </div>
                      <button onClick={() => handlePrintBatch(batch)} className="p-1.5 bg-white border rounded text-slate-600 hover:text-blue-600 shadow-sm transition"><Printer size={16} /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'PROCUREMENT' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden animate-fadeIn">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 border-b text-slate-600">
                <tr>
                  <th className="p-3">Mã PO</th>
                  <th className="p-3">Ngày tạo</th>
                  <th className="p-3 text-center">Trạng thái</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {fetchError ? (
                  <tr>
                    <td colSpan="4" className="p-4">
                      <ErrorState title="Không thể tải danh sách PO" message={fetchError} onRetry={fetchData} />
                    </td>
                  </tr>
                ) : loading ? (
                  <tr>
                    <td colSpan="4" className="p-4">
                      <LoadingState rows={5} variant="row" label="Đang tải danh sách PO..." />
                    </td>
                  </tr>
                ) : pos.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="p-12">
                      <EmptyState icon={FileText} title="Chưa có đơn mua hàng" description="Hiện chưa có PO nào trong hệ thống." />
                    </td>
                  </tr>
                ) : pos.map(p => (
                  <tr key={p.po_id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-bold text-slate-800">{p.po_id}</td>
                    <td className="p-3 text-slate-500">{p.order_date ? new Date(p.order_date).toLocaleDateString('vi-VN') : '-'}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {p.status === 'PENDING_RECEIPT' ? 'Chờ nhận' : 'Đã nhận'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <Link to="/po" className="px-3 py-1 bg-slate-100 rounded text-xs font-bold hover:bg-slate-200 transition">Xem chi tiết</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isIngModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-3xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[92vh] animate-fadeIn">
              <div className="flex justify-between items-center p-4 border-b bg-slate-50">
                <h3 className="text-lg font-bold text-slate-800">{editingIng ? 'Sửa Nguyên Vật Liệu' : 'Thêm Nguyên Vật Liệu Mới (V4)'}</h3>
                <button onClick={() => { setIsIngModalOpen(false); setEditingIng(null); }} className="text-slate-500 hover:text-red-500 transition"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveIng} className="p-5 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Mã NVL (*)</label>
                    <input required disabled={!!editingIng} value={ingForm.ingredient_id} onChange={e => setIngForm({ ...ingForm, ingredient_id: e.target.value })} placeholder="VD: NL_TEST_01" className="w-full border rounded-lg p-2 text-sm font-mono disabled:bg-slate-100 disabled:text-slate-500 outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tên NVL (*)</label>
                    <input required value={ingForm.item_name} onChange={e => setIngForm({ ...ingForm, item_name: e.target.value })} placeholder="VD: Thịt heo ba chỉ" className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Quy cách</label>
                    <input value={ingForm.specification} onChange={e => setIngForm({ ...ingForm, specification: e.target.value })} placeholder="VD: Tươi sống, miếng 2-3kg" className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Nhóm lớn</label>
                    <input value={ingForm.category_large} onChange={e => setIngForm({ ...ingForm, category_large: e.target.value })} placeholder="VD: Thịt, Rau củ..." className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Nhóm nhỏ</label>
                    <input value={ingForm.category_small} onChange={e => setIngForm({ ...ingForm, category_small: e.target.value })} placeholder="VD: Thịt heo, Thịt bò..." className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Kho bảo quản (*)</label>
                    <select value={ingForm.storage_type} onChange={e => setIngForm({ ...ingForm, storage_type: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100 bg-white">
                      <option value="Kho khô">Kho khô</option>
                      <option value="Tủ mát">Tủ mát</option>
                      <option value="Tủ đông">Tủ đông</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Đơn vị tính (*)</label>
                    <input required value={ingForm.unit} onChange={e => setIngForm({ ...ingForm, unit: e.target.value })} placeholder="kg, lít, bó..." className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tồn ban đầu</label>
                    <input type="number" step="0.01" min="0" value={ingForm.initial_stock} onChange={e => setIngForm({ ...ingForm, initial_stock: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tồn TT (Thực tế)</label>
                    <input type="number" step="0.01" min="0" value={ingForm.stock_quantity} onChange={e => setIngForm({ ...ingForm, stock_quantity: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Giá nhập / đơn vị (đ)</label>
                    <input type="number" min="0" value={ingForm.standard_price} onChange={e => setIngForm({ ...ingForm, standard_price: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Tỷ lệ thu hồi (%)</label>
                    <input type="number" min="0" max="100" step="0.1" value={ingForm.recovery_rate} onChange={e => setIngForm({ ...ingForm, recovery_rate: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Hao hụt (%)</label>
                    <input type="number" min="0" max="100" step="0.1" value={ingForm.waste_rate} onChange={e => setIngForm({ ...ingForm, waste_rate: e.target.value })} className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  
                  <div className="md:col-span-2">
                    <p className="text-[11px] text-slate-500 italic">* VD: 1kg thịt heo sau sơ chế còn 950g → Tỷ lệ thu hồi 95%, Hao hụt 5%.</p>
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t flex justify-end gap-3 sticky bottom-0 bg-white">
                  <button type="button" onClick={() => { setIsIngModalOpen(false); setEditingIng(null); }} className="px-5 py-2 border rounded-lg hover:bg-slate-50 font-medium transition">Hủy</button>
                  <button type="submit" disabled={savingIng} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2 disabled:opacity-50 transition">
                    {savingIng ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} Lưu NVL
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}