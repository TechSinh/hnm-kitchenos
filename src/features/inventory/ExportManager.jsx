import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRightLeft, Plus, Search, Eye, X, Save,
  RefreshCw, AlertCircle, Package, Truck, Trash2, Box
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const EXPORT_TYPES = {
  INTERNAL_B1: { label: 'Xuất nội bộ B1', color: 'bg-blue-100 text-blue-700' },
  TRANSFER_T1: { label: 'Chuyển Siêu thị T1', color: 'bg-amber-100 text-amber-700' },
  TRANSFER_T4: { label: 'Chuyển Siêu thị T4', color: 'bg-purple-100 text-purple-700' },
  WASTE: { label: 'Hủy hàng / Hao hụt', color: 'bg-red-100 text-red-700' },
};

const MOCK_INVENTORY = [
  { id: '1', name: 'Thịt nạc vai', unit: 'kg', stock: 50 },
  { id: '2', name: 'Rau cải ngọt', unit: 'kg', stock: 20 },
  { id: '3', name: 'Nước ngọt Coca', unit: 'lon', stock: 150 },
  { id: '4', name: 'Gạo tẻ', unit: 'kg', stock: 200 },
];

export default function ExportManager() {
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewExport, setViewExport] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    export_code: '',
    export_date: new Date().toISOString().split('T')[0],
    export_type: 'INTERNAL_B1',
    notes: '',
    items: [{ item_name: '', quantity: '', unit: 'kg' }]
  });

  // Fetch Data
  const fetchExports = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stock_exports')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setExports(data || []);
    } catch (err) {
      alert("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExports(); }, []);

  // Filtered
  const filteredExports = useMemo(() => {
    return exports.filter(e => 
      e.export_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [exports, searchTerm]);

  // Form Actions
  const handleAddItem = () => {
    setForm({ ...form, items: [...form.items, { item_name: '', quantity: '', unit: 'kg' }] });
  };

  const handleRemoveItem = (index) => {
    const newItems = form.items.filter((_, i) => i !== index);
    setForm({ ...form, items: newItems });
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index][field] = value;
    
    // Nếu chọn tên nguyên liệu, tự động điền đơn vị
    if (field === 'item_name') {
      const invItem = MOCK_INVENTORY.find(i => i.name === value);
      if (invItem) newItems[index].unit = invItem.unit;
    }
    
    setForm({ ...form, items: newItems });
  };

  const handleSave = async () => {
    if (!form.export_code) return alert('Vui lòng nhập Mã phiếu xuất!');
    if (form.items.some(i => !i.item_name || !i.quantity || Number(i.quantity) <= 0)) {
      return alert('Vui lòng nhập đầy đủ thông tin các mặt hàng!');
    }

    setSaving(true);
    try {
      // 1. Lưu Header
      const { data: exportData, error: exportError } = await supabase
        .from('stock_exports')
        .insert([{
          export_code: form.export_code,
          export_date: form.export_date,
          export_type: form.export_type,
          notes: form.notes,
          status: 'COMPLETED'
        }])
        .select()
        .single();

      if (exportError) throw exportError;

      // 2. Lưu Details
      const detailsPayload = form.items.map(item => ({
        export_id: exportData.export_id,
        item_name: item.item_name,
        quantity: Number(item.quantity),
        unit: item.unit
      }));

      const { error: detailsError } = await supabase
        .from('stock_export_details')
        .insert(detailsPayload);

      if (detailsError) throw detailsError;

      alert('Tạo phiếu xuất kho thành công!');
      setShowModal(false);
      setForm({
        export_code: '', export_date: new Date().toISOString().split('T')[0],
        export_type: 'INTERNAL_B1', notes: '', items: [{ item_name: '', quantity: '', unit: 'kg' }]
      });
      fetchExports();
    } catch (err) {
      alert("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ArrowRightLeft className="w-7 h-7 text-blue-600" /> Xuất Kho & Điều chuyển
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý phiếu xuất nội bộ B1, chuyển hàng T1/T4 và hủy hàng</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchExports} disabled={loading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Tạo Phiếu Xuất
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã phiếu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Xuất</th>
                <th className="px-4 py-3 font-semibold">Loại Xuất</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredExports.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Chưa có phiếu xuất kho nào.</td></tr>
              ) : filteredExports.map(ex => {
                const type = EXPORT_TYPES[ex.export_type] || EXPORT_TYPES.INTERNAL_B1;
                return (
                  <tr key={ex.export_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-bold text-slate-800">{ex.export_code}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(ex.export_date)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${type.color}`}>{type.label}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{ex.notes || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                        Hoàn thành
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setViewExport(ex)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                        <Eye className="w-3.5 h-3.5"/> Chi tiết
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU XUẤT */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ArrowRightLeft className="w-5 h-5 text-blue-400"/> Tạo Phiếu Xuất Kho</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Thông tin chung */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu xuất <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    placeholder="VD: PX-231102-01"
                    value={form.export_code}
                    onChange={e => setForm({...form, export_code: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày xuất</label>
                  <input 
                    type="date" 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                    value={form.export_date}
                    onChange={e => setForm({...form, export_date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Loại xuất</label>
                  <select 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={form.export_type}
                    onChange={e => setForm({...form, export_type: e.target.value})}
                  >
                    {Object.entries(EXPORT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <input 
                  type="text" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  placeholder="VD: Xuất nguyên liệu cho ca trưa..."
                  value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                />
              </div>

              {/* Danh sách mặt hàng */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-slate-800 text-sm">Danh sách hàng xuất</h4>
                  <button onClick={handleAddItem} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-blue-100">
                    <Plus className="w-3.5 h-3.5"/> Thêm dòng
                  </button>
                </div>

                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-start bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div className="flex-1">
                        <select 
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          value={item.item_name}
                          onChange={e => handleItemChange(idx, 'item_name', e.target.value)}
                        >
                          <option value="">-- Chọn mặt hàng --</option>
                          {MOCK_INVENTORY.map(inv => (
                            <option key={inv.id} value={inv.name}>{inv.name} (Tồn: {inv.stock} {inv.unit})</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input 
                          type="number" 
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Số lượng"
                          value={item.quantity}
                          onChange={e => handleItemChange(idx, 'quantity', e.target.value)}
                        />
                      </div>
                      <div className="w-16 pt-2">
                        <span className="text-sm font-bold text-slate-600">{item.unit}</span>
                      </div>
                      <button 
                        onClick={() => handleRemoveItem(idx)}
                        disabled={form.items.length === 1}
                        className="p-2 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4"/>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2 shrink-0">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
              <button onClick={handleSave} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50">
                {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận Xuất kho
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT */}
      {viewExport && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewExport.export_code}</h3>
              <button onClick={() => setViewExport(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày xuất:</span> <span className="font-bold">{formatDate(viewExport.export_date)}</span></div>
                <div><span className="text-slate-500">Loại:</span> <span className="font-bold">{EXPORT_TYPES[viewExport.export_type]?.label}</span></div>
                <div className="col-span-2"><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewExport.notes || '-'}</span></div>
              </div>

              <h4 className="font-bold text-slate-800 text-sm mb-2">Danh sách mặt hàng:</h4>
              <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                    <th className="px-3 py-2 text-right font-semibold">Số lượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-3 py-2 text-slate-500 italic" colSpan="2">Đang tải chi tiết...</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end">
              <button onClick={() => setViewExport(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}