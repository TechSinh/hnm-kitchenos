import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Thermometer, Plus, Search, Loader2, X, 
  CheckCircle2, AlertTriangle, FileSignature, 
  Filter, ShieldAlert, Snowflake, Flame
} from 'lucide-react';
import SopQuickReference from '../../components/SopQuickReference';

// Danh mục các điểm kiểm soát (Checkpoint) và ngưỡng tiêu chuẩn
const CHECKPOINTS = [
  { name: 'Tủ đông B1 (Trữ đông)', min: -20, max: -18 },
  { name: 'Tủ mát sơ chế (Thịt/Rau)', min: 2, max: 8 },
  { name: 'Tủ mát lưu mẫu thức ăn', min: 2, max: 8 },
  { name: 'Nhiệt độ tâm thức ăn (Nấu chín)', min: 70, max: 100 },
  { name: 'Khu vực bảo quản khô', min: 18, max: 28 }
];
const BATCH_CCP_CHECKPOINT = 'Nhiệt độ tâm thức ăn (Nấu chín)';

const INITIAL_FORM_DATA = {
  checkpoint_name: CHECKPOINTS[0].name,
  target_min: CHECKPOINTS[0].min,
  target_max: CHECKPOINTS[0].max,
  recorded_value: '',
  corrective_action: '',
  recorded_by_name: '',
  production_batch_id: ''
};

