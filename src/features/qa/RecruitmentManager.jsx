import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Briefcase, UserPlus, Search, Loader2, X, 
  Printer, FileText, CheckCircle2, XCircle, 
  Clock, UploadCloud, Users, Send
} from 'lucide-react';

const INITIAL_CAMPAIGN = {
  title: '',
  department: 'Bếp trung tâm',
  quantity: 1,
  requirements: '',
  benefits: 'Đóng BHXH đầy đủ, bao ăn ca, môi trường chuyên nghiệp...'
};

const INITIAL_CANDIDATE = {
  campaign_id: '',
  full_name: '',
  phone: '',
  email: '',
  notes: ''
};

export default function RecruitmentManager() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('campaigns'); // 'campaigns' | 'candidates'
  
  const [campaigns, setCampaigns] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  
  // Print Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [printType, setPrintType] = useState('test'); // 'test' | 'post'
  const [selectedData, setSelectedData] = useState(null);

  // Forms
  const [campaignForm, setCampaignForm] = useState(INITIAL_CAMPAIGN);
  const [candidateForm, setCandidateForm] = useState(INITIAL_CANDIDATE);
  const [cvFile, setCvFile] = useState(null);
  
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // --- FETCH DATA ---
  const fetchData = async () => {
    setLoading(true);
    try {
      const [campRes, candRes] = await Promise.all([
        supabase.from('hnm_recruitment_campaigns').select('*').order('created_at', { ascending: false }),
        supabase.from('hnm_candidates').select('*, hnm_recruitment_campaigns(title)').order('created_at', { ascending: false })
      ]);
      
      if (campRes.error) throw campRes.error;
      if (candRes.error) throw candRes.error;
      
      setCampaigns(campRes.data || []);
      setCandidates(candRes.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // --- HANDLERS ---
  const handleCreateCampaign = async () => {
    if (!campaignForm.title) return toast.error('Vui lòng nhập vị trí tuyển dụng');
    setSubmitting(true);
    try {
      const { error } = await supabase.from('hnm_recruitment_campaigns').insert([{ ...campaignForm, created_by: user?.id }]);
      if (error) throw error;
      toast.success('Đã tạo chiến dịch tuyển dụng!');
      setIsCampaignModalOpen(false);
      setCampaignForm(INITIAL_CAMPAIGN);
      fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCandidate = async () => {
    if (!candidateForm.campaign_id || !candidateForm.full_name || !candidateForm.phone) {
      return toast.error('Vui lòng nhập Vị trí, Tên và SĐT ứng viên');
    }
    setSubmitting(true);
    try {
      let cvUrl = null;
      if (cvFile) {
        const cleanName = cvFile.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9.]/g, '_');
        const fileName = `cv/${Date.now()}_${cleanName}`;
        const { error: upErr } = await supabase.storage.from('documents').upload(fileName, cvFile);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from('documents').getPublicUrl(fileName);
        cvUrl = data.publicUrl;
      }

      const { error } = await supabase.from('hnm_candidates').insert([{ ...candidateForm, cv_url: cvUrl }]);
      if (error) throw error;
      
      toast.success('Đã thêm ứng viên!');
      setIsCandidateModalOpen(false);
      setCandidateForm(INITIAL_CANDIDATE);
      setCvFile(null);
      fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCandidateStatus = async (id, newStatus) => {
    try {
      const { error } = await supabase.from('hnm_candidates').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      toast.success('Đã cập nhật trạng thái');
      fetchData();
    } catch (err) {
      toast.error('Lỗi cập nhật');
    }
  };

  const handlePrint = (type, data) => {
    setPrintType(type);
    setSelectedData(data);
    setIsPrintModalOpen(true);
  };

  // --- UI HELPERS ---
  const getStatusBadge = (status) => {
    switch(status) {
      case 'New': return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-[11px] font-bold">Mới nộp</span>;
      case 'Tested': return <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-md text-[11px] font-bold">Đã Test</span>;
      case 'Passed': return <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md text-[11px] font-bold">Đạt</span>;
      case 'Rejected': return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-md text-[11px] font-bold">Loại</span>;
      default: return null;
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10 print:p-0">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Briefcase className="text-blue-600" /> Quản lý Tuyển dụng Nhân sự
          </h1>
          <p className="text-sm text-slate-500 mt-1">Tạo chiến dịch, quản lý ứng viên và in phiếu Test</p>
        </div>
        
        <div className="flex gap-3">
          {activeTab === 'campaigns' ? (
            <button onClick={() => setIsCampaignModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition flex items-center gap-2">
              <Plus size={18} /> Tạo Vị trí Tuyển dụng
            </button>
          ) : (
            <button onClick={() => setIsCandidateModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition flex items-center gap-2">
              <UserPlus size={18} /> Thêm Ứng viên
            </button>
          )}
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 print:hidden">
        <button 
          onClick={() => setActiveTab('campaigns')} 
          className={`px-6 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition ${activeTab === 'campaigns' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <Users size={18} /> Vị trí Tuyển dụng ({campaigns.length})
        </button>
        <button 
          onClick={() => setActiveTab('candidates')} 
          className={`px-6 py-3 font-bold text-sm border-b-2 flex items-center gap-2 transition ${activeTab === 'candidates' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <UserPlus size={18} /> Hồ sơ Ứng viên ({candidates.length})
        </button>
      </div>

      {/* TAB 1: CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {campaigns.map(camp => (
            <div key={camp.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-full">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-800">{camp.title}</h3>
                  <p className="text-sm text-slate-500">{camp.department} • Cần tuyển: {camp.quantity}</p>
                </div>
                {camp.status === 'Open' ? <span className="w-2 h-2 rounded-full bg-emerald-500 mt-2"></span> : <span className="w-2 h-2 rounded-full bg-red-500 mt-2"></span>}
              </div>
              <div className="flex-1 space-y-2 mb-4">
                <p className="text-xs text-slate-600 line-clamp-3"><strong className="text-slate-700">Yêu cầu:</strong> {camp.requirements || 'Chưa cập nhật'}</p>
              </div>
              <div className="flex gap-2 pt-3 border-t border-slate-100 mt-auto">
                <button onClick={() => handlePrint('post', camp)} className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1">
                  <FileText size={14}/> Mẫu đăng Fanpage
                </button>
              </div>
            </div>
          ))}
          {campaigns.length === 0 && !loading && (
            <div className="col-span-full text-center py-10 text-slate-400">Chưa có chiến dịch tuyển dụng nào.</div>
          )}
        </div>
      )}

      {/* TAB 2: CANDIDATES */}
      {activeTab === 'candidates' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold">Ứng viên</th>
                  <th className="p-4 font-semibold">Vị trí ứng tuyển</th>
                  <th className="p-4 font-semibold">Liên hệ</th>
                  <th className="p-4 font-semibold text-center">Trạng thái</th>
                  <th className="p-4 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map(cand => (
                  <tr key={cand.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{cand.full_name}</div>
                      <div className="text-xs text-slate-500">Ngày nộp: {new Date(cand.apply_date).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="p-4 font-semibold text-blue-700">
                      {cand.hnm_recruitment_campaigns?.title || 'N/A'}
                    </td>
                    <td className="p-4">
                      <div className="text-slate-700">{cand.phone}</div>
                      <div className="text-xs text-slate-500">{cand.email || 'Không có email'}</div>
                      {cand.cv_url && <a href={cand.cv_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">Xem CV đính kèm</a>}
                    </td>
                    <td className="p-4 text-center">{getStatusBadge(cand.status)}</td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => handlePrint('test', cand)} className="px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition flex items-center gap-1">
                          <Printer size={14}/> In Phiếu Test
                        </button>
                        
                        {/* Dropdown đổi trạng thái nhanh */}
                        <select 
                          value={cand.status} 
                          onChange={(e) => handleUpdateCandidateStatus(cand.id, e.target.value)}
                          className="border border-slate-300 rounded-lg text-xs px-2 py-1.5 outline-none focus:border-emerald-500"
                        >
                          <option value="New">Mới</option>
                          <option value="Tested">Đã Test</option>
                          <option value="Passed">Đạt</option>
                          <option value="Rejected">Loại</option>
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

      {/* ================= MODALS ================= */}
      
      {/* 1. MODAL TẠO CHIẾN DỊCH */}
      {isCampaignModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold">Tạo Vị trí Tuyển dụng</h2>
              <button onClick={() => setIsCampaignModalOpen(false)}><X size={20}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div><label className="block text-sm font-semibold mb-1">Vị trí <span className="text-red-500">*</span></label><input type="text" value={campaignForm.title} onChange={e => setCampaignForm({...campaignForm, title: e.target.value})} placeholder="VD: Đầu bếp chính" className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-semibold mb-1">Bộ phận</label><input type="text" value={campaignForm.department} onChange={e => setCampaignForm({...campaignForm, department: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" /></div>
                <div><label className="block text-sm font-semibold mb-1">Số lượng</label><input type="number" value={campaignForm.quantity} onChange={e => setCampaignForm({...campaignForm, quantity: Number(e.target.value)})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500" /></div>
              </div>
              <div><label className="block text-sm font-semibold mb-1">Yêu cầu công việc</label><textarea rows={3} value={campaignForm.requirements} onChange={e => setCampaignForm({...campaignForm, requirements: e.target.value})} placeholder="- Có kinh nghiệm 2 năm..." className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500 resize-none" /></div>
              <div><label className="block text-sm font-semibold mb-1">Quyền lợi</label><textarea rows={2} value={campaignForm.benefits} onChange={e => setCampaignForm({...campaignForm, benefits: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-500 resize-none" /></div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
              <button onClick={() => setIsCampaignModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border rounded-lg">Hủy</button>
              <button onClick={handleCreateCampaign} disabled={submitting} className="px-5 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg">{submitting ? 'Đang lưu...' : 'Tạo mới'}</button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MODAL THÊM ỨNG VIÊN */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm print:hidden">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold">Thêm Ứng viên mới</h2>
              <button onClick={() => setIsCandidateModalOpen(false)}><X size={20}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Vị trí ứng tuyển <span className="text-red-500">*</span></label>
                <select value={candidateForm.campaign_id} onChange={e => setCandidateForm({...candidateForm, campaign_id: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-500">
                  <option value="">-- Chọn vị trí --</option>
                  {campaigns.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-semibold mb-1">Họ tên <span className="text-red-500">*</span></label><input type="text" value={candidateForm.full_name} onChange={e => setCandidateForm({...candidateForm, full_name: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-500" /></div>
                <div><label className="block text-sm font-semibold mb-1">Số điện thoại <span className="text-red-500">*</span></label><input type="text" value={candidateForm.phone} onChange={e => setCandidateForm({...candidateForm, phone: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-500" /></div>
              </div>
              <div><label className="block text-sm font-semibold mb-1">Email</label><input type="email" value={candidateForm.email} onChange={e => setCandidateForm({...candidateForm, email: e.target.value})} className="w-full border rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-500" /></div>
              <div>
                <label className="block text-sm font-semibold mb-1">Tải lên CV (PDF/Word)</label>
                <input type="file" ref={fileInputRef} onChange={e => setCvFile(e.target.files[0])} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100" />
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
              <button onClick={() => setIsCandidateModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border rounded-lg">Hủy</button>
              <button onClick={handleCreateCandidate} disabled={submitting} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg">{submitting ? 'Đang lưu...' : 'Lưu Ứng viên'}</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. MODAL IN ẤN (PHIẾU TEST HOẶC MẪU ĐĂNG BÀI) */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto print:max-h-none print:shadow-none print:w-full">
            
            {/* Thanh công cụ (Ẩn khi in) */}
            <div className="sticky top-0 bg-slate-800 p-4 text-white flex justify-between items-center z-10 print:hidden">
              <h2 className="text-lg font-bold">{printType === 'test' ? 'Phiếu Bài Test' : 'Mẫu Đăng Tuyển Dụng'}</h2>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="px-4 py-2 bg-blue-600 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition">
                  <Printer size={18}/> In Ngay
                </button>
                <button onClick={() => setIsPrintModalOpen(false)} className="px-4 py-2 bg-slate-700 rounded-lg text-sm font-bold hover:bg-slate-600 transition">
                  Đóng
                </button>
              </div>
            </div>

            {/* NỘI DUNG BẢN IN */}
            <div className="p-8 print:p-0 text-slate-900 font-sans">
              {printType === 'test' ? (
                // MẪU PHIẾU TEST
                <div>
                  <div className="flex justify-between items-start border-b-2 border-black pb-4 mb-6">
                    <div>
                      <h2 className="font-bold text-lg uppercase">Công ty Hoàng Nhật Minh</h2>
                      <p className="text-sm">Bếp ăn Bệnh viện Bạch Mai CS2</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm italic">Mã bài test: TEST-{selectedData?.id?.substring(0,5).toUpperCase()}</p>
                      <p className="text-sm">Ngày: {new Date().toLocaleDateString('vi-VN')}</p>
                    </div>
                  </div>

                  <h1 className="text-2xl font-black text-center mb-8 uppercase">Phiếu Bài Test Tuyển Dụng</h1>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8 text-sm">
                    <div><strong>Họ tên ứng viên:</strong> {selectedData?.full_name}</div>
                    <div><strong>SĐT:</strong> {selectedData?.phone}</div>
                    <div className="col-span-2"><strong>Vị trí ứng tuyển:</strong> {selectedData?.hnm_recruitment_campaigns?.title}</div>
                  </div>

                  <div className="mb-6">
                    <h3 className="font-bold text-lg mb-2 border-b border-gray-300 pb-1">PHẦN I: TRẮC NGHIỆM (Khoanh tròn đáp án đúng)</h3>
                    <div className="space-y-4 text-sm mt-3">
                      <div>
                        <p><strong>Câu 1:</strong> Nhiệt độ an toàn để bảo quản thực phẩm trong tủ mát là bao nhiêu?</p>
                        <p className="ml-4 mt-1">A. -20°C đến -18°C &nbsp;&nbsp; B. 0°C đến 5°C &nbsp;&nbsp; C. 2°C đến 8°C &nbsp;&nbsp; D. 10°C đến 15°C</p>
                      </div>
                      <div>
                        <p><strong>Câu 2:</strong> Thời gian lưu mẫu thức ăn theo quy định của Bộ Y tế là:</p>
                        <p className="ml-4 mt-1">A. 12 giờ &nbsp;&nbsp; B. 24 giờ &nbsp;&nbsp; C. 36 giờ &nbsp;&nbsp; D. 48 giờ</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-lg mb-2 border-b border-gray-300 pb-1">PHẦN II: TỰ LUẬN</h3>
                    <div className="space-y-4 text-sm mt-3">
                      <div>
                        <p><strong>Câu 3:</strong> Nếu phát hiện nguyên liệu (thịt bò) có mùi lạ khi vừa nhập kho, bạn sẽ xử lý như thế nào theo quy trình Nhãn đỏ (Red Tag)?</p>
                        <div className="h-24 border border-dashed border-gray-300 rounded mt-2"></div>
                      </div>
                      <div>
                        <p><strong>Câu 4:</strong> Trình bày quy trình 3 bước kiểm thực mà bạn đã được đào tạo?</p>
                        <div className="h-32 border border-dashed border-gray-300 rounded mt-2"></div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-12 flex justify-between text-sm">
                    <div>
                      <p className="font-bold">Điểm số:</p>
                      <p className="text-3xl mt-2">....... / 10</p>
                    </div>
                    <div className="text-center">
                      <p className="italic mb-16">Người chấm thi (Ký và ghi rõ họ tên)</p>
                      <p className="border-t border-black pt-1 px-8"></p>
                    </div>
                  </div>
                </div>
              ) : (
                // MẪU ĐĂNG TUYỂN DỤNG FANPAGE
                <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                  <div className="text-center mb-6">
                    <h2 className="text-2xl font-black text-blue-700 uppercase tracking-tight">CÔNG TY HOÀNG NHẬT MINH TUYỂN DỤNG</h2>
                    <p className="text-lg font-bold text-gray-700">Vị trí: {selectedData?.title} (SL: {selectedData?.quantity})</p>
                  </div>
                  
                  <div className="space-y-4 text-base leading-relaxed">
                    <p>🚀 Dự án <strong>Bếp ăn Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)</strong> đang mở rộng quy mô, chúng tôi cần tuyển gấp nhân sự cho vị trí <strong>{selectedData?.title}</strong>.</p>
                    
                    <div>
                      <p className="font-bold text-blue-600 mb-1">📌 MÔ TẢ CÔNG VIỆC:</p>
                      <p className="whitespace-pre-wrap">{selectedData?.requirements || 'Thực hiện các công việc theo sự phân công của Bếp trưởng. Đảm bảo vệ sinh an toàn thực phẩm.'}</p>
                    </div>

                    <div>
                      <p className="font-bold text-blue-600 mb-1">🎁 QUYỀN LỢI ĐƯỢC HƯỞNG:</p>
                      <p className="whitespace-pre-wrap">{selectedData?.benefits}</p>
                    </div>

                    <div>
                      <p className="font-bold text-blue-600 mb-1">📍 ĐỊA ĐIỂM LÀM VIỆC:</p>
                      <p>Bệnh viện Bạch Mai Cơ sở 2, Phường Đông Thành, TP. Ninh Bình.</p>
                    </div>

                    <div className="bg-white p-4 rounded-lg border border-blue-200 mt-4 shadow-sm">
                      <p className="font-bold text-red-600 mb-2">📞 LIÊN HỆ ỨNG TUYỂN NGAY:</p>
                      <p>Hotline/Zalo: <strong>098x.xxx.xxx</strong> (Phòng Nhân sự)</p>
                      <p>Hoặc nộp hồ sơ trực tiếp tại Văn phòng Bếp ăn.</p>
                      <p className="italic text-sm mt-2 text-gray-600">* Ưu tiên ứng viên nộp hồ sơ sớm!</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}