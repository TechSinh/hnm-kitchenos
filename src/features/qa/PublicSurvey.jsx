import { useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { Star, CheckCircle2, Loader2, Smile, Video, X, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';

const StarInput = ({ value, onChange }) => (
  <div className="flex gap-2 justify-center">
    {[1, 2, 3, 4, 5].map(star => (
      <button key={star} type="button" onClick={() => onChange(star)} aria-label={`${star} sao`} aria-pressed={star <= value} className="inline-flex h-11 w-11 items-center justify-center focus:outline-none transition-transform hover:scale-110 active:scale-95">
        <Star size={36} className={star <= value ? 'fill-amber-400 text-amber-400 drop-shadow-md' : 'text-slate-300'} />
      </button>
    ))}
  </div>
);

export default function PublicSurvey() {
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    patient_name: 'Ẩn danh',
    room_bed: '',
    meal_quality: 5,
    service_attitude: 5,
    cleanliness: 5,
    comments: ''
  });

  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Xử lý khi chọn file (Giới hạn 3 ảnh hoặc 1 video)
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length === 0) return;

    // Kiểm tra dung lượng (Ảnh < 5MB, Video < 20MB)
    const invalidSizeFile = selectedFiles.find(f => {
      if (f.type.startsWith('video/')) return f.size > 20 * 1024 * 1024;
      return f.size > 5 * 1024 * 1024;
    });
    
    if (invalidSizeFile) {
      toast.warning('Dung lượng file quá lớn! (Ảnh tối đa 5MB, Video tối đa 20MB)');
      return;
    }

    // Kiểm tra logic: Tối đa 3 ảnh HOẶC 1 video
    const newVideos = selectedFiles.filter(f => f.type.startsWith('video/'));
    const newImages = selectedFiles.filter(f => f.type.startsWith('image/'));

    const currentVideos = files.filter(f => f.type.startsWith('video/'));
    const currentImages = files.filter(f => f.type.startsWith('image/'));

    if (newVideos.length > 0) {
      if (currentVideos.length + newVideos.length > 1) {
        toast.warning('Chỉ được phép tải lên tối đa 1 video!');
        return;
      }
      if (currentImages.length > 0 || newImages.length > 0) {
        toast.warning('Bạn chỉ có thể chọn 3 ảnh HOẶC 1 video, không chọn lẫn lộn!');
        return;
      }
      setFiles(newVideos); // Chỉ lấy video
    } else {
      if (currentImages.length + newImages.length > 3) {
        toast.warning('Chỉ được phép tải lên tối đa 3 ảnh!');
        return;
      }
      if (currentVideos.length > 0) {
        toast.warning('Bạn chỉ có thể chọn 3 ảnh HOẶC 1 video, không chọn lẫn lộn!');
        return;
      }
      setFiles(prev => [...prev, ...newImages].slice(0, 3)); // Cộng dồn tối đa 3 ảnh
    }
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let uploadedUrls = [];

      // 1. Upload file nếu có
      if (files.length > 0) {
        for (const file of files) {
          // Làm sạch tên file
          const cleanName = file.name
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'D')
            .replace(/[^a-zA-Z0-9.]/g, '_');
            
          const fileName = `surveys/${Date.now()}_${Math.random().toString(36).substring(2)}_${cleanName}`;
          
          const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);
          uploadedUrls.push(publicUrl);
        }
      }

      // 2. Lưu vào Database (kèm mảng media_urls)
      const { error } = await supabase.from('hnm_surveys').insert([{
        ...formData,
        media_urls: uploadedUrls
      }]);

      if (error) throw error;
      setIsSuccess(true);
    } catch (err) {
      console.error(err);
      toast.error('Có lỗi xảy ra khi gửi đánh giá. Vui lòng thử lại!');
    } finally {
      setSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-emerald-50 flex flex-col items-center justify-center p-6 text-center">
        <CheckCircle2 size={80} className="text-emerald-500 mb-6 animate-bounce" />
        <h1 className="text-2xl font-black text-slate-800 mb-2">Cảm ơn Quý khách!</h1>
        <p className="text-slate-600">Đánh giá của bạn đã được gửi đến Ban Giám đốc.</p>
        <p className="text-sm text-slate-500 mt-4">Chúc Quý khách một ngày tốt lành!</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 py-8">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden">
        
        <div className="bg-emerald-600 p-6 text-center text-white">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Smile size={32} className="text-emerald-600" />
          </div>
          <h1 className="text-xl font-bold">Khảo sát Chất lượng</h1>
          <p className="text-emerald-100 text-sm mt-1">Bệnh viện Bạch Mai CS2</p>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase">Số phòng/giường</label>
              <input aria-label="Số phòng/giường" type="text" value={formData.room_bed} onChange={e => setFormData({...formData, room_bed: e.target.value})} placeholder="VD: P.302" className="w-full border border-slate-300 rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase">Tên (Không bắt buộc)</label>
              <input aria-label="Tên (Không bắt buộc)" type="text" value={formData.patient_name === 'Ẩn danh' ? '' : formData.patient_name} onChange={e => setFormData({...formData, patient_name: e.target.value || 'Ẩn danh'})} placeholder="Để trống nếu muốn ẩn danh" className="w-full border border-slate-300 rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>

          <div className="space-y-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="text-center">
              <p className="text-sm font-bold text-slate-700 mb-2">Chất lượng Món ăn</p>
              <StarInput value={formData.meal_quality} onChange={(v) => setFormData({...formData, meal_quality: v})} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-700 mb-2">Thái độ Phục vụ</p>
              <StarInput value={formData.service_attitude} onChange={(v) => setFormData({...formData, service_attitude: v})} />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-700 mb-2">Vệ sinh Khu vực</p>
              <StarInput value={formData.cleanliness} onChange={(v) => setFormData({...formData, cleanliness: v})} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase">Góp ý thêm</label>
            <textarea aria-label="Góp ý thêm" rows={3} value={formData.comments} onChange={e => setFormData({...formData, comments: e.target.value})} placeholder="Nhập ý kiến đóng góp..." className="w-full border border-slate-300 rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none" />
          </div>

          {/* 🟢 KHU VỰC ĐÍNH KÈM ẢNH/VIDEO */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase">Đính kèm Hình ảnh / Video</label>
            <input aria-label="Đính kèm Hình ảnh / Video" type="file" ref={fileInputRef} onChange={handleFileChange} multiple accept="image/*,video/*" className="hidden" />
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click(); } }}
              className="border-2 border-dashed border-slate-300 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition"
            >
              <UploadCloud size={24} className="text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-600">Chọn ảnh hoặc video</p>
              <p className="text-xs text-slate-500 mt-1">Tối đa 3 ảnh hoặc 1 video ngắn</p>
            </div>

            {/* Hiển thị danh sách file đã chọn */}
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {files.map((file, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center group">
                    {file.type.startsWith('image/') ? (
                      <img src={URL.createObjectURL(file)} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                      <Video size={24} className="text-blue-500" />
                    )}
                    <button type="button" onClick={() => removeFile(idx)} aria-label="Bỏ tệp này" className="absolute top-0 right-0 inline-flex h-11 w-11 items-center justify-center text-white sm:h-7 sm:w-7 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 transition"><span className="inline-flex rounded-full bg-black/60 p-1">
                      <X size={12} /></span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleSubmit} disabled={submitting} className="w-full py-4 text-lg font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 active:scale-95">
            {submitting ? <Loader2 className="animate-spin" size={24}/> : null}
            {submitting ? 'Đang gửi...' : 'Gửi Đánh giá'}
          </button>
        </div>
      </div>
    </div>
  );
}