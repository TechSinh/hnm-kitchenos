import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { 
  ClipboardCheck, Plus, Search, Loader2, X, 
  CheckCircle2, AlertTriangle, Thermometer, Scale, 
  Clock, FileSignature, Box
} from 'lucide-react';

const INITIAL_FORM_DATA = {
  step_type: 1,
  dish_name: '',
  sample_box_code: '',
  sample_weight_ml: '150',
  storage_temp: '4',
  inspector_signature: '',
  status: 'Storing'
};

export default function ThreeStepInspector() {
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStep, setFilterStep] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);

  // --- FETCH DATA ---
  const fetchInspections = async () => {
    setLoading(true);
    try {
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
  const handleOpenModal = () => {
    setFormData(INITIAL_FORM_DATA);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.dish_name || !formData.inspector_signature) {
      toast.error('Vui lòng nhập Tên món và Người kiểm tra');
      return;
    }

    setSubmitting(true);
    try {
      // Tính thời gian hết hạn lưu mẫu = hiện tại + 24 giờ
      const now = new Date();
      const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const payload = {
        step_type: Number(formData.step_type),
        dish_name: formData.dish_name,
        sample_box_code: formData.sample_box_code,
        sample_weight_ml: Number(formData.sample_weight_ml),
        storage_temp: Number(formData.storage_temp),
        expiry_time: expiry.toISOString(),
        inspector_signature: formData.inspector_signature,
        status: formData.status
      };

      const { error } = await supabase
        .from('hnm_three_step_inspections')
        .insert([payload]);

      if (error) throw error;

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
    if (!window.confirm('Xác nhận HỦY MẪU LƯU (Đã qua 24h hoặc có sự cố)?')) return;
    try {
      const { error } = await supabase
        .from('hnm_three_step_inspections')
        .update({ status: 'Disposed' })
        .eq('id', id);

      if (error) throw error;
      toast.success('Đã hủy mẫu lưu');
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
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 mb-1 text-slate-700 font-semibold">
                          <Box size={14} className="text-slate-400" /> {item.sample_box_code || 'Không có hộp'}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Scale size={14} /> Khối lượng: <span className={Number(item.sample_weight_ml) < 100 ? 'text-red-500 font-bold' : 'font-semibold'}>{item.sample_weight_ml}g/ml</span>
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
                <label className="block text-sm font-semibold text-slate-700 mb-2">Bước kiểm thực <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setFormData({...formData, step_type: 1})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 1 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 1 (Trước CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 2})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 2 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 2 (Trong CB)</button>
                  <button onClick={() => setFormData({...formData, step_type: 3})} className={`py-2 rounded-xl border-2 text-xs font-bold transition ${formData.step_type === 3 ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200'}`}>Bước 3 (Trước ăn)</button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tên món ăn <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={formData.dish_name}
                  onChange={(e) => setFormData({...formData, dish_name: e.target.value})}
                  placeholder="VD: Phở bò, Cháo xay..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  {Number(formData.sample_weight_ml) < 100 && (
                    <p className="text-[10px] text-red-500 mt-1 font-semibold">Cảnh báo: Tiêu chuẩn phải từ 100g/ml trở lên.</p>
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