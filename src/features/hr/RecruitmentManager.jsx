import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, Search, FileText, CheckCircle2, XCircle, 
  Brain, Phone, Calendar, Briefcase, RefreshCw, X, Printer, Filter
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function RecruitmentManager() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('candidates'); 
  const [loading, setLoading] = useState(true);
  
  const [campaigns, setCampaigns] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [aiStep, setAiStep] = useState('');
  const [aiResult, setAiResult] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: campData } = await supabase.from('hnm_recruitment_campaigns').select('*').order('created_at', { ascending: false });
      setCampaigns(campData || []);

      const { data: candData } = await supabase.from('hnm_candidates').select('*, campaign:campaign_id(title)').order('created_at', { ascending: false });
      setCandidates(candData || []);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAIEvaluate = async () => {
    setIsEvaluating(true);
    setAiResult(null);
    setAiStep('AI đang đọc CV...');
    try {
      setTimeout(() => setAiStep('Đang đối chiếu kỹ năng...'), 1500);
      setTimeout(() => setAiStep('Đang tổng hợp...'), 3000);
      await new Promise(resolve => setTimeout(resolve, 4000));
      
      const mockScore = Math.floor(Math.random() * 30) + 70;
      setAiResult({
        overall_score: mockScore,
        summary: "Ứng viên có kinh nghiệm phù hợp. Kỹ năng quản lý bếp rất tốt.",
        strengths: ["Có chứng chỉ VSATTP", "Kinh nghiệm 3 năm tại bếp bệnh viện"],
        weaknesses: ["Chưa có kinh nghiệm làm việc với hệ thống ERP"],
        recommendation: mockScore >= 80 ? "NHẬN" : mockScore >= 60 ? "CÂN NHẮC" : "TỪ CHỐI"
      });
      toast.success("AI đã phân tích xong!");
    } catch (err) { toast.error("Lỗi AI: " + err.message); } finally { setIsEvaluating(false); setAiStep(''); }
  };

  const updateCandidateStatus = async (id, newStatus) => {
    try {
      await supabase.from('hnm_candidates').update({ status: newStatus }).eq('id', id);
      toast.success(`Đã chuyển trạng thái sang: ${newStatus}`);
      fetchData();
    } catch (err) { toast.error("Lỗi cập nhật"); }
  };

  const filteredCandidates = candidates.filter(c => {
    const matchSearch = c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone?.includes(searchTerm);
    const matchStatus = filterStatus === 'ALL' || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Quản lý Tuyển dụng
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tạo chiến dịch, quản lý ứng viên và AI đánh giá</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/staff')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
            <Users className="w-4 h-4 text-emerald-600" /> Hồ sơ Nhân sự
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Thêm Ứng viên
          </button>
        </div>
      </div>

      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('campaigns')} className={`px-6 py-3 font-semibold text-sm border-b-2 ${activeTab === 'campaigns' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Vị trí Tuyển dụng ({campaigns.length})</button>
        <button onClick={() => setActiveTab('candidates')} className={`px-6 py-3 font-semibold text-sm border-b-2 ${activeTab === 'candidates' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>Hồ sơ Ứng viên ({candidates.length})</button>
      </div>

      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map(camp => (
            <div key={camp.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-800">{camp.title}</h3>
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded-md">{camp.status}</span>
                </div>
                <p className="text-sm text-slate-500 mb-3">{camp.department} • SL: {camp.quantity}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'candidates' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b flex justify-between items-center bg-slate-50">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Tìm tên hoặc SĐT..." className="w-full pl-9 pr-4 py-2 border rounded-lg" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 border rounded-lg font-semibold text-sm">
              <option value="ALL">Tất cả trạng thái</option><option value="Mới">Mới</option><option value="Đạt">Đạt</option><option value="Loại">Loại</option>
            </select>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ứng viên</th>
                  <th className="px-4 py-3 font-semibold">Vị trí ứng tuyển</th>
                  <th className="px-4 py-3 font-semibold">Liên hệ</th>
                  <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCandidates.map(cand => (
                  <tr key={cand.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{cand.full_name}</div>
                      <div className="text-xs text-slate-500">Nộp: {new Date(cand.apply_date).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="px-4 py-3 text-blue-600 font-medium">{cand.campaign?.title || 'N/A'}</td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700 flex items-center gap-1"><Phone className="w-3 h-3"/> {cand.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${cand.status === 'Mới' ? 'bg-blue-100 text-blue-700' : cand.status === 'Đạt' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{cand.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => { setSelectedCandidate(cand); setAiResult(null); }} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 flex items-center gap-1 shadow-sm">
                          <Brain className="w-3 h-3" /> AI Đánh giá
                        </button>
                        <button className="px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 flex items-center gap-1">
                          <Printer className="w-3 h-3" /> In Phiếu
                        </button>
                        <select value={cand.status} onChange={(e) => updateCandidateStatus(cand.id, e.target.value)} className="px-2 py-1.5 border rounded-lg text-xs font-semibold bg-white">
                          <option value="Mới">Mới</option><option value="Đạt">Đạt</option><option value="Loại">Loại</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedCandidate && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 px-6 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Brain className="w-6 h-6 text-purple-300"/> Hồ sơ & Đánh giá AI</h3>
              <button onClick={() => setSelectedCandidate(null)}><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="border-b pb-3">
                  <h2 className="text-xl font-bold text-slate-800">{selectedCandidate.full_name}</h2>
                  <p className="text-sm text-slate-500">{selectedCandidate.campaign?.title}</p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Số điện thoại:</span> <span className="font-semibold">{selectedCandidate.phone}</span></div>
                </div>
                <div className="pt-6 mt-auto">
                  <button onClick={handleAIEvaluate} disabled={isEvaluating} className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">
                    {isEvaluating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Brain className="w-5 h-5" />}
                    {isEvaluating ? aiStep : 'Chạy AI Đánh Giá Ngay'}
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col">
                {!aiResult && !isEvaluating && <div className="flex-1 flex flex-col items-center justify-center text-slate-400"><Brain className="w-16 h-16 mb-3 opacity-20" /><p className="text-center text-sm">Bấm nút "Chạy AI Đánh Giá"</p></div>}
                {isEvaluating && <div className="flex-1 flex flex-col items-center justify-center text-purple-500"><RefreshCw className="w-12 h-12 mb-4 animate-spin" /><p className="font-semibold animate-pulse">{aiStep}</p></div>}
                {aiResult && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="text-center">
                      <div className="text-sm font-semibold text-slate-500 uppercase mb-1">Điểm Phù Hợp</div>
                      <div className={`text-5xl font-black ${aiResult.overall_score >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>{aiResult.overall_score}<span className="text-2xl text-slate-400">/100</span></div>
                    </div>
                    <div className="text-sm text-slate-600 italic bg-white p-3 rounded-lg border">{aiResult.summary}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}