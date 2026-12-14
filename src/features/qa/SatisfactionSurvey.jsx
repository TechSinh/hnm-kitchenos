import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Star, MessageSquare, Plus, Loader2, X, 
  Trash2, Utensils, Smile, Sparkles, TrendingUp, 
  BarChart3, AlertTriangle, QrCode, Printer, Video
} from 'lucide-react';
import QRCode from 'react-qr-code';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const INITIAL_FORM_DATA = {
  patient_name: 'Ẩn danh',
  room_bed: '',
  meal_quality: 5,
  service_attitude: 5,
  cleanliness: 5,
  comments: ''
};

const StarRating = ({ rating }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map(star => (<Star key={star} size={14} className={star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />))}
  </div>
);

const StarInput = ({ value, onChange }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map(star => (
      <button key={star} type="button" onClick={() => onChange(star)} className="focus:outline-none hover:scale-110 transition">
        <Star size={24} className={star <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
      </button>
    ))}
  </div>
);

const RatingBar = ({ star, percent }) => (
  <div className="flex items-center gap-2 text-xs mb-1">
    <span className="w-8 font-semibold text-slate-500">{star} sao</span>
    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${star >= 4 ? 'bg-emerald-500' : star === 3 ? 'bg-amber-400' : 'bg-red-400'}`} style={{ width: `${percent}%` }}></div>
    </div>
    <span className="w-8 text-right font-semibold text-slate-600">{percent}%</span>
  </div>
);

export default function SatisfactionSurvey() {
  const { user, role } = useAuth(); 
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);

  const surveyUrl = `${window.location.origin}/survey`;

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_surveys')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setSurveys(data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSurveys(); }, []);

  const summaryStats = useMemo(() => {
    if (surveys.length === 0) return null;
    const total = surveys.length;
    const calcCriteria = (key) => {
      let sum = 0; let satisfied = 0;
      const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      surveys.forEach(s => {
        const val = s[key]; sum += val; distribution[val] = (distribution[val] || 0) + 1;
        if (val >= 4) satisfied++;
      });
      const avg = (sum / total).toFixed(1);
      const satisfactionRate = Math.round((satisfied / total) * 100);
      const distPercent = {};
      [1, 2, 3, 4, 5].forEach(star => { distPercent[star] = Math.round((distribution[star] / total) * 100); });
      return { avg, satisfactionRate, distPercent };
    };
    return { total, meal: calcCriteria('meal_quality'), service: calcCriteria('service_attitude'), clean: calcCriteria('cleanliness') };
  }, [surveys]);

  const handleSave = async () => {
    setSubmitting(true);
    try {
      const { error } = await supabase.from('hnm_surveys').insert([{ ...formData, created_by: user?.id }]);
      if (error) throw error;
      toast.success('Đã thêm phiếu khảo sát!');
      setIsModalOpen(false); setFormData(INITIAL_FORM_DATA); fetchSurveys();
    } catch (err) { toast.error('Lỗi: ' + err.message); } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa!');
    if (!(await confirmAction('Xóa phiếu khảo sát này?'))) return;
    try { await supabase.from('hnm_surveys').delete().eq('id', id); toast.success('Đã xóa'); fetchSurveys(); } catch (err) { console.error('Lỗi khi xóa khảo sát:', err); toast.error('Lỗi khi xóa'); }
  };

  const getSatisfactionColor = (rate) => {
    if (rate >= 80) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (rate >= 50) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      <style>
        {`
          @media print {
            @page { size: A4 portrait; margin: 20mm; }

            body * {
              visibility: hidden !important;
            }

            #survey-qr-print-modal,
            #survey-qr-print-modal * {
              visibility: visible !important;
            }

            #survey-qr-print-modal {
              position: absolute !important;
              inset: 0 auto auto 0 !important;
              display: block !important;
              width: 100% !important;
              height: auto !important;
              overflow: visible !important;
              padding: 0 !important;
              margin: 0 !important;
              background: white !important;
              backdrop-filter: none !important;
            }

            #survey-qr-print-modal .no-print {
              display: none !important;
            }

            #survey-qr-print-area {
              display: flex !important;
              width: 100% !important;
              max-width: none !important;
              min-height: 0 !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
              overflow: visible !important;
              padding: 30mm 0 !important;
              margin: 0 !important;
              border: 0 !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              background: white !important;
              color: black !important;
            }

            #survey-qr-print-area * {
              color: black !important;
              box-shadow: none !important;
            }
          }
        `}
      </style>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Smile className="text-amber-500" /> Khảo sát Hài lòng Bệnh nhân & Khách hàng
          </h1>
          <p className="text-sm text-slate-500 mt-1">Đo lường mức độ hài lòng về suất ăn và thái độ phục vụ</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsQrModalOpen(true)}
            className="max-md:min-h-11 bg-white border-2 border-emerald-500 text-emerald-700 hover:bg-emerald-50 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition flex items-center gap-2"
          >
            <QrCode size={18} /> In mã QR Khảo sát
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="max-md:min-h-11 bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-amber-200 transition flex items-center gap-2"
          >
            <Plus size={18} /> Tạo Phiếu (Admin)
          </button>
        </div>
      </div>

      {/* KPI CARDS & SUMMARY TABLE (Giữ nguyên) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-500"><MessageSquare size={24} /></div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Tổng số phiếu</p>
            <p className="text-2xl font-black text-slate-800">{summaryStats?.total || 0}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase flex items-center gap-1"><Utensils size={14}/> Chất lượng Món ăn</p>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-black text-slate-800">{summaryStats?.meal.avg || 0}</p>
            <StarRating rating={Math.round(Number(summaryStats?.meal.avg || 0))} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase flex items-center gap-1"><Smile size={14}/> Thái độ Phục vụ</p>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-black text-slate-800">{summaryStats?.service.avg || 0}</p>
            <StarRating rating={Math.round(Number(summaryStats?.service.avg || 0))} />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase flex items-center gap-1"><Sparkles size={14}/> Vệ sinh</p>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-black text-slate-800">{summaryStats?.clean.avg || 0}</p>
            <StarRating rating={Math.round(Number(summaryStats?.clean.avg || 0))} />
          </div>
        </div>
      </div>

      {summaryStats && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-800 text-white flex justify-between items-center">
            <h2 className="font-bold flex items-center gap-2"><BarChart3 size={18} className="text-blue-400"/> Báo cáo Tổng hợp Chất lượng Dịch vụ</h2>
            <span className="text-xs text-slate-300">Dựa trên {summaryStats.total} lượt đánh giá</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold w-1/4">Tiêu chí Đánh giá</th>
                  <th className="p-4 font-semibold text-center border-l border-slate-200">Điểm Trung bình</th>
                  <th className="p-4 font-semibold text-center border-l border-slate-200">Tỷ lệ Hài lòng (4-5 Sao)</th>
                  <th className="p-4 font-semibold w-1/3 border-l border-slate-200">Phân bố Điểm số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50 transition">
                  <td className="p-4 font-bold text-slate-800 flex items-center gap-2"><div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Utensils size={16}/></div> Chất lượng Món ăn</td>
                  <td className="p-4 text-center border-l border-slate-100"><span className="text-2xl font-black text-slate-800">{summaryStats.meal.avg}</span></td>
                  <td className="p-4 text-center border-l border-slate-100">
                    <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold border ${getSatisfactionColor(summaryStats.meal.satisfactionRate)}`}>
                      {summaryStats.meal.satisfactionRate >= 80 ? <TrendingUp size={14}/> : <AlertTriangle size={14}/>} {summaryStats.meal.satisfactionRate}%
                    </div>
                  </td>
                  <td className="p-4 border-l border-slate-100">
                    <RatingBar star={5} percent={summaryStats.meal.distPercent[5]} /><RatingBar star={4} percent={summaryStats.meal.distPercent[4]} /><RatingBar star={3} percent={summaryStats.meal.distPercent[3]} /><RatingBar star={2} percent={summaryStats.meal.distPercent[2]} /><RatingBar star={1} percent={summaryStats.meal.distPercent[1]} />
                  </td>
                </tr>
                <tr className="hover:bg-slate-50 transition">
                  <td className="p-4 font-bold text-slate-800 flex items-center gap-2"><div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Smile size={16}/></div> Thái độ Phục vụ</td>
                  <td className="p-4 text-center border-l border-slate-100"><span className="text-2xl font-black text-slate-800">{summaryStats.service.avg}</span></td>
                  <td className="p-4 text-center border-l border-slate-100">
                    <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold border ${getSatisfactionColor(summaryStats.service.satisfactionRate)}`}>
                      {summaryStats.service.satisfactionRate >= 80 ? <TrendingUp size={14}/> : <AlertTriangle size={14}/>} {summaryStats.service.satisfactionRate}%
                    </div>
                  </td>
                  <td className="p-4 border-l border-slate-100">
                    <RatingBar star={5} percent={summaryStats.service.distPercent[5]} /><RatingBar star={4} percent={summaryStats.service.distPercent[4]} /><RatingBar star={3} percent={summaryStats.service.distPercent[3]} /><RatingBar star={2} percent={summaryStats.service.distPercent[2]} /><RatingBar star={1} percent={summaryStats.service.distPercent[1]} />
                  </td>
                </tr>
                <tr className="hover:bg-slate-50 transition">
                  <td className="p-4 font-bold text-slate-800 flex items-center gap-2"><div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Sparkles size={16}/></div> Vệ sinh Khu vực</td>
                  <td className="p-4 text-center border-l border-slate-100"><span className="text-2xl font-black text-slate-800">{summaryStats.clean.avg}</span></td>
                  <td className="p-4 text-center border-l border-slate-100">
                    <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold border ${getSatisfactionColor(summaryStats.clean.satisfactionRate)}`}>
                      {summaryStats.clean.satisfactionRate >= 80 ? <TrendingUp size={14}/> : <AlertTriangle size={14}/>} {summaryStats.clean.satisfactionRate}%
                    </div>
                  </td>
                  <td className="p-4 border-l border-slate-100">
                    <RatingBar star={5} percent={summaryStats.clean.distPercent[5]} /><RatingBar star={4} percent={summaryStats.clean.distPercent[4]} /><RatingBar star={3} percent={summaryStats.clean.distPercent[3]} /><RatingBar star={2} percent={summaryStats.clean.distPercent[2]} /><RatingBar star={1} percent={summaryStats.clean.distPercent[1]} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TABLE DANH SÁCH CHI TIẾT - ĐÃ TÍCH HỢP HIỂN THỊ ẢNH/VIDEO */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50"><h2 className="font-bold text-slate-800">Chi tiết Đánh giá Gần đây</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Ngày khảo sát</th>
                <th className="p-4 font-semibold">Khách hàng</th>
                <th className="p-4 font-semibold">Đánh giá (Món ăn / Phục vụ / Vệ sinh)</th>
                <th className="p-4 font-semibold">Góp ý & Bằng chứng</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10 text-slate-500"><Loader2 className="animate-spin inline mr-2"/>Đang tải...</td></tr>
              ) : surveys.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-slate-400"><MessageSquare size={48} className="mx-auto mb-3 opacity-20" />Chưa có phiếu khảo sát nào.</td></tr>
              ) : (
                surveys.map(survey => (
                  <tr key={survey.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="p-4 text-xs text-slate-600">{new Date(survey.created_at).toLocaleString('vi-VN')}</td>
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{survey.patient_name}</div>
                      <div className="text-xs text-slate-500">Phòng: {survey.room_bed || 'Không rõ'}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-xs"><span className="w-16 text-slate-500">Món ăn:</span> <StarRating rating={survey.meal_quality} /></div>
                        <div className="flex items-center gap-2 text-xs"><span className="w-16 text-slate-500">Phục vụ:</span> <StarRating rating={survey.service_attitude} /></div>
                        <div className="flex items-center gap-2 text-xs"><span className="w-16 text-slate-500">Vệ sinh:</span> <StarRating rating={survey.cleanliness} /></div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-xs text-slate-600 max-w-[250px] whitespace-normal italic mb-2">"{survey.comments || 'Không có góp ý'}"</p>
                      
                      {/* 🟢 HIỂN THỊ ẢNH/VIDEO BẰNG CHỨNG */}
                      {survey.media_urls && survey.media_urls.length > 0 && (
                        <div className="flex gap-2">
                          {survey.media_urls.map((url, idx) => {
                            const isVideo = url.match(/\.(mp4|webm|ogg|mov)$/i);
                            return (
                              <a key={idx} href={url} target="_blank" rel="noreferrer" className="w-12 h-12 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center hover:ring-2 hover:ring-blue-400 transition cursor-pointer">
                                {isVideo ? (
                                  <Video size={20} className="text-blue-500" />
                                ) : (
                                  <img src={url} alt="evidence" className="w-full h-full object-cover" />
                                )}
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {isAdmin && (<button onClick={() => handleDelete(survey.id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa"><Trash2 size={18} /></button>)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU (Admin) - Giữ nguyên */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><Smile className="text-amber-400"/> Nhập Phiếu Khảo sát</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Tên khách hàng</label><input aria-label="Tên khách hàng" type="text" value={formData.patient_name} onChange={e => setFormData({...formData, patient_name: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none" /></div>
                <div><label className="block text-sm font-semibold text-slate-700 mb-1">Số phòng/giường</label><input aria-label="Số phòng/giường" type="text" value={formData.room_bed} onChange={e => setFormData({...formData, room_bed: e.target.value})} placeholder="VD: P.302" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none" /></div>
              </div>
              <div className="space-y-3 p-4 bg-amber-50/50 rounded-xl border border-amber-100">
                <div className="flex justify-between items-center"><span className="text-sm font-semibold text-slate-700">Chất lượng Món ăn</span><StarInput value={formData.meal_quality} onChange={(v) => setFormData({...formData, meal_quality: v})} /></div>
                <div className="flex justify-between items-center"><span className="text-sm font-semibold text-slate-700">Thái độ Phục vụ</span><StarInput value={formData.service_attitude} onChange={(v) => setFormData({...formData, service_attitude: v})} /></div>
                <div className="flex justify-between items-center"><span className="text-sm font-semibold text-slate-700">Vệ sinh Khu vực</span><StarInput value={formData.cleanliness} onChange={(v) => setFormData({...formData, cleanliness: v})} /></div>
              </div>
              <div><label className="block text-sm font-semibold text-slate-700 mb-1">Góp ý thêm</label><textarea aria-label="Góp ý thêm" rows={3} value={formData.comments} onChange={e => setFormData({...formData, comments: e.target.value})} placeholder="Nhập ý kiến đóng góp..." className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none resize-none" /></div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button onClick={handleSave} disabled={submitting} className="max-md:min-h-11 px-6 py-2 text-sm font-bold text-white bg-amber-500 rounded-xl hover:bg-amber-600 flex items-center gap-2">{submitting && <Loader2 className="animate-spin" size={16}/>} Gửi Đánh giá</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN MÃ QR CODE (Giữ nguyên) */}
      {isQrModalOpen && (
        <div id="survey-qr-print-modal" className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div id="survey-qr-print-area" className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="no-print bg-emerald-600 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><QrCode size={20}/> Mã QR Khảo sát</h2>
              <button onClick={() => setIsQrModalOpen(false)} className="text-emerald-200 hover:text-white transition"><X size={20}/></button>
            </div>
            <div className="p-8 flex flex-col items-center">
              <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-sm mb-4">
                <QRCode value={surveyUrl} size={200} fgColor="#0f172a" />
              </div>
              <p className="text-sm font-bold text-slate-800 text-center mb-1">Quét mã để đánh giá chất lượng</p>
              <p className="text-xs text-slate-500 text-center mb-4">Bếp ăn Bệnh viện Bạch Mai Cơ sở 2</p>
              <div className="bg-slate-50 p-3 rounded-lg w-full mb-4 border border-slate-200">
                <p className="text-xs text-slate-500 text-center break-all font-mono">{surveyUrl}</p>
              </div>
              <button onClick={() => window.print()} className="no-print w-full py-3 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 transition flex items-center justify-center gap-2">
                <Printer size={18} /> In Mã QR Này
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}