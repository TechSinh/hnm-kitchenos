import { useState, useEffect, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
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
  hnm_ingredients: { item_name: string; unit: string } | null;
};

type Ingredient = { ingredient_id: string; item_name: string; unit: string };
type ProductionBatch = { batch_id: string; id?: string; dish_name: string | null; target_qty: number | null; quantity: number | null };

export default function WasteManager() {
  const { user, role } = useAuth();
  const canWrite = ['ADMIN', 'CHEF', 'QA'].includes(String(role).toUpperCase());
  const [wastes, setWastes] = useState<WasteRecord[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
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
    product_id: '', quantity: '', item_type: 'INGREDIENT',
    reason_category: 'OVERCOOKED', notes: '', service_stream: 'GENERAL',
    station: 'Kho nguyên liệu', production_batch_id: ''
  });

  const [stats, setStats] = useState({ totalLoss: 0, totalRecords: 0, worstItem: '-' });

  const fetchData = async () => {
    try {
      const { data: ingData, error: ingErr } = await supabase.from('hnm_ingredients').select('*').order('item_name');
      if (ingErr) throw ingErr;
      setIngredients(ingData || []);

      const { data, error } = await supabase
        .from('hnm_waste_records')
        .select(`*, hnm_ingredients(item_name, unit)`)
        .is('archived_at', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setWastes(data || []);
      
      if (data && data.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = data.filter((w: any) => w.record_date === today);
        const totalLoss = todayRecords.reduce((sum: number, w: any) => sum + (w.estimated_loss_value || 0), 0);
        let worst = '-';
        if (todayRecords.length > 0) {
          const sorted = [...todayRecords].sort((a: any, b: any) => (b.estimated_loss_value || 0) - (a.estimated_loss_value || 0));
          worst = sorted[0].hnm_ingredients?.item_name || '-';
        }
        setStats({ totalLoss, totalRecords: todayRecords.length, worstItem: worst });
      } else {
        setStats({ totalLoss: 0, totalRecords: 0, worstItem: '-' });
      }
    } catch (err: any) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    let active = true;
    const fetchProductionBatches = async () => {
      const { data, error } = await supabase
        .from('production_batches')
        .select('*')
        .eq('batch_date', recordDate)
        .order('created_at', { ascending: false });
      if (!active) return;
      if (!error) setProductionBatches(data || []);
    };
    fetchProductionBatches();
    return () => { active = false; };
  }, [recordDate]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !canWrite) return toast.error('Không có quyền ghi nhận hao hụt.');
    
    const quantity = Number(formData.quantity);
    if (!formData.product_id || !formData.quantity || quantity <= 0) {
      return toast.error('Vui lòng chọn mặt hàng và nhập số lượng lớn hơn 0!');
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase.rpc('fn_process_waste', {
        p_ingredient_id: formData.product_id,
        p_quantity: quantity,
        p_item_type: formData.item_type,
        p_reason_category: formData.reason_category,
        p_notes: formData.notes.trim(),
        p_record_date: recordDate,
        p_service_stream: formData.service_stream,
        p_station: formData.station,
        p_production_batch_id: formData.production_batch_id || null
      });

      if (error) throw error;

      toast.success('Đã ghi nhận hao hụt và trừ tồn kho!');
      setIsModalOpen(false);
      setFormData({ ...formData, product_id: '', quantity: '', notes: '' });
      fetchData();
    } catch (err: any) {
      toast.error('Lỗi khi lưu: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const archiveWaste = async () => {
    if (!archive || isSaving) return;
    if (!archive.reason.trim()) return toast.error('Nhập lý do lưu trữ.');
    setIsSaving(true);
    try {
      const { error } = await supabase.rpc('fn_archive_waste', { p_id: archive.id, p_reason: archive.reason });
      if (error) throw error;
      setArchive(null);
      toast.success('Đã lưu trữ hao hụt.');
      fetchData();
    } catch (error: any) {
      toast.error(`Lỗi: ${error.message}`);
    } finally { setIsSaving(false); }
  };

  const reviseWaste = async () => {
    if (!revision || isSaving) return;
    if (!revision.reason.trim() || !revision.quantity || Number(revision.quantity) <= 0) {
      return toast.error('Nhập số lượng dương và lý do điều chỉnh.');
    }
    setIsSaving(true);
    try {
      const { error } = await supabase.rpc('fn_revise_waste_quantity', {
        p_key: revision.key, p_id: revision.id, p_revision: revision.version,
        p_quantity: Number(revision.quantity), p_reason: revision.reason,
      });
      if (error) throw error;
      setRevision(null);
      toast.success('Đã điều chỉnh số lượng hao hụt.');
      fetchData();
    } catch (error: any) {
      toast.error(`Lỗi: ${error.message}`);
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
      w.notes?.includes(streamFilter === 'THERAPEUTIC' ? 'Bệnh lý' : 'Kinh doanh')) &&
    (w.hnm_ingredients?.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.notes?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const exportWasteReport = async () => {
    const rows = filteredWastes.map((waste) => ({
      Ngày: waste.record_date || '',
      'Loại thất thoát': waste.item_type === 'COOKED_MEAL' ? 'Suất ăn đã nấu' : 'Nguyên liệu thô',
      'Nguyên liệu/Món': waste.hnm_ingredients?.item_name || '',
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
    } catch (error: any) {
      toast.error(`Không thể xuất Excel: ${error.message}`);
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
          <button onClick={exportWasteReport} className="max-md:min-h-11 flex items-center gap-2 bg-white border border-sky-200 px-4 py-2 rounded-lg text-sky-700 hover:bg-sky-50 transition">
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button onClick={() => { setLoading(true); fetchData(); }} className="max-md:min-h-11 flex items-center gap-2 bg-white border px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition">
            <RefreshCw size={18} /> Làm mới
          </button>
          <button disabled={!canWrite} onClick={() => setIsModalOpen(true)} className="max-md:min-h-11 flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition shadow-sm disabled:opacity-50">
            <Plus size={18} /> Ghi nhận Hao hụt
          </button>
        </div>
      </div>

      {/* THỐNG KÊ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
          <p className="text-sm font-semibold text-red-600 mb-1">THIỆT HẠI HÔM NAY</p>
          <p className="text-2xl font-bold text-red-700">{new Intl.NumberFormat('vi-VN').format(stats.totalLoss)} đ</p>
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
            <input type="text" placeholder="Tìm nguyên liệu, ghi chú..." className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <input aria-label="Chọn ngày" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
          <select aria-label="Chọn giá trị lọc" value={streamFilter} onChange={(e) => setStreamFilter(e.target.value)} className="rounded-lg border px-3 py-2 text-sm font-semibold">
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
              <tr>
                <td colSpan={7} className="p-10 text-center text-slate-400">
                  <Loader2 className="animate-spin mx-auto mb-2"/> Đang tải dữ liệu...
                </td>
              </tr>
            ) : filteredWastes.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-slate-400">Chưa có dữ liệu hao hụt.</td>
              </tr>
            ) : (
              filteredWastes.map((w) => (
                <tr key={w.id} className="hover:bg-slate-50">
                  <td className="p-4 text-slate-600">{new Date(w.record_date).toLocaleDateString('vi-VN')}</td>
                  <td className="p-4 font-bold text-slate-800">
                    {w.hnm_ingredients?.item_name || 'N/A'}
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
                    <button type="button" disabled={!canWrite || isSaving || Boolean(archive) || Boolean(revision)} className="max-md:min-h-11 rounded border px-2 py-1 disabled:opacity-50" onClick={() => setRevision({ id: w.id, version: w.revision, key: crypto.randomUUID(), quantity: String(w.quantity), reason: '', unit: w.unit, locked: false })}>Sửa số lượng</button>
                    <button type="button" disabled={!canWrite || isSaving || Boolean(archive) || Boolean(revision)} className="max-md:min-h-11 ml-2 rounded border px-2 py-1 disabled:opacity-50" onClick={() => setArchive({ id: w.id, reason: '', locked: false })}>Lưu trữ</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* KHU VỰC LƯU TRỮ VÀ ĐIỀU CHỈNH */}
      {archive && <section className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
        <h2 className="font-bold">Lưu trữ mềm hao hụt</h2>
        <p className="text-sm">Bản ghi được giữ lại; số liệu lưu trữ không còn trong tổng hợp hiện tại.</p>
        <label className="block mt-2">Lý do<textarea maxLength={2000} disabled={archive.locked || isSaving} className="block w-full rounded border p-2" value={archive.reason} onChange={event => setArchive(current => current ? { ...current, reason: event.target.value } : null)} /></label>
        <button type="button" disabled={isSaving} onClick={archiveWaste} className="max-md:min-h-11 mt-2 rounded bg-amber-600 text-white px-4 py-2 font-semibold">{archive.locked ? 'Gửi lại cùng yêu cầu' : 'Xác nhận lưu trữ'}</button>
        <button type="button" disabled={isSaving} onClick={() => { setArchive(null); void fetchData(); }} className="max-md:min-h-11 ml-2 rounded border px-4 py-2">Đóng và tải lại</button>
      </section>}

      {revision && <section className="mt-4 rounded border border-amber-300 bg-amber-50 p-4">
        <h2 className="font-bold">Sửa số lượng hao hụt</h2>
        <p className="text-sm">Giữ lịch sử bản gốc; giá trị thiệt hại ước tính được điều chỉnh theo tỷ lệ số lượng, không lấy lại đơn giá hiện tại.</p>
        <label className="block mt-2">Số lượng ({revision.unit})<input type="number" min="0.001" step="0.001" disabled={revision.locked || isSaving} className="block w-full rounded border p-2" value={revision.quantity} onChange={event => setRevision(current => current ? { ...current, quantity: event.target.value } : null)} /></label>
        <label className="block mt-2">Lý do<textarea maxLength={2000} disabled={revision.locked || isSaving} className="block w-full rounded border p-2" value={revision.reason} onChange={event => setRevision(current => current ? { ...current, reason: event.target.value } : null)} /></label>
        <button type="button" disabled={isSaving} onClick={reviseWaste} className="max-md:min-h-11 mt-2 rounded bg-amber-600 text-white px-4 py-2 font-semibold">{revision.locked ? 'Gửi lại cùng yêu cầu' : 'Lưu điều chỉnh'}</button>
        <button type="button" disabled={isSaving} onClick={() => { setRevision(null); void fetchData(); }} className="max-md:min-h-11 ml-2 rounded border px-4 py-2">Đóng và tải lại</button>
      </section>}

      {/* MODAL NHẬP LIỆU */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                <AlertTriangle className="text-red-500" size={20}/> Ghi nhận Hao hụt
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 max-md:min-w-11 p-1 hover:bg-slate-200 rounded-full"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSave} className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Ngày ghi nhận</label>
                  <input aria-label="Ngày ghi nhận" type="date" value={recordDate} onChange={event => setRecordDate(event.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Luồng vận hành</label>
                  <select aria-label="Luồng vận hành" value={formData.service_stream} onChange={event => setFormData({ ...formData, service_stream: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
                    <option value="GENERAL">Kinh doanh thường</option>
                    <option value="THERAPEUTIC">Suất ăn bệnh lý</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Tổ thực hiện</label>
                <select aria-label="Tổ thực hiện" value={formData.station} onChange={event => setFormData({ ...formData, station: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
                  {STATIONS.map(station => <option key={station} value={station}>{station}</option>)}
                </select>
              </div>
              {productionBatches.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Liên kết lệnh nấu</label>
                  <select aria-label="Liên kết lệnh nấu" value={formData.production_batch_id} onChange={event => setFormData({ ...formData, production_batch_id: event.target.value })} className="w-full px-3 py-2 border rounded-lg outline-none">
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
                <select aria-label="Loại thất thoát" value={formData.item_type} onChange={e => setFormData({...formData, item_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none">
                  <option value="INGREDIENT">Nguyên liệu thô (Hỏng, Hết hạn)</option>
                  <option value="COOKED_MEAL">Suất ăn đã nấu (Thừa, Đổi món)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Chọn mặt hàng</label>
                <select aria-label="Chọn mặt hàng" value={formData.product_id} onChange={e => setFormData({...formData, product_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" required>
                  <option value="">-- Chọn nguyên liệu/món --</option>
                  {ingredients.map(p => (
                    <option key={p.ingredient_id} value={p.ingredient_id}>{p.item_name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Số lượng</label>
                  <input aria-label="Số lượng" type="number" step="0.1" value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none" placeholder="VD: 2" required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-600 mb-1">Lý do</label>
                  <select aria-label="Lý do" value={formData.reason_category} onChange={e => setFormData({...formData, reason_category: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none">
                    <option value="OVERCOOKED">Nấu dư / Thừa</option>
                    <option value="CHANGED_ORDER">Bệnh nhân đổi món</option>
                    <option value="EXPIRED">Hỏng / Hết hạn</option>
                    <option value="OTHER">Lý do khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-600 mb-1">Ghi chú thêm</label>
                <textarea aria-label="Ghi chú thêm" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none h-20" placeholder="Chi tiết nguyên nhân..."></textarea>
              </div>

              <div className="pt-2 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 flex-1 px-4 py-2 border rounded-lg font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={isSaving} className="max-md:min-h-11 flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 flex justify-center items-center gap-2">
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