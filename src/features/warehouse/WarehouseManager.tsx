import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { 
  Package, Search, Plus, Filter, Loader2, X, 
  AlertTriangle, ShieldAlert, CheckCircle2, 
  Calendar, Truck, Trash2, ArrowRightLeft
} from 'lucide-react';

const INITIAL_FORM_DATA = {
  material_name: '',
  supplier_name: '',
  batch_code: '',
  received_date: new Date().toISOString().split('T')[0],
  expiry_date: '',
  quantity: '',
  unit: 'Kg'
};

export default function WarehouseManager() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, EXPIRING, RED_TAGGED

  // Modal Nhập Kho
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);

  // Modal Nhãn Đỏ (Red Tag)
  const [isRedTagModalOpen, setIsRedTagModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [redTagReason, setRedTagReason] = useState('');

  // --- FETCH DATA ---
  const fetchBatches = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_inventory_batches')
        .select('*')
        .order('expiry_date', { ascending: true }); // Sắp xếp theo FEFO

      if (error) throw error;
      setBatches(data || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu kho:', err);
      toast.error('Lỗi tải dữ liệu kho: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  // --- FEFO CALCULATION & STATS ---
  const processedBatches = useMemo(() => {
    const today = new Date();
    
    return batches.map(batch => {
      const expiry = new Date(batch.expiry_date);
      const diffTime = expiry - today;
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return {
        ...batch,
        daysLeft,
        isExpiringSoon: daysLeft >= 0 && daysLeft <= 30,
        isExpired: daysLeft < 0
      };
    });
  }, [batches]);

  const stats = useMemo(() => {
    return {
      total: processedBatches.length,
      expiring: processedBatches.filter(b => b.isExpiringSoon || b.isExpired).length,
      redTagged: processedBatches.filter(b => b.is_red_tagged).length
    };
  }, [processedBatches]);

  // --- FILTER DATA ---
  const filteredBatches = useMemo(() => {
    return processedBatches.filter(batch => {
      const matchSearch = 
        batch.material_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.batch_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        batch.supplier_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      let matchStatus = true;
      if (filterStatus === 'EXPIRING') matchStatus = batch.isExpiringSoon || batch.isExpired;
      if (filterStatus === 'RED_TAGGED') matchStatus = batch.is_red_tagged;

      return matchSearch && matchStatus;
    });
  }, [processedBatches, searchTerm, filterStatus]);

  // --- HANDLERS ---
  const handleImportSubmit = async () => {
    if (!formData.material_name || !formData.batch_code || !formData.expiry_date || !formData.quantity) {
      toast.error('Vui lòng nhập đầy đủ thông tin bắt buộc (*)');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        quantity: Number(formData.quantity)
      };

      const { error } = await supabase
        .from('hnm_inventory_batches')
        .insert([payload]);

      if (error) throw error;

      toast.success('Nhập kho thành công!');
      setIsImportModalOpen(false);
      setFormData(INITIAL_FORM_DATA);
      fetchBatches();
    } catch (err) {
      toast.error('Lỗi nhập kho: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRedTagSubmit = async () => {
    if (!redTagReason.trim()) {
      toast.error('Vui lòng nhập lý do cách ly (Nhãn đỏ)');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('hnm_inventory_batches')
        .update({ 
          is_red_tagged: true, 
          red_tag_reason: redTagReason 
        })
        .eq('id', selectedBatch.id);

      if (error) throw error;

      toast.success('Đã dán Nhãn đỏ (Cách ly lô hàng)');
      setIsRedTagModalOpen(false);
      setRedTagReason('');
      setSelectedBatch(null);
      fetchBatches();
    } catch (err) {
      toast.error('Lỗi cập nhật: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveRedTag = async (id) => {
    if (!window.confirm('Bạn muốn gỡ Nhãn đỏ cho lô hàng này? (Xác nhận hàng đã đạt chuẩn)')) return;
    
    try {
      const { error } = await supabase
        .from('hnm_inventory_batches')
        .update({ is_red_tagged: false, red_tag_reason: null })
        .eq('id', id);

      if (error) throw error;
      toast.success('Đã gỡ Nhãn đỏ');
      fetchBatches();
    } catch (err) {
      toast.error('Lỗi cập nhật: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa vĩnh viễn lô hàng này khỏi hệ thống?')) return;
    try {
      const { error } = await supabase.from('hnm_inventory_batches').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa lô hàng');
      fetchBatches();
    } catch (err) {
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="text-blue-600" /> Quản lý Kho & Hạn sử dụng (FEFO)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kiểm soát nhập xuất, cảnh báo cận hạn và cách ly hàng lỗi (Nhãn đỏ)</p>
        </div>
        <button 
          onClick={() => setIsImportModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
        >
          <Plus size={18} /> Nhập Kho Mới
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600"><Truck size={24} /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số lô hàng</p>
            <p className="text-2xl font-black text-slate-800">{stats.total}</p>
          </div>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl shadow-sm border border-amber-200 flex items-center gap-4">
          <div className="p-3 bg-amber-100 rounded-xl text-amber-600"><AlertTriangle size={24} /></div>
          <div>
            <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide">Cận hạn / Hết hạn (FEFO)</p>
            <p className="text-2xl font-black text-amber-700">{stats.expiring}</p>
          </div>
        </div>
        <div className="bg-red-50 p-5 rounded-2xl shadow-sm border border-red-200 flex items-center gap-4">
          <div className="p-3 bg-red-100 rounded-xl text-red-600"><ShieldAlert size={24} /></div>
          <div>
            <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide">Đang cách ly (Nhãn đỏ)</p>
            <p className="text-2xl font-black text-red-700">{stats.redTagged}</p>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm theo Tên hàng, Mã lô, Nhà cung cấp..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-500" />
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả lô hàng</option>
              <option value="EXPIRING">Cận hạn / Hết hạn</option>
              <option value="RED_TAGGED">Đang bị Nhãn đỏ</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Tên Hàng hóa</th>
                <th className="p-4 font-semibold">Mã Lô / NCC</th>
                <th className="p-4 font-semibold">Số lượng</th>
                <th className="p-4 font-semibold">Hạn sử dụng (FEFO)</th>
                <th className="p-4 font-semibold text-center">Trạng thái</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-blue-600" size={24} />
                    Đang tải dữ liệu kho...
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <Package size={48} className="mx-auto mb-3 opacity-20" />
                    Không có lô hàng nào.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((batch) => (
                  <tr key={batch.id} className={`border-b border-slate-100 hover:bg-slate-50 transition ${batch.is_red_tagged ? 'bg-red-50/30' : ''}`}>
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{batch.material_name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <Calendar size={12} /> Nhập: {new Date(batch.received_date).toLocaleDateString('vi-VN')}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded w-fit mb-1">
                        {batch.batch_code}
                      </div>
                      <div className="text-xs text-slate-500">{batch.supplier_name}</div>
                    </td>
                    <td className="p-4 font-bold text-slate-800">
                      {batch.quantity.toLocaleString('vi-VN')} <span className="text-xs text-slate-500 font-normal">{batch.unit}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-700">{new Date(batch.expiry_date).toLocaleDateString('vi-VN')}</div>
                      <div className={`text-xs font-bold mt-0.5 ${
                        batch.isExpired ? 'text-red-600' : 
                        batch.isExpiringSoon ? 'text-amber-600' : 'text-emerald-600'
                      }`}>
                        {batch.isExpired ? 'Đã hết hạn' : `Còn ${batch.daysLeft} ngày`}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      {batch.is_red_tagged ? (
                        <div className="flex flex-col items-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                            <ShieldAlert size={12}/> Nhãn đỏ
                          </span>
                        </div>
                      ) : batch.isExpired ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-600">
                          Quá hạn
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 size={12}/> Bình thường
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        {!batch.is_red_tagged ? (
                          <button 
                            onClick={() => { setSelectedBatch(batch); setIsRedTagModalOpen(true); }} 
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded transition border border-transparent hover:border-red-200" 
                            title="Dán nhãn đỏ (Cách ly)"
                          >
                            <ShieldAlert size={18} />
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleRemoveRedTag(batch.id)} 
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition border border-transparent hover:border-emerald-200" 
                            title="Gỡ nhãn đỏ"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <button 
                          onClick={() => handleDelete(batch.id)} 
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" 
                          title="Xóa lô hàng"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NHẬP KHO */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Package className="text-blue-400" /> Nhập Lô Hàng Mới
              </h2>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tên hàng hóa <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={formData.material_name}
                    onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                    placeholder="VD: Thịt bò, Gạo ST25..."
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Mã lô hàng <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={formData.batch_code}
                    onChange={(e) => setFormData({...formData, batch_code: e.target.value})}
                    placeholder="VD: BATCH-2026-001"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Nhà cung cấp</label>
                  <input 
                    type="text" 
                    value={formData.supplier_name}
                    onChange={(e) => setFormData({...formData, supplier_name: e.target.value})}
                    placeholder="VD: Công ty HNM"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Số lượng <span className="text-red-500">*</span></label>
                    <input 
                      type="number" 
                      value={formData.quantity}
                      onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                      placeholder="0"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Đơn vị</label>
                    <select 
                      value={formData.unit}
                      onChange={(e) => setFormData({...formData, unit: e.target.value})}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="Kg">Kg</option>
                      <option value="Gram">Gram</option>
                      <option value="Lít">Lít</option>
                      <option value="Thùng">Thùng</option>
                      <option value="Hộp">Hộp</option>
                      <option value="Cái">Cái</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày nhập kho</label>
                  <input 
                    type="date" 
                    value={formData.received_date}
                    onChange={(e) => setFormData({...formData, received_date: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Hạn sử dụng (FEFO) <span className="text-red-500">*</span></label>
                  <input 
                    type="date" 
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsImportModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button 
                onClick={handleImportSubmit}
                disabled={submitting}
                className="px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {submitting && <Loader2 className="animate-spin" size={18} />} Lưu Lô Hàng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NHÃN ĐỎ */}
      {isRedTagModalOpen && selectedBatch && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border-2 border-red-500">
            <div className="bg-red-600 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ShieldAlert /> Kích hoạt Nhãn Đỏ
              </h2>
              <button onClick={() => setIsRedTagModalOpen(false)} className="text-red-200 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            <div className="p-6">
              <div className="bg-red-50 text-red-800 p-3 rounded-lg text-sm mb-4 border border-red-100">
                Lô hàng <strong>{selectedBatch.material_name}</strong> (Mã: {selectedBatch.batch_code}) sẽ bị cách ly khỏi quy trình sản xuất.
              </div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Lý do cách ly <span className="text-red-500">*</span></label>
              <textarea 
                rows={3}
                value={redTagReason}
                onChange={(e) => setRedTagReason(e.target.value)}
                placeholder="VD: Hàng bị mốc, bao bì rách, sai quy cách..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none"
              />
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsRedTagModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">Hủy</button>
              <button 
                onClick={handleRedTagSubmit}
                disabled={submitting || !redTagReason.trim()}
                className="px-5 py-2 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                {submitting && <Loader2 className="animate-spin" size={16} />} Xác nhận Cách ly
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}