export default function CCPMonitor() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL'); // ALL, COMPLIANT, VIOLATION

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [productionBatches, setProductionBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [batchLoadError, setBatchLoadError] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  // --- FETCH DATA ---
  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_ccp_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      console.error('Lỗi tải nhật ký CCP:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // --- COMPUTED DATA ---
  const isViolation = useMemo(() => {
    if (!formData.recorded_value) return false;
    const val = Number(formData.recorded_value);
    return val < formData.target_min || val > formData.target_max;
  }, [formData.recorded_value, formData.target_min, formData.target_max]);

  const stats = useMemo(() => {
    return {
      total: logs.length,
      compliant: logs.filter(log => log.is_compliant).length,
      violations: logs.filter(log => !log.is_compliant).length
    };
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchSearch = 
        log.checkpoint_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.corrective_action && log.corrective_action.toLowerCase().includes(searchTerm.toLowerCase()));
      
      let matchStatus = true;
      if (filterStatus === 'COMPLIANT') matchStatus = log.is_compliant === true;
      if (filterStatus === 'VIOLATION') matchStatus = log.is_compliant === false;

      return matchSearch && matchStatus;
    });
  }, [logs, searchTerm, filterStatus]);

  // --- HANDLERS ---
  const handleCheckpointChange = (e) => {
    const selected = CHECKPOINTS.find(c => c.name === e.target.value);
    setFormData({
      ...formData,
      checkpoint_name: selected.name,
      target_min: selected.min,
      target_max: selected.max
    });
  };

  const handleOpenModal = async () => {
    setFormData({
      ...INITIAL_FORM_DATA,
      recorded_by_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
    });
    setBatchLoadError(false);
    setIdempotencyKey(crypto.randomUUID());
    setLoadingBatches(true);
    setIsModalOpen(true);
    try {
      const { data, error } = await supabase
        .from('production_batches')
        .select('batch_id, dish_name, batch_date, status')
        .in('status', ['PENDING', 'PREPARING', 'PACKAGED'])
        .order('batch_date', { ascending: false });
      if (error) throw error;
      setProductionBatches(data || []);
    } catch (err) {
      setBatchLoadError(true);
      setProductionBatches([]);
      toast.error(`Không tải được mẻ sản xuất để liên kết CCP: ${err.message}`);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleSave = async () => {
    if (!formData.recorded_value) {
      toast.error('Vui lòng nhập nhiệt độ thực tế');
      return;
    }
    if (formData.checkpoint_name === BATCH_CCP_CHECKPOINT && batchLoadError) {
      toast.error('Không thể ghi CCP món chín khi chưa tải được danh sách mẻ Bếp B1.');
      return;
    }
    if (formData.checkpoint_name === BATCH_CCP_CHECKPOINT && !formData.production_batch_id) {
      toast.error('Vui lòng liên kết phép đo nhiệt độ món chín với mẻ Bếp B1.');
      return;
    }
    if (isViolation && !formData.corrective_action.trim()) {
      toast.error('Nhiệt độ không đạt chuẩn, bắt buộc phải nhập Hành động khắc phục!');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        p_idempotency_key: idempotencyKey,
        p_checkpoint_name: formData.checkpoint_name,
        p_target_min: Number(formData.target_min),
        p_target_max: Number(formData.target_max),
        p_recorded_value: Number(formData.recorded_value),
        p_is_compliant: !isViolation,
        p_corrective_action: isViolation ? formData.corrective_action.trim() : null,
        p_production_batch_id: formData.production_batch_id || null
      };

      const { error } = await supabase.rpc('fn_record_ccp_log', payload);

      if (error) throw error;

      toast.success('Đã ghi nhận nhiệt độ!');
      setIsModalOpen(false);
      fetchLogs();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // --- UI HELPERS ---
  const getIconForCheckpoint = (name) => {
    if (name.includes('đông')) return <Snowflake className="text-blue-500" size={20} />;
    if (name.includes('Nấu chín')) return <Flame className="text-orange-500" size={20} />;
    return <Thermometer className="text-emerald-500" size={20} />;
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Thermometer className="text-blue-600" /> Kiểm soát Nhiệt độ (CCP)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Nhật ký giám sát nhiệt độ tủ đông, tủ mát và tâm thức ăn (HACCP)</p>
        </div>
        <button 
          onClick={handleOpenModal}
          className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
        >
          <Plus size={18} /> Ghi nhận Nhiệt độ
        </button>
      </div>

      <SopQuickReference context="Giám sát CCP" />

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số lần đo</p>
          <p className="text-2xl font-black text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl shadow-sm border border-emerald-200">
          <p className="text-xs font-semibold text-emerald-600 mb-1 uppercase tracking-wide flex items-center gap-1">
            <CheckCircle2 size={14}/> Đạt chuẩn
          </p>
          <p className="text-2xl font-black text-emerald-700">{stats.compliant}</p>
        </div>
        <div className="bg-red-50 p-5 rounded-2xl shadow-sm border border-red-200">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1">
            <ShieldAlert size={14}/> Vi phạm (Cần xử lý)
          </p>
          <p className="text-2xl font-black text-red-700">{stats.violations}</p>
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
              placeholder="Tìm tên tủ, hành động khắc phục..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-500" />
            <select aria-label="Chọn giá trị lọc" 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="COMPLIANT">Đạt chuẩn</option>
              <option value="VIOLATION">Vi phạm</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Thời gian</th>
                <th className="p-4 font-semibold">Điểm kiểm soát</th>
                <th className="p-4 font-semibold text-center">Ngưỡng (Min - Max)</th>
                <th className="p-4 font-semibold text-center">Nhiệt độ thực tế</th>
                <th className="p-4 font-semibold">Đánh giá</th>
                <th className="p-4 font-semibold">Người đo</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-blue-600" size={24} />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <Thermometer size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có dữ liệu kiểm soát nhiệt độ.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className={`border-b border-slate-100 hover:bg-slate-50 transition ${!log.is_compliant ? 'bg-red-50/30' : ''}`}>
                    <td className="p-4 text-xs text-slate-600">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        {getIconForCheckpoint(log.checkpoint_name)}
                        {log.checkpoint_name}
                      </div>
                    </td>
                    <td className="p-4 text-center font-mono text-xs font-semibold text-slate-500">
                      {log.target_min}°C - {log.target_max}°C
                    </td>
                    <td className="p-4 text-center">
                      <span className={`text-lg font-black ${log.is_compliant ? 'text-emerald-600' : 'text-red-600'}`}>
                        {log.recorded_value}°C
                      </span>
                    </td>
                    <td className="p-4">
                      {log.is_compliant ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 size={12}/> Đạt chuẩn
                        </span>
                      ) : (
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                            <AlertTriangle size={12}/> Vi phạm
                          </span>
                          <span className="text-xs text-red-600 max-w-[200px] whitespace-normal leading-tight italic">
                            KP: {log.corrective_action}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-xs text-slate-600 flex items-center gap-1 mt-2">
                      <FileSignature size={12} /> {log.recorded_by ? 'Nhân viên' : 'Hệ thống'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL GHI NHẬN */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Thermometer className="text-blue-400" /> Ghi nhận Nhiệt độ
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Chọn Điểm kiểm soát <span className="text-red-500">*</span></label>
                <select aria-label="Chọn Điểm kiểm soát" 
                  value={formData.checkpoint_name}
                  onChange={handleCheckpointChange}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {CHECKPOINTS.map(cp => (
                    <option key={cp.name} value={cp.name}>{cp.name}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1">
                  Ngưỡng nhiệt độ tiêu chuẩn: <strong>{formData.target_min}°C</strong> đến <strong>{formData.target_max}°C</strong>
                </p>
              </div>

              {(formData.checkpoint_name === BATCH_CCP_CHECKPOINT || formData.production_batch_id) && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Mẻ Bếp B1{formData.checkpoint_name === BATCH_CCP_CHECKPOINT && <span className="text-red-500"> *</span>}
                  </label>
                  <select aria-label="Chọn giá trị lọc"
                    value={formData.production_batch_id}
                    onChange={(e) => setFormData({ ...formData, production_batch_id: e.target.value })}
                    disabled={loadingBatches || batchLoadError}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm disabled:bg-slate-100"
                    required={formData.checkpoint_name === BATCH_CCP_CHECKPOINT}
                  >
                    <option value="">{loadingBatches ? 'Đang tải mẻ sản xuất...' : 'Chọn mẻ sản xuất'}</option>
                    {productionBatches.map((batch) => (
                      <option key={batch.batch_id} value={batch.batch_id}>
                        {batch.dish_name} · {batch.batch_date} · {batch.status}
                      </option>
                    ))}
                  </select>
                  {formData.checkpoint_name === BATCH_CCP_CHECKPOINT && (
                    <p className="mt-1 text-xs text-slate-500">CCP nhiệt độ món chín phải gắn với đúng mẻ để chốt chặn bàn giao kiểm tra được.</p>
                  )}
                  {batchLoadError && <p className="mt-1 text-xs text-red-600">Không lưu được phép đo gắn mẻ cho đến khi tải danh sách thành công.</p>}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Nhiệt độ thực tế đo được (°C) <span className="text-red-500">*</span></label>
                <input aria-label="Nhiệt độ thực tế đo được (°C)" 
                  type="number" 
                  step="0.1"
                  value={formData.recorded_value}
                  onChange={(e) => setFormData({...formData, recorded_value: e.target.value})}
                  placeholder={`Nhập từ ${formData.target_min} đến ${formData.target_max}`}
                  className={`w-full border rounded-xl px-3 py-2.5 text-lg font-bold outline-none transition-colors ${
                    isViolation ? 'border-red-400 focus:ring-2 focus:ring-red-500 bg-red-50 text-red-700' : 'border-slate-300 focus:ring-2 focus:ring-blue-500 text-slate-800'
                  }`}
                />
              </div>

              {isViolation && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-2 text-red-700 font-bold mb-2">
                    <AlertTriangle size={18} /> CẢNH BÁO: Nhiệt độ vượt ngưỡng an toàn!
                  </div>
                  <label className="block text-sm font-semibold text-red-800 mb-1">Hành động khắc phục (Bắt buộc) <span className="text-red-500">*</span></label>
                  <textarea aria-label="Hành động khắc phục (Bắt buộc)" 
                    rows={2}
                    value={formData.corrective_action}
                    onChange={(e) => setFormData({...formData, corrective_action: e.target.value})}
                    placeholder="VD: Đã kiểm tra lại cửa tủ, gọi thợ sửa, chuyển hàng sang tủ khác..."
                    className="w-full border border-red-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Người thực hiện</label>
                <input aria-label="Người thực hiện" 
                  type="text" 
                  value={formData.recorded_by_name}
                  readOnly
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button 
                onClick={handleSave}
                disabled={submitting || (isViolation && !formData.corrective_action.trim())}
                className="max-md:min-h-11 px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {submitting && <Loader2 className="animate-spin" size={18} />} Lưu Nhật ký
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}