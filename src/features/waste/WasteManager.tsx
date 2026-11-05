import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Search, Plus, RefreshCw, AlertTriangle, 
  TrendingDown, X, Save, Loader2, FileSpreadsheet
} from 'lucide-react';
import * as XLSX from 'xlsx';

const STATIONS = [
  'Bếp cơm', 'Bếp cháo', 'Bếp bún - phở', 'Bếp bún chả',
  'Bếp bánh bao', 'Kho nguyên liệu', 'Bếp suất ăn bệnh lý'
];

export default function WasteManager() {
  const { user } = useAuth();
  const [wastes, setWastes] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [productionBatches, setProductionBatches] = useState<any[]>([]);
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dateFilter, setDateFilter] = useState(() => new Date().toISOString().slice(0, 10));
  const [streamFilter, setStreamFilter] = useState('ALL');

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

  useEffect(() => {
    fetchWastes();
    fetchProducts();
    fetchProductionBatches();
  }, []);

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('product_id, product_name, import_price, unit');
    setProducts(data || []);
  };

  const fetchWastes = async () => {
    setLoading(true);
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

      setWastes(data || []);
      
      // Tính toán thống kê
      if (data && data.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        const todayRecords = data.filter(w => w.record_date === today);
        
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
      }
    } catch (err: any) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProductionBatches = async () => {
    const { data } = await supabase
      .from('production_batches')
      .select('*')
      .eq('batch_date', recordDate)
      .order('created_at', { ascending: false });
    setProductionBatches(data || []);
  };

  useEffect(() => {
    fetchProductionBatches();
  }, [recordDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.product_id || !formData.quantity) {
      toast.error('Vui lòng chọn mặt hàng và nhập số lượng!');
      return;
    }

    setIsSaving(true);
    try {
      const selectedProd = products.find(p => p.product_id === formData.product_id);
      const estimatedLoss = (selectedProd?.import_price || 0) * parseFloat(formData.quantity);

      const { error } = await supabase.from('waste_records').insert([{
        item_type: formData.item_type,
        product_id: formData.product_id,
        quantity: parseFloat(formData.quantity),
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

      toast.success('Đã ghi nhận hao hụt!');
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
      fetchWastes();
    } catch (err: any) {
      toast.error('Lỗi khi lưu: ' + err.message);
    } finally {
      setIsSaving(false);
    }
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

  const exportWasteReport = () => {
    const rows = filteredWastes.map((waste) => ({
      Ngày: waste.record_date || '',
      'Loại thất thoát': waste.item_type === 'COOKED_MEAL' ? 'Suất ăn đã nấu' : 'Nguyên liệu thô',
      'Nguyên liệu/Món': waste.products?.product_name || '',
      'Số lượng': waste.quantity || 0,
      'Đơn vị': waste.unit || '',
      'Lý do': getReasonLabel(waste.reason_category),
      'Thiệt hại (đ)': waste.estimated_loss_value || 0,
      'Ghi chú': waste.notes || '',
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Hao hụt');
    XLSX.writeFile(workbook, `Bao_cao_hao_hut_${dateFilter}.xlsx`);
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
          <button onClick={fetchWastes} className="flex items-center gap-2 bg-white border px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition">
            <RefreshCw size={18} /> Làm mới
          </button>
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition shadow-sm">
            <Plus size={18} /> Ghi nhận Hao hụt
          </button>
        </div>
      </div>

      {/* THỐNG KÊ (CARDS) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
          <p className="text-sm font-semibold text-red-600 mb-1">TỔNG THIỆT HẠI HÔM NAY</p>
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
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {loading ? (
              <tr><td colSpan={6} className="p-10 text-center text-slate-400"><Loader2 className="animate-spin mx-auto mb-2"/> Đang tải dữ liệu...</td></tr>
            ) : filteredWastes.length === 0 ? (
              <tr><td colSpan={6} className="p-10 text-center text-slate-400">Chưa có dữ liệu hao hụt.</td></tr>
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
                    {new Intl.NumberFormat('vi-VN').format(w.estimated_loss_value)} đ
                  </td>
                  <td className="p-4 text-slate-500 italic max-w-[200px] truncate" title={w.notes}>{w.notes || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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