import { useState, useEffect, useMemo } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import SopQuickReference from '../../components/SopQuickReference';
import { validateInspection } from './foodSafetyRules.mjs';
import { disposeMockInspection, getMockInspections, getMockLogs, saveMockInspection } from './foodSafetyMockStore.mjs';
import { 
  ClipboardCheck, Plus, Search, Loader2, X, 
  CheckCircle2, AlertTriangle, Thermometer, Scale, 
  Clock, FileSignature, Box
} from 'lucide-react';

const INITIAL_FORM_DATA = {
  step_type: 1,
  dish_name: '',
  production_batch_id: '',
  sample_box_code: '',
  sample_weight_ml: '150',
  storage_temp: '4',
  inspector_signature: '',
  sampleType: 'SOLID',
  sealed: false,
  foodType: 'MEAT_FISH',
  coreTemp: '',
  holdingTemp: '',
  thawLogId: '',
  sensory: false,
  coldTemperature: false,
  documents: false,
  expiry: false
};

const mockBatches = [{ batch_id: 'mock-batch-qa', dish_name: 'Món ăn mẫu', batch_date: new Date().toISOString().slice(0, 10), status: 'PACKAGED' }];

export default function ThreeStepInspector() {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStep, setFilterStep] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [productionBatches, setProductionBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [batchLoadError, setBatchLoadError] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [disposalKeys, setDisposalKeys] = useState({});
  const [thawLogs, setThawLogs] = useState([]);

  // --- FETCH DATA ---
  const fetchInspections = async () => {
    setLoading(true);
    try {
      if (isMockDataEnabled) {
        setInspections(getMockInspections().reverse());
        return;
      }
      const { data, error } = await supabase
        .from('hnm_three_step_inspections')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInspections(data || []);
    } catch (err) {
      console.error('Lỗi tải sổ kiểm thực:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInspections();
    const fetchThawLogs = async () => {
      if (isMockDataEnabled) {
        setThawLogs(getMockLogs().filter(log => log.log_type === 'THAW').reverse());
        return;
      }
      const { data, error } = await supabase.from('hnm_food_safety_logs').select('id,data,note,created_at').eq('log_type', 'THAW').order('created_at', { ascending: false }).limit(100);
      if (error) toast.error(`Không tải được ghi chú rã đông C.5.05-BM: ${error.message}`);
      else setThawLogs(data || []);
    };
    fetchThawLogs();
  }, []);

  // --- FILTER DATA ---
  const filteredInspections = useMemo(() => {
    return inspections.filter(item => {
      const matchSearch = 
        item.dish_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.sample_box_code && item.sample_box_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        item.inspector_signature.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStep = filterStep === 'ALL' || item.step_type.toString() === filterStep;
      
      return matchSearch && matchStep;
    });
  }, [inspections, searchTerm, filterStep]);

  // --- HANDLERS ---
  const handleOpenModal = async () => {
    setFormData(INITIAL_FORM_DATA);
    setBatchLoadError(false);
    setIdempotencyKey(crypto.randomUUID());
    setLoadingBatches(true);
    setIsModalOpen(true);
    try {
      if (isMockDataEnabled) {
        setProductionBatches(mockBatches);
        return;
      }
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
      toast.error(`Không tải được mẻ sản xuất để liên kết kiểm thực: ${err.message}`);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleSave = async () => {
    if (batchLoadError) {
      toast.error('Không thể ghi kiểm thực khi chưa tải được danh sách mẻ Bếp B1.');
      return;
    }
    if (!formData.dish_name.trim() || !formData.inspector_signature.trim() || !formData.production_batch_id) {
      toast.error('Vui lòng chọn mẻ Bếp B1, nhập Tên món và Người kiểm tra.');
      return;
    }

    const details = {
      step: Number(formData.step_type),
      foodType: formData.foodType,
      coreTemp: formData.coreTemp,
      holdingTemp: formData.holdingTemp,
      sampleType: formData.sampleType,
      sampleAmount: formData.sample_weight_ml,
      storageTemp: formData.storage_temp,
      sealed: formData.sealed,
      sensory: formData.sensory,
      coldTemperature: formData.coldTemperature,
      documents: formData.documents,
      expiry: formData.expiry,
      thawLogId: Number(formData.step_type) === 2 ? formData.thawLogId : ''
    };
    const validationError = validateInspection(details);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        p_key: idempotencyKey,
        p_step: Number(formData.step_type),
        p_dish: formData.dish_name.trim(),
        p_batch: formData.production_batch_id,
        p_box: formData.sample_box_code.trim() || null,
        p_amount: Number(formData.sample_weight_ml),
        p_storage: Number(formData.storage_temp),
        p_signature: formData.inspector_signature.trim(),
        p_details: details
      };
      if (isMockDataEnabled) {
        saveMockInspection(payload);
      } else {
        const { error } = await supabase.rpc('fn_record_three_step_inspection_v2', payload);
        if (error) throw error;
      }

      toast.success('Đã ghi nhận vào Sổ kiểm thực 3 bước!');
      setIsModalOpen(false);
      fetchInspections();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisposeSample = async (id) => {
    if (!window.confirm('Xác nhận hủy mẫu lưu sau ít nhất 24 giờ?')) return;
    const disposalKey = disposalKeys[id] || crypto.randomUUID();
    if (!disposalKeys[id]) setDisposalKeys((keys) => ({ ...keys, [id]: disposalKey }));
    try {
      if (isMockDataEnabled) {
        disposeMockInspection(id, disposalKey);
      } else {
        const { error } = await supabase.rpc('fn_dispose_three_step_sample_v2', { p_id: id, p_key: disposalKey });
        if (error) throw error;
      }
      toast.success('Đã hủy mẫu lưu');
      setDisposalKeys((keys) => {
        const nextKeys = { ...keys };
        delete nextKeys[id];
        return nextKeys;
      });
      fetchInspections();
    } catch (err) {
      toast.error('Lỗi cập nhật: ' + err.message);
    }
  };

  // --- RENDER HELPERS ---
  const getStepBadge = (step) => {
    switch (step) {
      case 1: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">Bước 1: Trước chế biến</span>;
      case 2: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">Bước 2: Trong chế biến</span>;
      case 3: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700">Bước 3: Trước khi ăn</span>;
      default: return null;
    }
  };

  const checkIsExpired = (expiryTime) => {
    return new Date(expiryTime) < new Date();
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardCheck className="text-emerald-600" /> Sổ Kiểm thực 3 Bước & Lưu mẫu
          </h1>
          <p className="text-sm text-slate-500 mt-1">Tuân thủ QĐ 1246/QĐ-BYT (Lưu mẫu 24h, nhiệt độ 2-8°C)</p>
        </div>
        <button 
          onClick={handleOpenModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-emerald-200 transition flex items-center gap-2"
        >
          <Plus size={18} /> Ghi nhận Kiểm thực
        </button>
      </div>

      {!isMockDataEnabled && <SopQuickReference context="Kiểm thực 3 bước" />}
      {isMockDataEnabled && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">MOCK DATA — dữ liệu lưu trong bộ nhớ và sẽ mất khi tải lại trang.</p>}

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm tên món, mã hộp, người ký..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          
          <select 
            value={filterStep}
            onChange={(e) => setFilterStep(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">Tất cả các bước</option>
            <option value="1">Bước 1: Trước chế biến</option>
            <option value="2">Bước 2: Trong chế biến</option>
            <option value="3">Bước 3: Trước khi ăn</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Món ăn & Bước</th>
                <th className="p-4 font-semibold">Thông tin Lưu mẫu</th>
                <th className="p-4 font-semibold">Điều kiện bảo quản</th>
                <th className="p-4 font-semibold">Hạn lưu mẫu</th>
                <th className="p-4 font-semibold text-center">Trạng thái</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-emerald-600" size={24} />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredInspections.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <ClipboardCheck size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có dữ liệu kiểm thực.
                  </td>
                </tr>
              ) : (
                filteredInspections.map((item) => {
                  const isExpired = checkIsExpired(item.expiry_time);
                  
                  return (
                    <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="p-4">
                        <div className="font-bold text-slate-800 mb-1">{item.dish_name}</div>
                        {getStepBadge(item.step_type)}
                        {item.inspection_details && item.step_type === 2 && <div className="mt-1 text-xs">Nhiệt độ tâm: {item.inspection_details.coreTemp}°C</div>}
                        {item.inspection_details && item.step_type === 3 && <div className="mt-1 text-xs">Giữ nóng: {item.inspection_details.holdingTemp}°C</div>}
                        {item.thaw_log_id && <div className="mt-1 whitespace-normal text-xs">{thawLogs.find(log => log.id === item.thaw_log_id)?.note || 'Không tải được ghi chú rã đông đã liên kết.'}</div>}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 mb-1 text-slate-700 font-semibold">
                          <Box size={14} className="text-slate-400" /> {item.sample_box_code || 'Không có hộp'}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Scale size={14} /> Khối lượng: <span className="font-semibold">{item.sample_weight_ml} {item.sample_type === 'SOLID' ? 'g' : item.sample_type === 'LIQUID' ? 'ml' : 'g/ml (chưa phân loại)'}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className={`flex items-center gap-2 text-sm font-bold ${
                          Number(item.storage_temp) < 2 || Number(item.storage_temp) > 8 ? 'text-red-600' : 'text-emerald-600'
                        }`}>
                          <Thermometer size={16} /> {item.storage_temp}°C
                        </div>
                        {(Number(item.storage_temp) < 2 || Number(item.storage_temp) > 8) && (
                          <div className="text-[10px] text-red-500 mt-1 flex items-center gap-1 font-semibold"><AlertTriangle size={12}/> Sai quy chuẩn (2-8°C)</div>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold mb-1">
                          <Clock size={14} /> {new Date(item.expiry_time).toLocaleString('vi-VN')}
                        </div>
                        <div className={`text-[10px] font-bold ${isExpired ? 'text-red-500' : 'text-blue-500'}`}>
                          {isExpired ? 'Đã hết hạn lưu mẫu' : 'Đang trong thời gian lưu'}
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        {item.status === 'Disposed' ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">Đã hủy mẫu</span>
                        ) : isExpired ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200">Chờ hủy mẫu</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                            <CheckCircle2 size={12}/> Đang lưu
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 italic">
                            <FileSignature size={12} /> {item.inspector_signature}
                          </div>
                          {item.status === 'Storing' && (isExpired || item.status === 'Incidents') && (
                            <button 
                              onClick={() => handleDisposeSample(item.id)}
                              className="px-3 py-1 bg-red-50 text-red-600 text-[11px] font-bold rounded-lg border border-red-200 hover:bg-red-100 transition"
                            >
                              Hủy mẫu
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM MỚI */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden my-8">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ClipboardCheck className="text-emerald-400" /> Ghi nhận Kiểm thực
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mẻ sản xuất Bếp B1 <span className="text-red-500">*</span></label>
                <select
                  value={formData.production_batch_id}
                  onChange={(e) => {
                    const batch = productionBatches.find((item) => item.batch_id === e.target.value);
                    setFormData({ ...formData, production_batch_id: e.target.value, dish_name: batch?.dish_name || formData.dish_name });
                  }}
                  disabled={loadingBatches || batchLoadError}
                  required
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="">{loadingBatches ? 'Đang tải mẻ sản xuất...' : 'Chọn mẻ sản xuất'}</option>
                  {productionBatches.map((batch) => (
                    <option key={batch.batch_id} value={batch.batch_id}>
                      {batch.dish_name} · {batch.batch_date} · {batch.status}
                    </option>
                  ))}
                </select>
                {batchLoadError && <p className="mt-1 text-xs text-red-600">Không thể ghi kiểm thực cho đến khi tải danh sách mẻ thành công.</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Bước kiểm thực <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setFormData({...formData, step_type: 1})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 1 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 1 (Trước CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 2})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 2 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 2 (Trong CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 3})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 3 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 3 (Trước ăn)</button>
                </div>
              </div>
              {formData.step_type === 1 && (
                <fieldset className="space-y-2 rounded-lg border p-3 text-sm">
                  <legend className="font-bold">Kiểm tra tiếp nhận</legend>
                  {[['sensory', 'Cảm quan'], ['coldTemperature', 'Nhiệt độ hàng lạnh'], ['documents', 'Hồ sơ pháp lý'], ['expiry', 'Hạn sử dụng']].map(([key, label]) => (
                    <label className="flex items-center gap-2" key={key}><input type="checkbox" checked={formData[key]} onChange={e => setFormData({ ...formData, [key]: e.target.checked })} />{label} đạt</label>
                  ))}
                </fieldset>
              )}
              {formData.step_type === 2 && (
                <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm">Nhóm món
                    <select className="w-full rounded-xl border p-2" value={formData.foodType} onChange={e => setFormData({ ...formData, foodType: e.target.value })}>
                      <option value="MEAT_FISH">Thịt / cá</option><option value="SOUP">Canh / súp</option>
                    </select>
                  </label>
                  <label className="text-sm">Nhiệt độ tâm (°C)
                    <input type="number" step="0.1" className="w-full rounded-xl border p-2" value={formData.coreTemp} onChange={e => setFormData({ ...formData, coreTemp: e.target.value })} />
                  </label>
                </div>
                <label className="block text-sm">Ghi chú rã đông Mẫu số 2 C.5.05-BM (tùy chọn)
                  <select className="w-full rounded-xl border p-2" value={formData.thawLogId} onChange={e => setFormData({ ...formData, thawLogId: e.target.value })}>
                    <option value="">Không liên kết</option>
                    {thawLogs.map(log => <option key={log.id} value={log.id}>{log.data.ingredient} — {log.note}</option>)}
                  </select>
                </label>
                </>
              )}
              {formData.step_type === 3 && (
                <label className="block text-sm">Nhiệt độ giữ nóng (°C)
                  <input type="number" step="0.1" className="w-full rounded-xl border p-2" value={formData.holdingTemp} onChange={e => setFormData({ ...formData, holdingTemp: e.target.value })} />
                </label>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tên món ăn <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={formData.dish_name}
                  onChange={(e) => setFormData({...formData, dish_name: e.target.value})}
                  placeholder="VD: Phở bò, Cháo xay..."
                  readOnly={Boolean(formData.production_batch_id)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none read-only:bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="text-sm">Loại mẫu
                  <select className="w-full rounded-xl border p-2" value={formData.sampleType} onChange={e => setFormData({ ...formData, sampleType: e.target.value })}>
                    <option value="SOLID">Đặc (g)</option><option value="LIQUID">Lỏng (ml)</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={formData.sealed} onChange={e => setFormData({ ...formData, sealed: e.target.checked })} />Đã niêm phong mẫu</label>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Mã hộp lưu mẫu</label>
                  <input 
                    type="text" 
                    value={formData.sample_box_code}
                    onChange={(e) => setFormData({...formData, sample_box_code: e.target.value})}
                    placeholder="VD: HOP-01"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Khối lượng (g/ml)</label>
                  <input 
                    type="number" 
                    value={formData.sample_weight_ml}
                    onChange={(e) => setFormData({...formData, sample_weight_ml: e.target.value})}
                    placeholder=">= 100g hoặc 150ml"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  {Number(formData.sample_weight_ml) < (formData.sampleType === 'SOLID' ? 100 : 150) && (
                    <p className="text-[10px] text-red-500 mt-1 font-semibold">Cảnh báo: Mẫu đặc từ 100g, mẫu lỏng từ 150ml.</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Nhiệt độ bảo quản (°C)</label>
                  <input 
                    type="number" 
                    value={formData.storage_temp}
                    onChange={(e) => setFormData({...formData, storage_temp: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Tiêu chuẩn: 2°C - 8°C</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Người kiểm thực (Ký tên) <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={formData.inspector_signature}
                    onChange={(e) => setFormData({...formData, inspector_signature: e.target.value})}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
              <span className="text-xs text-slate-500 italic flex items-center gap-1">
                <Clock size={14}/> Hệ thống tự động tính hạn lưu mẫu 24h.
              </span>
              <div className="flex gap-3">
                <button onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
                <button 
                  onClick={handleSave}
                  disabled={submitting}
                  className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting && <Loader2 className="animate-spin" size={18} />} Lưu Sổ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}