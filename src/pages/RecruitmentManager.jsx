import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, Plus, Search, FileText, CheckCircle2, XCircle, 
  Brain, Star, Upload, Download, Phone, Calendar, 
  Briefcase, RefreshCw, X, AlertCircle, Copy, Printer, Filter, Edit
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function RecruitmentManager() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('candidates'); // Mặc định mở tab Ứng viên để thấy AI ngay
  const [loading, setLoading] = useState(true);
  
  const [campaigns, setCampaigns] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // State Modal
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  
  // State AI
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [aiStep, setAiStep] = useState('');
  const [aiResult, setAiResult] = useState(null);

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách Vị trí tuyển dụng
      const { data: campData, error: campErr } = await supabase
        .from('hnm_recruitment_campaigns')
        .select('*')
        .order('created_at', { ascending: false });
      if (campErr) throw campErr;
      setCampaigns(campData || []);

      // 2. Lấy danh sách Ứng viên (Kèm tên vị trí ứng tuyển)
      const { data: candData, error: candErr } = await supabase
        .from('hnm_candidates')
        .select('*, campaign:campaign_id(title)')
        .order('created_at', { ascending: false });
      if (candErr) throw candErr;
      setCandidates(candData || []);

    } catch (err) {
      console.error("Lỗi tải dữ liệu tuyển dụng:", err);
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ==========================================
  // GỌI AI ĐÁNH GIÁ
  // ==========================================
  const handleAIEvaluate = async () => {
    setIsEvaluating(true);
    setAiResult(null);
    setAiStep('AI đang đọc nội dung CV...');

    try {
      // Giả lập thời gian chờ của AI (Thực tế sẽ gọi Supabase Edge Function)
      setTimeout(() => setAiStep('AI đang đối chiếu kỹ năng...'), 1500);
      setTimeout(() => setAiStep('AI đang tổng hợp kết quả...'), 3000);

      // TRONG THỰC TẾ: 
      // const { data, error } = await supabase.functions.invoke('evaluate-cv', { ... });
      
      await new Promise(resolve => setTimeout(resolve, 4000)); // Chờ 4 giây giả lập

      const mockScore = Math.floor(Math.random() * 30) + 70; // Random 70-100
      
      const mockResult = {
        overall_score: mockScore,
        experience_score: Math.floor(Math.random() * 20) + 80,
        skills_score: Math.floor(Math.random() * 30) + 70,
        attitude_score: Math.floor(Math.random() * 10) + 90,
        summary: "Ứng viên có kinh nghiệm phù hợp với vị trí. Kỹ năng quản lý bếp và kiểm soát FEFO rất tốt.",
        strengths: ["Có chứng chỉ VSATTP", "Kinh nghiệm 3 năm tại bếp bệnh viện", "Điểm test lý thuyết xuất sắc"],
        weaknesses: ["Chưa có kinh nghiệm làm việc với hệ thống ERP", "Kỹ năng Excel còn hạn chế"],
        recommendation: mockScore >= 80 ? "NHẬN" : mockScore >= 60 ? "CÂN NHẮC" : "TỪ CHỐI"
      };

      setAiResult(mockResult);
      toast.success("AI đã phân tích xong hồ sơ!");

    } catch (err) {
      toast.error("Lỗi AI: " + err.message);
    } finally {
      setIsEvaluating(false);
      setAiStep('');
    }
  };

  // Cập nhật trạng thái ứng viên (Dropdown)
  const updateCandidateStatus = async (id, newStatus) => {
    try {
      const { error } = await supabase
        .from('hnm_candidates')
        .update({ status: newStatus })
        .eq('id', id);
      
      if (error) throw error;
      toast.success(`Đã chuyển trạng thái sang: ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error("Lỗi cập nhật trạng thái: " + err.message);
    }
  };

  // Lưu điểm AI vào Database
  const handleSaveAIScore = async () => {
    if (!selectedCandidate || !aiResult) return;
    try {
      const { error } = await supabase
        .from('hnm_candidates')
        .update({ 
          test_score: aiResult.overall_score, 
          notes: `[AI Đánh giá]: ${aiResult.summary}`
        })
        .eq('id', selectedCandidate.id);

      if (error) throw error;
      toast.success("Đã lưu điểm đánh giá của AI vào hồ sơ!");
      setSelectedCandidate(null);
      setAiResult(null);
      fetchData();
    } catch (err) {
      toast.error("Lỗi lưu điểm: " + err.message);
    }
  };

  // Lọc dữ liệu
  const filteredCandidates = useMemo(() => {
    return candidates.filter(c => {
      const matchSearch = 
        c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm);
      
      const matchStatus = filterStatus === 'ALL' || c.status === filterStatus;
      
      return matchSearch && matchStatus;
    });
  }, [candidates, searchTerm, filterStatus]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Quản lý Tuyển dụng Nhân sự
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tạo chiến dịch, quản lý ứng viên và tích hợp AI đánh giá</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => navigate('/staff')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm transition-colors">
            <Users className="w-4 h-4 text-emerald-600" /> Hồ sơ Nhân sự
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors">
            <Plus className="w-4 h-4" /> Thêm Ứng viên
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'campaigns' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Vị trí Tuyển dụng ({campaigns.length})
        </button>
        <button
          onClick={() => setActiveTab('candidates')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'candidates' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Hồ sơ Ứng viên ({candidates.length})
        </button>
      </div>

      {/* TAB 1: CHIẾN DỊCH */}
      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map(camp => (
            <div key={camp.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg text-slate-800">{camp.title}</h3>
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded-md">{camp.status}</span>
                </div>
                <p className="text-sm text-slate-500 mb-3">{camp.department} • SL: {camp.quantity}</p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600"><Briefcase className="w-4 h-4 text-slate-400"/> {camp.salary_range}</div>
                  <div className="flex items-center gap-2 text-sm text-slate-600"><Calendar className="w-4 h-4 text-slate-400"/> {camp.working_time}</div>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCampaign(camp)}
                className="w-full py-2 bg-slate-800 text-white rounded-lg font-semibold text-sm hover:bg-slate-700 transition-colors mt-2"
              >
                Xem Mẫu Đăng Bài
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: ỨNG VIÊN (CÓ NÚT AI) */}
      {activeTab === 'candidates' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm tên hoặc SĐT ứng viên..." 
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
                value={searchTerm} 
                onChange={(e) => setSearchTerm(e.target.value)} 
              />
            </div>
            
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter className="w-4 h-4 text-slate-500" />
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full md:w-40 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white font-semibold"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="Mới">Mới</option>
                <option value="Đạt">Đạt</option>
                <option value="Loại">Loại</option>
              </select>
            </div>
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
                {loading ? (
                  <tr><td colSpan="5" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
                ) : filteredCandidates.length === 0 ? (
                  <tr><td colSpan="5" className="text-center py-8 text-slate-500">Không có ứng viên nào.</td></tr>
                ) : (
                  filteredCandidates.map(cand => (
                    <tr key={cand.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{cand.full_name}</div>
                        <div className="text-xs text-slate-500">Ngày nộp: {new Date(cand.apply_date).toLocaleDateString('vi-VN')}</div>
                      </td>
                      <td className="px-4 py-3 text-blue-600 font-medium">{cand.campaign?.title || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <div className="text-slate-700 flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400"/> {cand.phone}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{cand.email}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          cand.status === 'Mới' ? 'bg-blue-100 text-blue-700' :
                          cand.status === 'Đạt' ? 'bg-emerald-100 text-emerald-700' :
                          cand.status === 'Loại' ? 'bg-rose-100 text-rose-700' :
                          'bg-slate-200 text-slate-600'
                        }`}>
                          {cand.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          
                          {/* 🟢 NÚT AI ĐÁNH GIÁ MÀU TÍM */}
                          <button 
                            onClick={() => { setSelectedCandidate(cand); setAiResult(null); }}
                            className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 transition-colors flex items-center gap-1 shadow-sm"
                            title="Dùng AI phân tích CV"
                          >
                            <Brain className="w-3 h-3" /> AI Đánh giá
                          </button>

                          {/* 🟢 NÚT IN PHIẾU TEST */}
                          <button 
                            onClick={() => toast.info(`Đang tạo phiếu test cho: ${cand.full_name}`)}
                            className="px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" /> In Phiếu Test
                          </button>

                          {/* 🟢 DROPDOWN CẬP NHẬT TRẠNG THÁI */}
                          <select 
                            value={cand.status}
                            onChange={(e) => updateCandidateStatus(cand.id, e.target.value)}
                            className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold bg-white outline-none cursor-pointer hover:border-blue-400"
                          >
                            <option value="Mới">Mới</option>
                            <option value="Đạt">Đạt</option>
                            <option value="Loại">Loại</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT CHIẾN DỊCH (MẪU ĐĂNG BÀI) */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400"/> Mẫu Đăng Bài Tuyển Dụng
              </h3>
              <button onClick={() => setSelectedCampaign(null)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <h2 className="text-2xl font-black text-center text-blue-700 uppercase">{selectedCampaign.title}</h2>
              <div className="text-center font-semibold text-slate-600 mb-6">Số lượng: {selectedCampaign.quantity} | {selectedCampaign.salary_range}</div>
              
              <div className="space-y-3 text-sm text-slate-700">
                <p><strong>📍 Bộ phận:</strong> {selectedCampaign.department}</p>
                <p><strong>⏰ Thời gian làm việc:</strong> {selectedCampaign.working_time}</p>
                <p><strong>🎂 Độ tuổi:</strong> {selectedCampaign.age_requirement}</p>
                <p><strong>🎁 Phúc lợi:</strong> {selectedCampaign.allowances}</p>
                <p><strong>💰 Thưởng:</strong> {selectedCampaign.bonus}</p>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mt-4">
                  <strong className="block mb-2 text-slate-800">📋 Yêu cầu công việc:</strong>
                  <p className="whitespace-pre-wrap">{selectedCampaign.requirements}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL AI ĐÁNH GIÁ ỨNG VIÊN */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 px-6 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Brain className="w-6 h-6 text-purple-300"/> Hồ sơ & Đánh giá AI
              </h3>
              <button onClick={() => setSelectedCandidate(null)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* CỘT TRÁI: THÔNG TIN ỨNG VIÊN */}
              <div className="space-y-4">
                <div className="border-b pb-3">
                  <h2 className="text-xl font-bold text-slate-800">{selectedCandidate.full_name}</h2>
                  <p className="text-sm text-slate-500">{selectedCandidate.campaign?.title}</p>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Số điện thoại:</span> <span className="font-semibold">{selectedCandidate.phone}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Email:</span> <span className="font-semibold">{selectedCandidate.email || 'N/A'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Điểm Test trực tiếp:</span> <span className="font-bold text-blue-600 text-lg">{selectedCandidate.test_score || 'Chưa có'}</span></div>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <span className="text-sm font-semibold text-slate-700">File CV đính kèm</span>
                  </div>
                  <button className="text-blue-600 hover:underline text-sm font-semibold flex items-center gap-1">
                    <Download className="w-4 h-4" /> Tải về
                  </button>
                </div>

                <div className="pt-6 mt-auto">
                  <button 
                    onClick={handleAIEvaluate}
                    disabled={isEvaluating}
                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold rounded-lg flex items-center justify-center gap-2 hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg shadow-purple-200 disabled:opacity-50"
                  >
                    {isEvaluating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Brain className="w-5 h-5" />}
                    {isEvaluating ? aiStep : 'Chạy AI Đánh Giá Ngay'}
                  </button>
                </div>
              </div>

              {/* CỘT PHẢI: KẾT QUẢ AI */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col">
                {!aiResult && !isEvaluating && (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                    <Brain className="w-16 h-16 mb-3 opacity-20" />
                    <p className="text-center text-sm">Bấm nút "Chạy AI Đánh Giá"<br/>để xem kết quả phân tích</p>
                  </div>
                )}

                {isEvaluating && (
                  <div className="flex-1 flex flex-col items-center justify-center text-purple-500">
                    <RefreshCw className="w-12 h-12 mb-4 animate-spin" />
                    <p className="font-semibold animate-pulse">{aiStep}</p>
                  </div>
                )}

                {aiResult && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="text-center">
                      <div className="text-sm font-semibold text-slate-500 uppercase mb-1">Điểm Phù Hợp</div>
                      <div className={`text-5xl font-black ${aiResult.overall_score >= 80 ? 'text-emerald-500' : aiResult.overall_score >= 60 ? 'text-amber-500' : 'text-rose-500'}`}>
                        {aiResult.overall_score}<span className="text-2xl text-slate-400">/100</span>
                      </div>
                      <div className={`mt-2 inline-block px-3 py-1 rounded-full text-sm font-bold ${
                        aiResult.recommendation === 'NHẬN' ? 'bg-emerald-100 text-emerald-700' : 
                        aiResult.recommendation === 'CÂN NHẮC' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {aiResult.recommendation}
                      </div>
                    </div>

                    <div className="text-sm text-slate-600 italic bg-white p-3 rounded-lg border border-slate-200">
                      "{aiResult.summary}"
                    </div>

                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase mb-1">Điểm mạnh</div>
                      <ul className="text-sm text-emerald-700 space-y-1 list-disc pl-4">
                        {aiResult.strengths.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>

                    <div>
                      <div className="text-xs font-bold text-slate-500 uppercase mb-1">Điểm cần lưu ý</div>
                      <ul className="text-sm text-rose-700 space-y-1 list-disc pl-4">
                        {aiResult.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    </div>

                    <div className="pt-4 border-t mt-auto flex gap-2">
                      <button 
                        onClick={handleSaveAIScore}
                        className="flex-1 py-2 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-700 transition-colors"
                      >
                        Lưu điểm vào hồ sơ
                      </button>
                    </div>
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