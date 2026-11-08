import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { 
  Search, Plus, RefreshCw, AlertTriangle, 
  TrendingDown, X, Save, Loader2, FileSpreadsheet
} from 'lucide-react';

const STATIONS = [
  'Bếp cơm', 'Bếp cháo', 'Bếp bún - phở', 'Bếp bún chả',
  'Bếp bánh bao', 'Kho nguyên liệu', 'Bếp suất ăn bệnh lý'
];

type WasteRecord = {
  id: string;
  record_date: string;
  created_at: string;
  item_type: string;
  quantity: number;
  unit: string;
  reason_category: string;
  estimated_loss_value: number | null;
  notes: string | null;
  archived_at: string | null;
  revision: number;
  products: { product_name: string; unit: string } | null;
};
type Product = { product_id: string; product_name: string; unit_cost?: number | null; standard_cost?: number | null; unit: string };
type ProductionBatch = { batch_id: string; id?: string; dish_name: string | null; target_qty: number | null; quantity: number | null };

export default function WasteManager() {
  const { user, role } = useAuth();
  const canWrite = ['ADMIN', 'CHEF', 'QA'].includes(role);
  const [wastes, setWastes] = useState<WasteRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [productionBatches, setProductionBatches] = useState<ProductionBatch[]>([]);
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dateFilter, setDateFilter] = useState(() => new Date().toISOString().slice(0, 10));
  const [streamFilter, setStreamFilter] = useState('ALL');
  const [archive, setArchive] = useState<{ id: string; reason: string; locked: boolean } | null>(null);
  const [revision, setRevision] = useState<{ id: string; version: number; key: string; quantity: string; reason: string; unit: string; locked: boolean } | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    product_id: '',
    quantity: '',
    item_type: 'INGREDIENT',
    reason_category: 'OVERCOOKED',
    notes: '',
    service_stream: 'GENERAL',
    station: 'Kho nguyên liệu',
    production_batch_id: ''
  });

  // Thống kê
  const [stats, setStats] = useState({
    totalLoss: 0,
    totalRecords: 0,
    worstItem: '-'
  });

  const fetchProducts = async () => {
    const { data, error } = await supabase.from('products').select('*').order('product_name');
    if (error) { toast.error('Lỗi tải sản phẩm: ' + error.message); return; }
    setProducts(data || []);
  };

  const fetchWastes = async () => {
    try {
      // Lấy dữ liệu từ bảng waste_records kết hợp với tên sản phẩm
      const { data, error } = await supabase
        .from('waste_records')
        .select(`
          *,
          products (product_name, unit)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const activeWastes: WasteRecord[] = (data || []).filter(w => !w.archived_at);
      setWastes(activeWastes);
      
      // Tính toán thống kê
      if (activeWastes.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = activeWastes.filter(w => w.record_date === today);
        
        const totalLoss = todayRecords.reduce((sum, w) => sum + (w.estimated_loss_value || 0), 0);
        
        // Tìm món hao hụt nhiều nhất
        let worst = '-';
        if (todayRecords.length > 0) {
          const sorted = [...todayRecords].sort((a, b) => (b.estimated_loss_value || 0) - (a.estimated_loss_value || 0));
          worst = sorted[0].products?.product_name || '-';
        }

        setStats({
          totalLoss: totalLoss,
          totalRecords: todayRecords.length,
          worstItem: worst
        });
      } else {
        setStats({ totalLoss: 0, totalRecords: 0, worstItem: '-' });
      }
    } catch (err: unknown) {
      toast.error('Lỗi tải dữ liệu: ' + errorMessage(err));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWastes();
    fetchProducts();
  }, []);

  useEffect(() => {
    let active = true;
    const fetchProductionBatches = async () => {
      const { data, error } = await supabase
        .from('production_batches')
        .select('*')
        .eq('batch_date', recordDate)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (error) { toast.error('Lỗi tải lệnh nấu: ' + error.message); return; }
      setProductionBatches(data || []);
    };
    fetchProductionBatches();
    return () => { active = false; };
  }, [recordDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canWrite) {
      toast.error('Không có quyền ghi nhận hao hụt.');
      return;
    }
    const quantity = Number(formData.quantity);
    if (!formData.product_id || !formData.quantity || !Number.isFinite(quantity) || quantity <= 0) {
      toast.error('Vui lòng chọn mặt hàng và nhập số lượng lớn hơn 0!');
      return;
    }

    setIsSaving(true);
    try {
      const selectedProd = products.find(p => p.product_id === formData.product_id);
      if (!selectedProd) throw new Error('Không tìm thấy sản phẩm trong danh mục.');
      const rawCost = selectedProd.unit_cost ?? selectedProd.standard_cost;
      const unitCost = rawCost == null ? null : Number(rawCost);
      if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) throw new Error('Giá vốn sản phẩm không hợp lệ.');
      const estimatedLoss = unitCost === null ? null : unitCost * quantity;

      const { error } = await supabase.from('waste_records').insert([{
        item_type: formData.item_type,
        product_id: formData.product_id,
        quantity,
        unit: selectedProd?.unit || 'kg',
        reason_category: formData.reason_category,
        estimated_loss_value: estimatedLoss,
        record_date: recordDate,
        created_by: user?.id,
        notes: [
          formData.notes.trim(),
          `[Luồng: ${formData.service_stream === 'THERAPEUTIC' ? 'Suất ăn bệnh lý' : 'Kinh doanh thường'}]`,
          `[Tổ: ${formData.station}]`,
          formData.production_batch_id ? `[Lệnh nấu: ${formData.production_batch_id}]` : '',
        ].filter(Boolean).join(' ')
      }]);

      if (error) throw error;

      if (estimatedLoss === null) toast.warning('Đã ghi nhận hao hụt; chưa có giá vốn để ước tính thiệt hại.');
      else toast.success('Đã ghi nhận hao hụt!');
      setIsModalOpen(false);
      setFormData({
        product_id: '',
        quantity: '',
        item_type: 'INGREDIENT',
        reason_category: 'OVERCOOKED',
        notes: '',
        service_stream: 'GENERAL',
        station: 'Kho nguyên liệu',
        production_batch_id: '',
      });
      setLoading(true);
      fetchWastes();
    } catch (err: unknown) {
      toast.error('Lỗi khi lưu: ' + errorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  const archiveWaste = async () => {
    if (!archive || isSaving) return;
    if (!canWrite) { toast.error('Không có quyền lưu trữ hao hụt.'); return; }
    if (!archive.reason.trim()) { toast.error('Nhập lý do lưu trữ hao hụt.'); return; }
    setIsSaving(true);
    setArchive(current => current ? { ...current, locked: true } : null);
    try {
      const { error } = await supabase.rpc('fn_archive_waste', { p_id: archive.id, p_reason: archive.reason });
      if (error) throw error;
      setArchive(null);
      toast.success('Đã lưu trữ hao hụt.');
      await fetchWastes();
    } catch (error: unknown) {
      toast.error(`Không xác nhận được lưu trữ: ${errorMessage(error)}. Gửi lại cùng yêu cầu hoặc tải lại để đối soát.`);
    } finally { setIsSaving(false); }
  };

  const reviseWaste = async () => {
    if (!revision || isSaving) return;
    if (!user || !canWrite) { toast.error('Không có quyền sửa hao hụt.'); return; }
    if (!revision.reason.trim() || !revision.quantity || !Number.isFinite(Number(revision.quantity)) || Number(revision.quantity) <= 0) {
      toast.error('Nhập số lượng dương và lý do điều chỉnh.');
      return;
    }
    setIsSaving(true);
    setRevision(current => current ? { ...current, locked: true } : null);
    try {
      const { error } = await supabase.rpc('fn_revise_waste_quantity', {
        p_key: revision.key, p_id: revision.id, p_revision: revision.version,
        p_quantity: revision.quantity, p_reason: revision.reason,
      });
      if (error) throw error;
      setRevision(null);
      toast.success('Đã điều chỉnh số lượng hao hụt.');
      await fetchWastes();
    } catch (error: unknown) {
      toast.error(`Không xác nhận được điều chỉnh: ${errorMessage(error)}. Gửi lại cùng yêu cầu hoặc tải lại để đối soát.`);
    } finally { setIsSaving(false); }
  };

  const getReasonLabel = (val: string) => {
    switch(val) {
      case 'OVERCOOKED': return 'Nấu dư / Thừa';
      case 'CHANGED_ORDER': return 'Đổi món';
      case 'EXPIRED': return 'Hỏng / Hết hạn';
      default: return 'Khác';
    }
  };

  const filteredWastes = wastes.filter(w => 
    (w.record_date || new Date(w.created_at).toISOString().slice(0, 10)) === dateFilter &&
    (streamFilter === 'ALL' ||
      w.notes?.includes(streamFilter === 'THERAPEUTIC' ? '[Luồng: Suất ăn bệnh lý]' : '[Luồng: Kinh doanh thường]')) &&
    (
      w.products?.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const exportWasteReport = async () => {
    const rows = filteredWastes.map((waste) => ({
      Ngày: waste.record_date || '',
      'Loại thất thoát': waste.item_type === 'COOKED_MEAL' ? 'Suất ăn đã nấu' : 'Nguyên liệu thô',
      'Nguyên liệu/Món': waste.products?.product_name || '',
      'Số lượng': waste.quantity || 0,
      'Đơn vị': waste.unit || '',
      'Lý do': getReasonLabel(waste.reason_category),
      'Thiệt hại (đ)': waste.estimated_loss_value ?? 'Chưa có giá vốn',
      'Ghi chú': waste.notes || '',
    }));
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Hao hụt');
      XLSX.writeFile(workbook, `Bao_cao_hao_hut_${dateFilter}.xlsx`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error(`Không thể xuất Excel: ${message}`);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <TrendingDown className="text-red-600" /> Giám sát Hao hụt
          </h1>
          <p className="text-sm text-slate-500 mt-1">Đồng bộ lệnh nấu, nguyên vật liệu và Food Cost theo từng tổ bếp</p>
        </div>
        <div className="flex gap-3">
          <button onClick={exportWasteReport} className="flex items-center gap-2 bg-white border border-sky-200 px-4 py-2 rounded-lg text-sky-700 hover:bg-sky-50 transition">
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button onClick={() => { setLoading(true); fetchWastes(); }} className="flex items-center gap-2 bg-white border px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition">
            <RefreshCw size={18} /> Làm mới
          </button>
          <button disabled={!canWrite} onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition shadow-sm disabled:opacity-50">
            <Plus size={18} /> Ghi nhận Hao hụt
          </button>
        </div>
      </div>

      {/* THỐNG KÊ (CARDS) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
          <p className="text-sm font-semibold text-red-600 mb-1">THIỆT HẠI ĐÃ CÓ GIÁ VỐN HÔM NAY</p>
          <p className="text-2xl font-bold text-red-700">{new Intl.NumberFormat('vi-VN').format(stats.totalLoss)} đ</p>
          {wastes.some(w => w.record_date === new Date().toISOString().slice(0, 10) && w.estimated_loss_value == null) && <p className="mt-1 text-xs text-red-700">Chưa bao gồm các khoản chưa có giá vốn.</p>}
        </div>
        <div className="bg-white border p-4 rounded-xl">
          <p className="text-sm font-semibold text-slate-500 mb-1">SỐ LƯỢT GHI NHẬN</p>
          <p className="text-2xl font-bold text-slate-800">{stats.totalRecords} lượt</p>
        </div>
        <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl">
          <p className="text-sm font-semibold text-orange-600 mb-1">HAO HỤT NẶNG NHẤT</p>
          <p className="text-2xl font-bold text-orange-700">{stats.worstItem}</p>
        </div>
      </div>

      {/* BẢNG DỮ LIỆU */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-4 border-b flex flex-wrap gap-3 items-center bg-slate-50">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm nguyên liệu, ghi chú..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(event) => setDateFilter(event.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
          />
          <select value={streamFilter} onChange={(event) => setStreamFilter(event.target.value)} className="rounded-lg border px-3 py-2 text-sm font-semibold">
            <option value="ALL">Tất cả luồng</option>
            <option value="GENERAL">Kinh doanh thường</option>
            <option value="THERAPEUTIC">Suất ăn bệnh lý</option>
          </select>
        </div>

        <table className="w-full text-left">
          <thead className="bg-[#1e293b] text-white text-sm">
            <tr>
              <th className="p-4 font-semibold">Ngày</th>
              <th className="p-4 font-semibold">Nguyên liệu</th>
              <th className="p-4 font-semibold">Số lượng</th>
              <th className="p-4 font-semibold">Lý do</th>
              <th className="p-4 font-semibold text-right">Thiệt hại (VND)</th>
              <th className="p-4 font-semibold">Ghi chú</th>
              <th className="p-4 font-semibold">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400"><Loader2 className="animate-spin mx-auto mb-2"/> Đang tải dữ liệu...</td></tr>
            ) : filteredWastes.length === 0 ? (
              <tr><td colSpan={7} className="p-10 text-center text-slate-400">Chưa có dữ liệu hao hụt.</td></tr>
            ) : (
              filteredWastes.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="p-4 text-slate-600">{new Date(w.record_date).toLocaleDateString('vi-VN')}</td>
                  <td className="p-4 font-bold text-slate-800">
                    {w.products?.product_name || 'N/A'}
                    <span className="block text-xs font-normal text-slate-400">{w.item_type === 'INGREDIENT' ? 'Nguyên liệu thô' : 'Suất ăn chín'}</span>
                  </td>
                  <td className="p-4 font-semibold text-red-600">{w.quantity} {w.unit}</td>
                  <td className="p-4">
                    <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs font-bold whitespace-nowrap">
                      {getReasonLabel(w.reason_category)}
                    </span>
                  </td>
                  <td className="p-4 text-right font-bold text-slate-800">
                    {w.estimated_loss_value == null ? 'Chưa có giá vốn' : `${new Intl.NumberFormat('vi-VN').format(w.estimated_loss_value)} đ`}
                  </td>
                  <td className="p-4 text-slate-500 italic max-w-[200px] truncate" title={w.notes ?? undefined}>{w.notes || '-'}</td>
                  <td className="p-4">
                    <button type="button" disabled={!canWrite || isSaving || Boolean(archive) || Boolean(revision)} className="rounded border px-2 py-1 disabled:opacity-50" onClick={() => setRevision({ id: w.id, version: w.revision, key: crypto.randomUUID(), quantity: String(w.quantity), reason: '', unit: w.unit, locked: false })}>Sửa số lượng</button>
                    <button type="button" disabled={!canWrite || isSaving || Boolean(archive) || Boolean(revision)} className="ml-2 rounded border px-2 py-1 disabled:opacity-50" onClick={() => setArchive({ id: w.id, reason: '', locked: false })}>Lưu trữ</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {archive && <section className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
        <h2 className="font-bold">Lưu trữ mềm hao hụt</h2>
        <p className="text-sm">Bản ghi được giữ lại; số liệu lưu trữ không còn trong tổng hợp hiện tại.</p>
        <label className="block">Lý do<textarea maxLength={2000} disabled={archive.locked || isSaving} className="block w-full rounded border p-2" value={archive.reason} onChange={event => setArchive(current => current ? { ...current, reason: event.target.value } : null)} /></label>
        <button type="button" disabled={isSaving} onClick={archiveWaste} className="mt-2 rounded border px-3 py-1">{archive.locked ? 'Gửi lại cùng yêu cầu' : 'Xác nhận lưu trữ'}</button>
        <button type="button" disabled={isSaving} onClick={() => { setArchive(null); void fetchWastes(); }} className="ml-2 rounded border px-3 py-1">Đóng và tải lại</button>
      </section>}

      {revision && <section className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
        <h2 className="font-bold">Sửa số lượng hao hụt</h2>
        <p className="text-sm">Giữ lịch sử bản gốc; giá trị thiệt hại ước tính được điều chỉnh theo tỷ lệ số lượng, không lấy lại đơn giá hiện tại.</p>
        <label className="block">Số lượng ({revision.unit})<input type="number" min="0.001" step="0.001" disabled={revision.locked || isSaving} className="block w-full rounded border p-2" value={revision.quantity} onChange={event => setRevision(current => current ? { ...current, quantity: event.target.value } : null)} /></label>
        <label className="block">Lý do<textarea maxLength={2000} disabled={revision.locked || isSaving} className="block w-full rounded border p-2" value={revision.reason} onChange={event => setRevision(current => current ? { ...current, reason: event.target.value } : null)} /></label>
        <button type="button" disabled={isSaving} onClick={reviseWaste} className="mt-2 rounded border px-3 py-1">{revision.locked ? 'Gửi lại cùng yêu cầu' : 'Lưu điều chỉnh'}</button>
        <button type="button" disabled={isSaving} onClick={() => { setRevision(null); void fetchWastes(); }} className="ml-2 rounded border px-3 py-1">Đóng và tải lại</button>
      </section>}

      {/* MODAL NHẬP LIỆU */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <AlertTriangle className="text-red-500" size={20}/> Ghi nhận Hao hụt
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-full"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSave} className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Ngày ghi nhận</label>
                  <input type="date" value={recordDate} onChange={event => setRecordDate(event.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Luồng vận hành</label>
                  <select value={formData.service_stream} onChange={event => setFormData({ ...formData, service_stream: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
                    <option value="GENERAL">Kinh doanh thường</option>
                    <option value="THERAPEUTIC">Suất ăn bệnh lý</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Tổ thực hiện</label>
                <select value={formData.station} onChange={event => setFormData({ ...formData, station: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
                  {STATIONS.map(station => <option key={station} value={station}>{station}</option>)}
                </select>
              </div>
              {productionBatches.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Liên kết lệnh nấu</label>
                  <select value={formData.production_batch_id} onChange={event => setFormData({ ...formData, production_batch_id: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
                    <option value="">Không liên kết lệnh nấu</option>
                    {productionBatches.map(batch => (
                      <option key={batch.batch_id || batch.id} value={batch.batch_id || batch.id}>
                        {batch.dish_name || 'Món nấu'} - {batch.target_qty || batch.quantity || 0} suất
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Loại thất thoát</label>
                <select value={formData.item_type} onChange={e => setFormData({...formData, item_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none">
                  <option value="INGREDIENT">Nguyên liệu thô (Hỏng, Hết hạn)</option>
                  <option value="COOKED_MEAL">Suất ăn đã nấu (Thừa, Đổi món)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Chọn mặt hàng</label>
                <select value={formData.product_id} onChange={e => setFormData({...formData, product_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" required>
                  <option value="">-- Chọn nguyên liệu/món --</option>
                  {products.map(p => (
                    <option key={p.product_id} value={p.product_id}>{p.product_name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Số lượng</label>
                  <input type="number" step="0.1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="VD: 2" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Lý do</label>
                  <select value={formData.reason_category} onChange={e => setFormData({...formData, reason_category: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none">
                    <option value="OVERCOOKED">Nấu dư / Thừa</option>
                    <option value="CHANGED_ORDER">Bệnh nhân đổi món</option>
                    <option value="EXPIRED">Hỏng / Hết hạn</option>
                    <option value="OTHER">Lý do khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Ghi chú thêm</label>
                <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none h-20" placeholder="Chi tiết nguyên nhân..."></textarea>
              </div>

              <div className="pt-2 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 border rounded-lg font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={isSaving} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 flex justify-center items-center gap-2">
                  {isSaving ? <Loader2 className="animate-spin" size={18} /> : <><Save size={18} /> Lưu lại</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}