import React, { useState, useEffect } from 'react';
import { Beaker, Plus, Trash2, Clock, CheckCircle2, ShieldCheck, Thermometer, Scale, X, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import ErrorBoundary from '../../components/ErrorBoundary';
import { Button } from '../../components/ui/Button';
import { confirmAction } from '../../components/ui/ConfirmDialog';

export default function HaccpSampleManager() {
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ 
    dish_name: '', 
    sample_box_code: '', 
    sample_weight_ml: 100, 
    storage_temp: 4, 
    inspector_signature: '' 
  });

  const fetchSamples = async () => {
    setLoading(true);
    setError(null);
    try {
      // Chỉ lấy các mẫu đang lưu (status = 'Storing')
      const { data, error: fetchError } = await supabase
        .from('hnm_three_step_inspections')
        .select('*')
        .eq('step_type', 3)
        .eq('status', 'Storing')
        .order('expiry_time', { ascending: true }); // Mẫu sắp hết hạn xếp lên đầu

      if (fetchError) throw fetchError;
      setSamples(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSamples();
  }, []);

  const handleCreateSample = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // Tự động cộng 24 giờ kể từ lúc tạo
      const expiryTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const { error: insertError } = await supabase
        .from('hnm_three_step_inspections')
        .insert([{
          step_type: 3, // Bước 3: Lưu mẫu
          dish_name: form.dish_name,
          sample_box_code: form.sample_box_code || `BOX-${Date.now().toString().slice(-4)}`,
          sample_weight_ml: Number(form.sample_weight_ml),
          storage_temp: Number(form.storage_temp),
          expiry_time: expiryTime,
          inspector_signature: form.inspector_signature,
          status: 'Storing'
        }]);

      if (insertError) throw insertError;

      toast.success('Đã lấy mẫu và đưa vào tủ lưu trữ!');
      setIsModalOpen(false);
      setForm({ dish_name: '', sample_box_code: '', sample_weight_ml: 100, storage_temp: 4, inspector_signature: '' });
      fetchSamples();
    } catch (err) {
      toast.error('Lỗi lấy mẫu: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDestroySample = async (id, dishName) => {
    if (!(await confirmAction(`Xác nhận HỦY MẪU và dọn dẹp hộp lưu trữ của món "${dishName}"?`))) return;
    
    try {
      // 🟢 ĐÃ SỬA: Dùng lệnh XÓA vĩnh viễn (DELETE) thay vì cập nhật trạng thái để tránh lỗi CHECK constraint
      const { error } = await supabase
        .from('hnm_three_step_inspections')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      
      toast.success('Đã hủy mẫu và dọn dẹp tủ lưu trữ!');
      fetchSamples();
    } catch (err) {
      toast.error('Lỗi hủy mẫu: ' + err.message);
    }
  };

  // Tính toán trạng thái thời gian
  const getTimeRemaining = (expiryTime) => {
    const now = new Date();
    const expiry = new Date(expiryTime);
    const diffMs = expiry - now;

    if (diffMs <= 0) return { label: 'Đã hết hạn (Cần dọn)', color: 'bg-rose-100 text-rose-700 border-rose-200' };

    const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
    if (hoursLeft < 2) return { label: `Sắp hết hạn (${hoursLeft}h)`, color: 'bg-amber-100 text-amber-700 border-amber-200' };
    
    return { label: `Còn ${hoursLeft}h lưu trữ`, color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-6xl mx-auto space-y-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Beaker className="w-7 h-7 text-emerald-600" /> Quản lý Lưu mẫu Thực phẩm (HACCP)
              </h1>
              <p className="text-slate-500 mt-1 text-sm">Mỗi mẫu lưu bắt buộc tối thiểu 100g, bảo quản 24 giờ trong tủ mát (0-4°C).</p>
            </div>
            <Button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-200">
              <Plus size={18} className="mr-2" /> Lấy mẫu lưu mới
            </Button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6">
            <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-500"/> Danh sách mẫu đang lưu trữ</h2>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">{samples.length} mẫu</span>
            </div>
            
            {loading ? (
              <div className="p-6"><LoadingState rows={4} variant="row" label="Đang tải danh sách mẫu lưu..." /></div>
            ) : error ? (
              <div className="p-6"><ErrorState title="Lỗi tải dữ liệu" message={error} onRetry={fetchSamples} /></div>
            ) : samples.length === 0 ? (
              <div className="p-12">
                <EmptyState icon={Beaker} title="Tủ lưu mẫu đang trống" description="Hiện tại không có mẫu thức ăn nào đang được lưu trữ." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-100 text-slate-600 border-b">
                    <tr>
                      <th className="p-4 font-semibold">Mã hộp</th>
                      <th className="p-4 font-semibold">Tên món lưu</th>
                      <th className="p-4 font-semibold text-center">Khối lượng / Nhiệt độ</th>
                      <th className="p-4 font-semibold">Người lưu mẫu</th>
                      <th className="p-4 font-semibold">Trạng thái thời gian</th>
                      <th className="p-4 font-semibold text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {samples.map((sample) => {
                      const timeStatus = getTimeRemaining(sample.expiry_time);
                      return (
                        <tr key={sample.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-mono font-bold text-blue-700">{sample.sample_box_code || 'N/A'}</td>
                          <td className="p-4 font-bold text-slate-800">{sample.dish_name}</td>
                          <td className="p-4">
                            <div className="flex flex-col items-center gap-1 text-xs font-semibold text-slate-600">
                              <span className="flex items-center gap-1"><Scale size={14} className="text-slate-400"/> {sample.sample_weight_ml}g</span>
                              <span className="flex items-center gap-1"><Thermometer size={14} className="text-blue-400"/> {sample.storage_temp}°C</span>
                            </div>
                          </td>
                          <td className="p-4 text-slate-600">{sample.inspector_signature}</td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${timeStatus.color}`}>
                              <Clock size={14} /> {timeStatus.label}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleDestroySample(sample.id, sample.dish_name)}
                              className="text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg"
                            >
                              <Trash2 size={16} className="mr-1"/> Hủy mẫu
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* MODAL LẤY MẪU MỚI */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
                <h3 className="font-bold flex items-center gap-2"><Beaker className="text-emerald-400" size={20}/> Lấy mẫu lưu mới</h3>
                <button onClick={() => setIsModalOpen(false)}><X size={20}/></button>
              </div>
              <form onSubmit={handleCreateSample} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Tên món ăn <span className="text-red-500">*</span></label>
                  <input required type="text" placeholder="VD: Thịt kho tiêu" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={form.dish_name} onChange={e => setForm({...form, dish_name: e.target.value})} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Mã số hộp</label>
                    <input type="text" placeholder="VD: HOP-01" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={form.sample_box_code} onChange={e => setForm({...form, sample_box_code: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Khối lượng (g/ml) <span className="text-red-500">*</span></label>
                    <input aria-label="Khối lượng (g/ml)" required type="number" min="100" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={form.sample_weight_ml} onChange={e => setForm({...form, sample_weight_ml: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Nhiệt độ tủ (°C) <span className="text-red-500">*</span></label>
                    <input aria-label="Nhiệt độ tủ (°C)" required type="number" min="0" max="4" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-blue-600 font-bold" value={form.storage_temp} onChange={e => setForm({...form, storage_temp: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Người lưu mẫu <span className="text-red-500">*</span></label>
                    <input required type="text" placeholder="VD: Đầu bếp A" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" value={form.inspector_signature} onChange={e => setForm({...form, inspector_signature: e.target.value})} />
                  </div>
                </div>
                
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg text-xs flex gap-2">
                  <CheckCircle2 size={24} className="shrink-0" />
                  <p>Hệ thống tự động đặt hạn hủy là <strong>24 giờ</strong> kể từ lúc tạo mẫu (theo quy định HACCP).</p>
                </div>

                <Button type="submit" disabled={isSubmitting} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 font-bold text-white mt-2">
                  {isSubmitting ? 'Đang xử lý...' : <><Save size={18} className="mr-2"/> Xác nhận Lưu mẫu</>}
                </Button>
              </form>
            </div>
          </div>
        )}

      </div>
    </ErrorBoundary>
  );
}