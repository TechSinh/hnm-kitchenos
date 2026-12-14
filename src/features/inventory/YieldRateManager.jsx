import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Calculator, Plus, Search, Loader2, X, 
  AlertTriangle, CheckCircle2, 
  Trash2, Edit2, Scale
} from 'lucide-react';
import { confirmAction } from '../../components/ui/ConfirmDialog';

// Ngưỡng cảnh báo: Nếu Yield Rate < 75% thì hiển thị cảnh báo đỏ
const WARNING_THRESHOLD = 75; 

const INITIAL_FORM_DATA = {
  material_name: '',
  gross_quantity: '',
  net_quantity: '',
  unit: 'Gram'
};

export default function YieldRateManager() {
  const { role } = useAuth();
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [boms, setBoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);

  // --- FETCH DATA ---
  const fetchBoms = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_dish_boms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBoms(data || []);
    } catch (err) {
      console.error('Lỗi tải định mức:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoms();
  }, []);

  // --- COMPUTED DATA (Tính toán nháp trong lúc nhập liệu) ---
  const previewYieldRate = useMemo(() => {
    const gross = Number(formData.gross_quantity);
    const net = Number(formData.net_quantity);
    if (gross > 0 && net > 0) {
      if (net > gross) return null; // Lỗi logic
      return ((net / gross) * 100).toFixed(1);
    }
    return null;
  }, [formData.gross_quantity, formData.net_quantity]);

  // --- FILTER & STATS ---
  const filteredBoms = useMemo(() => {
    if (!searchTerm) return boms;
    return boms.filter(b => b.material_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [boms, searchTerm]);

  const stats = useMemo(() => {
    const total = boms.length;
    const warningCount = boms.filter(b => Number(b.yield_rate) < WARNING_THRESHOLD).length;
    const avgYield = total > 0 
      ? (boms.reduce((sum, b) => sum + Number(b.yield_rate), 0) / total).toFixed(1)
      : 0;
    return { total, warningCount, avgYield };
  }, [boms]);

  // --- HANDLERS ---
  const handleOpenModal = (bom = null) => {
    if (bom) {
      setEditingId(bom.id);
      setFormData({
        material_name: bom.material_name,
        gross_quantity: bom.gross_quantity,
        net_quantity: bom.net_quantity,
        unit: bom.unit
      });
    } else {
      setEditingId(null);
      setFormData(INITIAL_FORM_DATA);
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.material_name || !formData.gross_quantity || !formData.net_quantity) {
      toast.error('Vui lòng nhập đầy đủ thông tin');
      return;
    }

    const gross = Number(formData.gross_quantity);
    const net = Number(formData.net_quantity);

    if (net > gross) {
      toast.error('Lỗi: Số lượng sau sơ chế (Net) không thể lớn hơn số lượng ban đầu (Gross)!');
      return;
    }

    setSubmitting(true);
    try {
      // LƯU Ý: Không truyền yield_rate vào payload vì Database đã tự động tính (Generated Column)
      const payload = {
        material_name: formData.material_name,
        gross_quantity: gross,
        net_quantity: net,
        unit: formData.unit
      };

      if (editingId) {
        const { error } = await supabase.from('hnm_dish_boms').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Đã cập nhật định mức!');
      } else {
        const { error } = await supabase.from('hnm_dish_boms').insert([payload]);
        if (error) throw error;
        toast.success('Đã thêm định mức mới!');
      }
      
      setIsModalOpen(false);
      fetchBoms();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa!');
    if (!(await confirmAction('Bạn có chắc chắn muốn xóa định mức này?'))) return;
    try {
      const { error } = await supabase.from('hnm_dish_boms').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa định mức');
      fetchBoms();
    } catch (err) {
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  // --- UI HELPERS: HIỂN THỊ THANH TIẾN TRÌNH YIELD RATE ---
  const renderYieldBar = (rate) => {
    const val = Number(rate);
    let colorClass = 'bg-emerald-500';
    let textClass = 'text-emerald-700';
    let bgClass = 'bg-emerald-100';

    if (val < WARNING_THRESHOLD) {
      colorClass = 'bg-red-500';
      textClass = 'text-red-700';
      bgClass = 'bg-red-100';
    } else if (val < 85) {
      colorClass = 'bg-amber-500';
      textClass = 'text-amber-700';
      bgClass = 'bg-amber-100';
    }

    return (
      <div className="w-full">
        <div className="flex justify-between items-center mb-1">
          <span className={`text-sm font-bold ${textClass}`}>{val}%</span>
          {val < WARNING_THRESHOLD && <AlertTriangle size={14} className="text-red-500" />}
        </div>
        <div className={`w-full h-2 rounded-full overflow-hidden ${bgClass}`}>
          <div className={`h-full ${colorClass}`} style={{ width: `${val}%` }}></div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="text-blue-600" /> Định mức Hao hụt (Yield Rate)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kiểm soát tỷ lệ hao hụt nguyên liệu thô sau sơ chế (BOM)</p>
        </div>
        {isAdmin && (
          <button 
            onClick={() => handleOpenModal()}
            className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
          >
            <Plus size={18} /> Thêm Định mức
          </button>
        )}
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số nguyên liệu</p>
          <p className="text-2xl font-black text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-blue-50 p-5 rounded-2xl shadow-sm border border-blue-200">
          <p className="text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wide flex items-center gap-1">
            <CheckCircle2 size={14}/> Tỷ lệ sử dụng trung bình
          </p>
          <p className="text-2xl font-black text-blue-700">{stats.avgYield}%</p>
        </div>
        <div className={`p-5 rounded-2xl shadow-sm border ${stats.warningCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
          <p className={`text-xs font-semibold mb-1 uppercase tracking-wide flex items-center gap-1 ${stats.warningCount > 0 ? 'text-red-600' : 'text-slate-500'}`}>
            <AlertTriangle size={14}/> Cảnh báo hao hụt cao
          </p>
          <p className={`text-2xl font-black ${stats.warningCount > 0 ? 'text-red-700' : 'text-slate-800'}`}>{stats.warningCount} nguyên liệu</p>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm tên nguyên liệu..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Nguyên liệu</th>
                <th className="p-4 font-semibold text-right">KL Ban đầu (Gross)</th>
                <th className="p-4 font-semibold text-right">KL Sơ chế (Net)</th>
                <th className="p-4 font-semibold text-center w-64">Tỷ lệ sử dụng (Yield)</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-blue-600" size={24} />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredBoms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-400">
                    <Scale size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có dữ liệu định mức hao hụt.
                  </td>
                </tr>
              ) : (
                filteredBoms.map((bom) => (
                  <tr key={bom.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{bom.material_name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">ĐVT: {bom.unit}</div>
                    </td>
                    <td className="p-4 text-right font-semibold text-slate-600">
                      {Number(bom.gross_quantity).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-4 text-right font-bold text-blue-600">
                      {Number(bom.net_quantity).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-4">
                      {renderYieldBar(bom.yield_rate)}
                      {Number(bom.yield_rate) < WARNING_THRESHOLD && (
                         <p className="text-xs text-red-500 font-semibold mt-1">Hao hụt vượt mức cho phép!</p>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => handleOpenModal(bom)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Sửa">
                          <Edit2 size={18} />
                        </button>
                        {isAdmin && (
                          <button onClick={() => handleDelete(bom.id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Calculator className="text-blue-400" /> 
                {editingId ? 'Sửa Định mức' : 'Thêm Định mức Hao hụt'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tên nguyên liệu <span className="text-red-500">*</span></label>
                <input aria-label="Tên nguyên liệu" 
                  type="text" 
                  value={formData.material_name}
                  onChange={(e) => setFormData({...formData, material_name: e.target.value})}
                  placeholder="VD: Thịt bò, Rau muống, Cá basa..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Cân nặng Ban đầu (Gross) <span className="text-red-500">*</span></label>
                  <input aria-label="Cân nặng Ban đầu (Gross)" 
                    type="number" 
                    value={formData.gross_quantity}
                    onChange={(e) => setFormData({...formData, gross_quantity: e.target.value})}
                    placeholder="VD: 1000"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Sau sơ chế (Net) <span className="text-red-500">*</span></label>
                  <input aria-label="Sau sơ chế (Net)" 
                    type="number" 
                    value={formData.net_quantity}
                    onChange={(e) => setFormData({...formData, net_quantity: e.target.value})}
                    placeholder="VD: 800"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-blue-600 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Đơn vị tính (ĐVT)</label>
                <select aria-label="Đơn vị tính (ĐVT)" 
                  value={formData.unit}
                  onChange={(e) => setFormData({...formData, unit: e.target.value})}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Gram">Gram (g)</option>
                  <option value="Kg">Kilogram (kg)</option>
                  <option value="Lít">Lít (l)</option>
                  <option value="Con">Con</option>
                  <option value="Bó">Bó</option>
                </select>
              </div>

              {/* PREVIEW TỶ LỆ NGAY TRONG MODAL */}
              <div className={`p-4 rounded-xl border ${previewYieldRate !== null ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-200'}`}>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-600">Tỷ lệ sử dụng dự kiến:</span>
                  {previewYieldRate !== null ? (
                    <span className={`text-xl font-black ${Number(previewYieldRate) < WARNING_THRESHOLD ? 'text-red-600' : 'text-emerald-600'}`}>
                      {previewYieldRate}%
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-red-500 flex items-center gap-1"><AlertTriangle size={14}/> Dữ liệu không hợp lệ</span>
                  )}
                </div>
                {previewYieldRate !== null && Number(previewYieldRate) < WARNING_THRESHOLD && (
                  <p className="text-xs text-red-500 mt-2 font-medium">Cảnh báo: Tỷ lệ này thấp hơn tiêu chuẩn ({WARNING_THRESHOLD}%). Vui lòng kiểm tra lại quy trình sơ chế!</p>
                )}
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition">Hủy</button>
              <button 
                onClick={handleSave}
                disabled={submitting || previewYieldRate === null}
                className="max-md:min-h-11 px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                {submitting ? <Loader2 className="animate-spin" size={18} /> : null}
                {submitting ? 'Đang lưu...' : 'Lưu Định mức'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}