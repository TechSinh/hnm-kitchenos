import { useState, useEffect, useMemo } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import SopQuickReference from '../../components/SopQuickReference';
import { validateInspection } from './foodSafetyRules.mjs';
import { disposeMockInspection, getMockInspections, getMockLogs, saveMockInspection } from './foodSafetyMockStore.mjs';
import { 
  ClipboardCheck, Plus, Search, Loader2, X, 
  CheckCircle2, AlertTriangle, Thermometer, Scale, 
  Clock, FileSignature, Box, Printer,
  UploadCloud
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
  // Các tiêu chí đánh giá
  sensory: true,
  coldTemperature: true,
  documents: true,
  expiry: true,
  // 🟢 TIÊU CHÍ MỚI CHO BƯỚC 2 & 3
  separateTools: true, 
  timeUnder2Hours: true,
  // Mới
  rejectReason: '',
  evidence_url: ''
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

  // State cho Upload ảnh
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [printTarget, setPrintTarget] = useState(null);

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
      if (!error) setThawLogs(data || []);
    };
    fetchThawLogs();
  }, []);

  // --- FILTER DATA ---
  const filteredInspections = useMemo(() => {
    return inspections.filter(item => {
      const matchSearch = 
        (item.dish_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.sample_box_code && item.sample_box_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.inspector_signature || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStep = filterStep === 'ALL' || item.step_type.toString() === filterStep;
      
      return matchSearch && matchStep;
    });
  }, [inspections, searchTerm, filterStep]);

  // --- HANDLERS ---
  const handleOpenModal = async () => {
    setFormData(INITIAL_FORM_DATA);
    setImageFile(null);
    setImagePreview('');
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
      toast.error(`Không tải được mẻ sản xuất: ${err.message}`);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (batchLoadError) return toast.error('Lỗi tải mẻ Bếp B1.');
    if (!formData.dish_name.trim() || !formData.inspector_signature.trim() || !formData.production_batch_id) {
      return toast.error('Vui lòng chọn mẻ Bếp B1, nhập Tên món và Người kiểm tra.');
    }

    // Kiểm tra nếu có tiêu chí nào "Không đạt" thì bắt buộc nhập lý do
    const isStep1 = formData.step_type === 1;
    const hasReject = isStep1 && (!formData.sensory || !formData.coldTemperature || !formData.documents || !formData.expiry);
    if (hasReject && !formData.rejectReason.trim()) {
      return toast.error('Vui lòng nhập lý do Không đạt ở phần Kiểm tra tiếp nhận.');
    }

    setSubmitting(true);
    try {
      let uploadedUrl = formData.evidence_url;

      // 1. Upload ảnh nếu có
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('qa_evidences')
          .upload(fileName, imageFile);
          
        if (uploadError) throw new Error("Lỗi upload ảnh: " + uploadError.message);
        
        const { data: { publicUrl } } = supabase.storage.from('qa_evidences').getPublicUrl(fileName);
        uploadedUrl = publicUrl;
      }

      // 2. Chuẩn bị payload (Đã thêm 2 trường mới)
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
        separateTools: formData.separateTools, // 🟢 MỚI
        timeUnder2Hours: formData.timeUnder2Hours, // 🟢 MỚI
        rejectReason: formData.rejectReason,
        evidence_url: uploadedUrl,
        thawLogId: Number(formData.step_type) === 2 ? formData.thawLogId : ''
      };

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

      toast.success('Đã ghi nhận vào Sổ kiểm thực!');
      setIsModalOpen(false);
      fetchInspections();
    } catch (err) {
      toast.error(err.message);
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
      fetchInspections();
    } catch (err) {
      toast.error('Lỗi cập nhật: ' + err.message);
    }
  };

  const getStepBadge = (step) => {
    switch (step) {
      case 1: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">Bước 1: Trước chế biến</span>;
      case 2: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">Bước 2: Trong chế biến</span>;
      case 3: return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700">Bước 3: Trước khi ăn</span>;
      default: return null;
    }
  };

  const checkIsExpired = (expiryTime) => new Date(expiryTime) < new Date();
  const handlePrint = () => window.print();

  // Component con hiển thị nút Đạt / Không đạt
  const CriteriaToggle = ({ label, field }) => (
    <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <div className="flex gap-1">
        <button 
          type="button" 
          onClick={() => setFormData({...formData, [field]: true})}
          className={`px-3 py-1 rounded text-xs font-bold transition ${formData[field] ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'}`}
        >Đạt</button>
        <button 
          type="button" 
          onClick={() => setFormData({...formData, [field]: false})}
          className={`px-3 py-1 rounded text-xs font-bold transition ${!formData[field] ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-500'}`}
        >Lỗi</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10 relative">
      
      {/* CSS IN ẤN */}
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 15mm; }
          body * { visibility: hidden !important; }
          #print-modal, #print-modal * { visibility: visible !important; }
          #print-modal { position: absolute; left: 0; top: 0; width: 100%; background: white; }
          #print-modal .no-print { display: none !important; }
          #printable-area { 
            box-shadow: none !important; border: none !important; padding: 0 !important; margin: 0 !important;
            width: 100% !important; font-family: "Times New Roman", Times, serif !important;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardCheck className="text-emerald-600" /> Sổ Kiểm thực 3 Bước & Lưu mẫu
          </h1>
          <p className="text-sm text-slate-500 mt-1">Tuân thủ QĐ 1246/QĐ-BYT (Lưu mẫu 24h, nhiệt độ 2-8°C)</p>
        </div>
        <button onClick={handleOpenModal} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm flex items-center gap-2 transition">
          <Plus size={18} /> Ghi nhận Kiểm thực
        </button>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" placeholder="Tìm tên món, mã hộp, người ký..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none" />
          </div>
          <select value={filterStep} onChange={(e) => setFilterStep(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 outline-none">
            <option value="ALL">Tất cả các bước</option>
            <option value="1">Bước 1: Trước chế biến</option>
            <option value="2">Bước 2: Trong chế biến</option>
            <option value="3">Bước 3: Trước khi ăn</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase border-b border-slate-200">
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
              {filteredInspections.map((item) => {
                const isExpired = checkIsExpired(item.expiry_time);
                return (
                  <tr key={item.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4">
                      <div className="font-bold text-slate-800 mb-1">{item.dish_name}</div>
                      {getStepBadge(item.step_type)}
                      {item.inspection_details?.rejectReason && (
                        <div className="mt-1 text-xs text-red-600 font-bold bg-red-50 px-2 py-1 rounded inline-block">Lỗi: {item.inspection_details.rejectReason}</div>
                      )}
                    </td>
                    <td className="p-4">
                      {item.step_type === 3 ? (
                        <>
                          <div className="flex items-center gap-2 mb-1 text-slate-700 font-semibold"><Box size={14} className="text-slate-400" /> {item.sample_box_code || 'Không có hộp'}</div>
                          <div className="flex items-center gap-2 text-xs text-slate-500"><Scale size={14} /> KL: <span className="font-semibold">{item.sample_weight_ml} {item.sample_type === 'SOLID' ? 'g' : 'ml'}</span></div>
                        </>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Chỉ lưu ở Bước 3</span>
                      )}
                    </td>
                    <td className="p-4">
                      {item.step_type === 3 ? (
                        <div className={`flex items-center gap-2 text-sm font-bold ${Number(item.storage_temp) < 2 || Number(item.storage_temp) > 8 ? 'text-red-600' : 'text-emerald-600'}`}><Thermometer size={16} /> {item.storage_temp}°C</div>
                      ) : '-'}
                    </td>
                    <td className="p-4">
                      {item.step_type === 3 ? (
                        <>
                          <div className="flex items-center gap-2 text-slate-700 text-xs font-semibold mb-1"><Clock size={14} /> {new Date(item.expiry_time).toLocaleString('vi-VN')}</div>
                          <div className={`text-[10px] font-bold ${isExpired ? 'text-red-500' : 'text-blue-500'}`}>{isExpired ? 'Đã hết hạn' : 'Đang lưu'}</div>
                        </>
                      ) : '-'}
                    </td>
                    <td className="p-4 text-center">
                      {item.step_type === 3 ? (
                        item.status === 'Disposed' ? <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">Đã hủy</span> : isExpired ? <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">Chờ hủy</span> : <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">Đang lưu</span>
                      ) : '-'}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 italic"><FileSignature size={12} /> {item.inspector_signature}</div>
                        <div className="flex gap-2">
                          <button onClick={() => setPrintTarget(item)} className="px-3 py-1 bg-blue-50 text-blue-600 text-[11px] font-bold rounded-lg border border-blue-200 hover:bg-blue-100 flex items-center gap-1"><Printer size={12} /> In</button>
                          {item.status === 'Storing' && isExpired && item.step_type === 3 && (
                            <button onClick={() => handleDisposeSample(item.id)} className="px-3 py-1 bg-red-50 text-red-600 text-[11px] font-bold rounded-lg border border-red-200 hover:bg-red-100">Hủy mẫu</button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM MỚI (ĐÃ NÂNG CẤP LOGIC) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto no-print">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center sticky top-0 z-10">
              <h2 className="text-lg font-bold flex items-center gap-2"><ClipboardCheck className="text-emerald-400" /> Ghi nhận Kiểm thực</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>
            
            <div className="p-6 space-y-5">
              {/* Chọn mẻ */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Mẻ sản xuất Bếp B1 <span className="text-red-500">*</span></label>
                <select value={formData.production_batch_id} onChange={(e) => {
                    const batch = productionBatches.find((item) => item.batch_id === e.target.value);
                    setFormData({ ...formData, production_batch_id: e.target.value, dish_name: batch?.dish_name || formData.dish_name });
                  }} disabled={loadingBatches} required className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none">
                  <option value="">{loadingBatches ? 'Đang tải...' : 'Chọn mẻ sản xuất'}</option>
                  {productionBatches.map((batch) => (<option key={batch.batch_id} value={batch.batch_id}>{batch.dish_name} · {batch.batch_date} · {batch.status}</option>))}
                </select>
              </div>

              {/* Chọn bước */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Bước kiểm thực <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setFormData({...formData, step_type: 1})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 1 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 1 (Trước CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 2})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 2 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 2 (Trong CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 3})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 3 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 3 (Trước ăn)</button>
                </div>
              </div>

              {/* FORM ĐỘNG THEO BƯỚC */}
              {formData.step_type === 1 && (
                <div className="space-y-2 rounded-xl border border-slate-200 p-3 bg-white">
                  <h4 className="font-bold text-slate-700 text-sm mb-2">Kiểm tra tiếp nhận</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <CriteriaToggle label="Cảm quan" field="sensory" />
                    <CriteriaToggle label="Nhiệt độ hàng lạnh" field="coldTemperature" />
                    <CriteriaToggle label="Hồ sơ pháp lý" field="documents" />
                    <CriteriaToggle label="Hạn sử dụng" field="expiry" />
                  </div>
                  {(!formData.sensory || !formData.coldTemperature || !formData.documents || !formData.expiry) && (
                    <div className="mt-3">
                      <label className="block text-xs font-bold text-red-600 mb-1">Lý do Không đạt (*)</label>
                      <textarea value={formData.rejectReason} onChange={e => setFormData({...formData, rejectReason: e.target.value})} placeholder="VD: Thịt có mùi hôi, tem mác bị rách..." className="w-full border border-red-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-red-500 outline-none bg-red-50" rows="2" />
                    </div>
                  )}
                </div>
              )}

              {formData.step_type === 2 && (
                <div className="space-y-4 rounded-xl border border-slate-200 p-3 bg-white">
                  <h4 className="font-bold text-slate-700 text-sm mb-2">Kiểm tra trong chế biến</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-sm font-semibold">Nhóm món
                      <select className="w-full rounded-xl border p-2 mt-1" value={formData.foodType} onChange={e => setFormData({ ...formData, foodType: e.target.value })}>
                        <option value="MEAT_FISH">Thịt / cá</option><option value="SOUP">Canh / súp</option>
                      </select>
                    </label>
                    <label className="text-sm font-semibold">Nhiệt độ tâm (°C) <span className="text-red-500">*</span>
                      <input type="number" step="0.1" className="w-full rounded-xl border p-2 mt-1 focus:ring-emerald-500" value={formData.coreTemp} onChange={e => setFormData({ ...formData, coreTemp: e.target.value })} required />
                    </label>
                  </div>
                  <CriteriaToggle label="Dụng cụ sống/chín đã tách biệt" field="separateTools" />
                </div>
              )}

              {formData.step_type === 3 && (
                <div className="space-y-4 rounded-xl border border-slate-200 p-3 bg-white">
                  <h4 className="font-bold text-slate-700 text-sm mb-2">Kiểm tra trước khi ăn</h4>
                  <label className="block text-sm font-semibold">Nhiệt độ giữ nóng (°C) <span className="text-red-500">*</span>
                    <input type="number" step="0.1" className="w-full rounded-xl border p-2 mt-1 focus:ring-emerald-500" value={formData.holdingTemp} onChange={e => setFormData({ ...formData, holdingTemp: e.target.value })} required />
                  </label>
                  <CriteriaToggle label="Thời gian từ nấu đến ăn < 2 giờ" field="timeUnder2Hours" />
                </div>
              )}

              {/* ẢNH MINH CHỨNG */}
              <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-slate-50 text-center">
                <label className="block text-sm font-semibold text-slate-700 mb-2">Ảnh minh chứng (Tùy chọn)</label>
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img src={imagePreview} alt="Preview" className="h-32 object-cover rounded-lg shadow-md border border-slate-300" />
                    <button onClick={() => { setImageFile(null); setImagePreview(''); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow hover:bg-red-600"><X size={14}/></button>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center text-slate-500 hover:text-emerald-600 transition">
                    <UploadCloud size={32} className="mb-2" />
                    <span className="text-xs font-semibold">Bấm để tải ảnh lên</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  </label>
                )}
              </div>

              {/* 🟢 CHỈ HIỂN THỊ LƯU MẪU KHI LÀ BƯỚC 3 */}
              {formData.step_type === 3 && (
                <div className="grid grid-cols-3 gap-4 border-t pt-4 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Mã hộp lưu mẫu <span className="text-red-500">*</span></label>
                    <input type="text" value={formData.sample_box_code} onChange={(e) => setFormData({...formData, sample_box_code: e.target.value})} placeholder="VD: HOP-01" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Khối lượng (g/ml) <span className="text-red-500">*</span></label>
                    <input type="number" value={formData.sample_weight_ml} onChange={(e) => setFormData({...formData, sample_weight_ml: e.target.value})} placeholder=">= 100g" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" required />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Nhiệt độ bảo quản (°C)</label>
                    <input type="number" value={formData.storage_temp} onChange={(e) => setFormData({...formData, storage_temp: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                  </div>
                </div>
              )}

              {/* NGƯỜI KÝ */}
              <div className="border-t pt-4">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Người kiểm thực (Ký tên) <span className="text-red-500">*</span></label>
                <input type="text" value={formData.inspector_signature} onChange={(e) => setFormData({...formData, inspector_signature: e.target.value})} placeholder="VD: Nguyễn Văn A" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-emerald-700" required />
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3 sticky bottom-0">
              <button onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button onClick={handleSave} disabled={submitting} className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2">
                {submitting && <Loader2 className="animate-spin" size={18} />} Lưu Sổ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN BIÊN BẢN (ĐÃ CẬP NHẬT TIÊU CHÍ MỚI) */}
      {printTarget && (
        <div id="print-modal" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
            <button onClick={() => setPrintTarget(null)} className="px-4 py-2 bg-slate-700 text-white rounded-lg shadow-lg font-semibold hover:bg-slate-600 transition flex items-center gap-2"><X className="w-5 h-5" /> Đóng</button>
            <button onClick={handlePrint} className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg font-semibold hover:bg-blue-700 transition flex items-center gap-2 animate-bounce"><Printer className="w-5 h-5" /> In Ngay</button>
          </div>

          <div className="bg-white w-full max-w-[210mm] min-h-[297mm] p-10 md:p-16 shadow-2xl text-slate-900 my-8" id="printable-area">
            <div className="text-center mb-8">
              <h3 className="font-bold text-lg uppercase">Công ty Cổ phần TM Hoàng Nhật Minh</h3>
              <h3 className="font-bold text-lg uppercase mb-4">Bộ phận Bếp ăn Bệnh viện Bạch Mai CS2</h3>
              <div className="border-t border-black w-32 mx-auto mb-4"></div>
              <h1 className="text-2xl font-black uppercase mb-1">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h1>
              <h2 className="text-lg font-bold mb-6">Độc lập - Tự do - Hạnh phúc</h2>
              <div className="border-b-2 border-black w-48 mx-auto mb-8"></div>
              <h1 className="text-2xl font-black text-emerald-700 uppercase tracking-wider mb-2">BIÊN BẢN KIỂM THỰC 3 BƯỚC</h1>
              <p className="italic text-sm">(Mã số: {printTarget.batch_key || printTarget.id.split('-')[0]})</p>
            </div>

            <div className="space-y-4 text-base leading-relaxed">
              <p><strong>Hôm nay, ngày {new Date(printTarget.created_at).getDate()} tháng {new Date(printTarget.created_at).getMonth() + 1} năm {new Date(printTarget.created_at).getFullYear()}</strong></p>
              
              <p><strong>1. Thông tin mẻ sản xuất:</strong></p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Tên món ăn:</strong> {printTarget.dish_name}</li>
                <li><strong>Bước kiểm thực:</strong> Bước {printTarget.step_type}</li>
              </ul>

              <p className="mt-4"><strong>2. Kết quả kiểm tra chi tiết:</strong></p>
              <div className="p-4 bg-slate-50 border border-slate-300 rounded text-lg font-medium">
                {printTarget.step_type === 1 && (
                  <ul className="list-disc pl-6">
                    <li>Cảm quan: {printTarget.inspection_details?.sensory ? 'Đạt' : 'Không đạt'}</li>
                    <li>Nhiệt độ hàng lạnh: {printTarget.inspection_details?.coldTemperature ? 'Đạt' : 'Không đạt'}</li>
                    <li>Hồ sơ pháp lý: {printTarget.inspection_details?.documents ? 'Đạt' : 'Không đạt'}</li>
                    <li>Hạn sử dụng: {printTarget.inspection_details?.expiry ? 'Đạt' : 'Không đạt'}</li>
                    {printTarget.inspection_details?.rejectReason && <li className="text-red-600 font-bold">Lý do lỗi: {printTarget.inspection_details.rejectReason}</li>}
                  </ul>
                )}
                {printTarget.step_type === 2 && (
                  <ul className="list-disc pl-6">
                    <li>Nhóm món: {printTarget.inspection_details?.foodType === 'MEAT_FISH' ? 'Thịt / Cá' : 'Canh / Súp'}</li>
                    <li>Nhiệt độ tâm: <strong>{printTarget.inspection_details?.coreTemp}°C</strong></li>
                    <li>Dụng cụ sống/chín tách biệt: {printTarget.inspection_details?.separateTools ? 'Đạt' : 'Không đạt'}</li>
                  </ul>
                )}
                {printTarget.step_type === 3 && (
                  <ul className="list-disc pl-6">
                    <li>Nhiệt độ giữ nóng: <strong>{printTarget.inspection_details?.holdingTemp}°C</strong></li>
                    <li>Thời gian từ nấu đến ăn {'<'} 2h: {printTarget.inspection_details?.timeUnder2Hours ? 'Đạt' : 'Không đạt'}</li>
                  </ul>
                )}
                
                {/* Hiển thị ảnh minh chứng nếu có */}
                {printTarget.inspection_details?.evidence_url && (
                  <div className="mt-4">
                    <p className="font-bold mb-2">Ảnh minh chứng:</p>
                    <img src={printTarget.inspection_details.evidence_url} alt="Minh chứng" className="max-h-64 object-contain border border-slate-300 rounded" />
                  </div>
                )}
              </div>

              {/* 🟢 CHỈ IN LƯU MẪU KHI LÀ BƯỚC 3 */}
              {printTarget.step_type === 3 && (
                <>
                  <p className="mt-4"><strong>3. Thông tin lưu mẫu:</strong></p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li><strong>Mã hộp lưu mẫu:</strong> {printTarget.sample_box_code || 'Không có'}</li>
                    <li><strong>Nhiệt độ bảo quản:</strong> {printTarget.storage_temp}°C</li>
                    <li><strong>Hạn lưu mẫu:</strong> {new Date(printTarget.expiry_time).toLocaleString('vi-VN')}</li>
                  </ul>
                </>
              )}
            </div>

            <div className="flex justify-between mt-16 text-center">
              <div className="w-1/2">
                <h3 className="font-bold mb-1 uppercase">Người kiểm thực</h3>
                <p className="italic text-sm mb-16">(Ký và ghi rõ họ tên)</p>
                <p className="font-bold text-lg">{printTarget.inspector_signature}</p>
              </div>
              <div className="w-1/2">
                <h3 className="font-bold mb-1 uppercase">Trưởng bộ phận / Ban Giám Đốc</h3>
                <p className="italic text-sm mb-16">(Ký và ghi rõ họ tên)</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}