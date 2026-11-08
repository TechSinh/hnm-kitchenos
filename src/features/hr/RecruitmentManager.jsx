import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, Search, 
  Brain, Phone, X, Printer
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function RecruitmentManager() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('candidates'); 
  const [, setLoading] = useState(true);
  
  const [campaigns, setCampaigns] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [printCandidate, setPrintCandidate] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: campData, error: campaignError } = await supabase.from('hnm_recruitment_campaigns').select('*').order('created_at', { ascending: false });
      if (campaignError) throw campaignError;
      setCampaigns(campData || []);

      const { data: candData, error: candidateError } = await supabase.from('hnm_candidates').select('*, campaign:campaign_id(title)').order('created_at', { ascending: false });
      if (candidateError) throw candidateError;
      setCandidates(candData || []);
    } catch (err) { toast.error('Không tải được dữ liệu tuyển dụng: ' + err.message); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const updateCandidateStatus = async (id, newStatus) => {
    try {
      const { data, error } = await supabase.from('hnm_candidates').update({ status: newStatus }).eq('id', id).select('id');
      if (error) throw error;
      if (!data || data.length !== 1) throw new Error('Không xác nhận được cập nhật ứng viên.');
      toast.success(`Đã chuyển trạng thái sang: ${newStatus}`);
      fetchData();
    } catch (err) { console.error('Lỗi cập nhật ứng viên:', err); toast.error("Lỗi cập nhật"); }
  };

  const filteredCandidates = candidates.filter(c => {
    const matchSearch = c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone?.includes(searchTerm);
    const matchStatus = filterStatus === 'ALL' || c.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <style>
        {`
          @media print {
            @page { size: A4 portrait; margin: 20mm 20mm 20mm 30mm; }

            body * {
              visibility: hidden !important;
            }

            #candidate-print-modal,
            #candidate-print-modal * {
              visibility: visible !important;
            }

            #candidate-print-modal {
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

            #candidate-print-modal .no-print {
              display: none !important;
            }

            #candidate-print-area {
              width: auto !important;
              max-width: none !important;
              min-height: 0 !important;
              padding: 0 !important;
              margin: 0 !important;
              border: 0 !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              color: black !important;
              font-family: "Times New Roman", Times, serif !important;
              font-size: 12pt !important;
              line-height: 1.15 !important;
            }

            #candidate-print-area * {
              color: black !important;
              background: transparent !important;
              box-shadow: none !important;
              font-family: "Times New Roman", Times, serif !important;
              line-height: 1.15 !important;
            }

            #candidate-print-area h1,
            #candidate-print-area h2 {
              font-size: 13pt !important;
            }

            #candidate-print-area tr,
            #candidate-print-area .signature-area {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}
      </style>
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
                        <button onClick={() => setSelectedCandidate(cand)} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 flex items-center gap-1 shadow-sm">
                          <Brain className="w-3 h-3" /> AI Đánh giá
                        </button>
                        <button onClick={() => setPrintCandidate(cand)} className="px-3 py-1.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 flex items-center gap-1">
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
                  <p role="status" className="rounded bg-amber-50 p-3 text-sm text-amber-900">Đánh giá AI chưa được kết nối và chưa khả dụng. Vui lòng đánh giá hồ sơ theo quy trình nhân sự.</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 flex flex-col">
                <p className="text-sm text-slate-600">Chưa có kết quả đánh giá AI được xác thực.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {printCandidate && (
        <div id="candidate-print-modal" className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4">
          <div className="no-print fixed right-4 top-4 z-10 flex gap-2">
            <button onClick={() => setPrintCandidate(null)} className="rounded-lg bg-slate-700 px-4 py-2 font-semibold text-white">
              Đóng
            </button>
            <button onClick={() => window.print()} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">
              <Printer className="h-4 w-4" /> In ngay
            </button>
          </div>

          <section id="candidate-print-area" className="my-8 min-h-[297mm] w-full max-w-[210mm] bg-white p-10 text-slate-900 shadow-2xl">
            <div className="mb-8 text-center">
              <h1 className="mb-2 font-bold uppercase">Phiếu đánh giá phỏng vấn tuyển dụng</h1>
              <p>Bộ phận Nhân sự - HNM KitchenOS</p>
            </div>

            <table className="mb-6 w-full border-collapse">
              <tbody>
                <tr>
                  <th className="w-1/4 border border-black p-2 text-left">Họ và tên</th>
                  <td className="border border-black p-2">{printCandidate.full_name || '........................................'}</td>
                </tr>
                <tr>
                  <th className="border border-black p-2 text-left">Vị trí ứng tuyển</th>
                  <td className="border border-black p-2">{printCandidate.campaign?.title || '........................................'}</td>
                </tr>
                <tr>
                  <th className="border border-black p-2 text-left">Số điện thoại</th>
                  <td className="border border-black p-2">{printCandidate.phone || '........................................'}</td>
                </tr>
                <tr>
                  <th className="border border-black p-2 text-left">Ngày tiếp nhận</th>
                  <td className="border border-black p-2">
                    {printCandidate.apply_date ? new Date(printCandidate.apply_date).toLocaleDateString('vi-VN') : '........................................'}
                  </td>
                </tr>
              </tbody>
            </table>

            <h2 className="mb-2 font-bold">I. Nội dung đánh giá</h2>
            <table className="mb-6 w-full border-collapse">
              <thead>
                <tr>
                  <th className="w-12 border border-black p-2">STT</th>
                  <th className="border border-black p-2 text-left">Tiêu chí</th>
                  <th className="w-24 border border-black p-2">Điểm</th>
                  <th className="w-1/3 border border-black p-2">Nhận xét</th>
                </tr>
              </thead>
              <tbody>
                {['Kinh nghiệm phù hợp với vị trí', 'Kiến thức an toàn thực phẩm và quy trình', 'Kỹ năng chuyên môn', 'Khả năng phối hợp và làm việc theo ca'].map((criterion, index) => (
                  <tr key={criterion}>
                    <td className="border border-black p-2 text-center">{index + 1}</td>
                    <td className="border border-black p-2">{criterion}</td>
                    <td className="border border-black p-2">&nbsp;</td>
                    <td className="border border-black p-2">&nbsp;</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2 className="mb-2 font-bold">II. Câu hỏi và ghi nhận</h2>
            <div className="mb-2 h-24 border border-black" />
            <div className="mb-6 h-24 border border-black" />

            <h2 className="mb-2 font-bold">III. Kết luận</h2>
            <p className="mb-8">Kết quả: [ ] Đạt{' \u2003'} [ ] Cân nhắc{' \u2003'} [ ] Không đạt</p>

            <div className="signature-area flex justify-between text-center">
              <div className="w-1/2">
                <p className="font-bold">Ứng viên</p>
                <p className="mb-16 italic">(Ký và ghi rõ họ tên)</p>
              </div>
              <div className="w-1/2">
                <p className="font-bold">Người phỏng vấn</p>
                <p className="mb-16 italic">(Ký và ghi rõ họ tên)</p>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}