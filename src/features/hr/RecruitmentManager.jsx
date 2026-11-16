import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import {
  Users, Briefcase, Plus, Search, FileText, X, UserPlus, CheckCircle, Clock,
  XCircle, UploadCloud
} from 'lucide-react';

// Sinh mã / tên file ở module-level: Date.now() là impure, không được nằm trong thân component
// (react-hooks/purity). Handler gọi hàm này vẫn ra timestamp thật tại thời điểm bấm.
const makeCampaignCode = () => `TD-${Date.now().toString().slice(-6)}`;
const makeCvFileName = (cleanName) => `cv/${Date.now()}_${cleanName}`;

// Chuyển ra module-level: hàm trả JSX khai báo trong component body bị react-hooks/static-components.
const getStatusBadge = (status) => {
  switch (status) {
    case 'PENDING': return <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><Clock size={12} /> Chờ duyệt</span>;
    case 'INTERVIEW': return <span className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><UserPlus size={12} /> Phỏng vấn</span>;
    case 'PASSED': return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><CheckCircle size={12} /> Đạt</span>;
    case 'REJECTED': return <span className="px-2.5 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit"><XCircle size={12} /> Từ chối</span>;
    default: return null;
  }
};

export default function RecruitmentManager() {
  const [activeTab, setActiveTab] = useState('campaigns');
  const [campaigns, setCampaigns] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal states
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);

  // Form states
  const [campaignForm, setCampaignForm] = useState({ title: '', department: 'Bộ phận Bếp', quantity: 1, status: 'OPEN' });
  const [candidateForm, setCandidateForm] = useState({ full_name: '', email: '', phone: '', position_applied: '', status: 'PENDING' });
  const [cvFile, setCvFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resCampaigns, resCandidates] = await Promise.all([
        supabase.from('hnm_recruitment_campaigns').select('*').order('created_at', { ascending: false }),
        supabase.from('hnm_candidates').select('*').order('created_at', { ascending: false })
      ]);

      if (resCampaigns.error) throw resCampaigns.error;
      if (resCandidates.error) throw resCandidates.error;

      setCampaigns(resCampaigns.data || []);
      setCandidates(resCandidates.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveCampaign = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...campaignForm,
        campaign_code: makeCampaignCode()
      };
      const { error } = await supabase.from('hnm_recruitment_campaigns').insert([payload]);
      if (error) throw error;

      toast.success('Đã tạo chiến dịch tuyển dụng!');
      setIsCampaignModalOpen(false);
      setCampaignForm({ title: '', department: 'Bộ phận Bếp', quantity: 1, status: 'OPEN' });
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveCandidate = async (e) => {
    e.preventDefault();
    if (!candidateForm.full_name) return toast.error('Vui lòng nhập tên ứng viên');
    setIsSubmitting(true);
    try {
      let cvUrl = null;

      // Upload CV nếu có
      if (cvFile) {
        const cleanName = cvFile.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9.]/g, '_');
        const fileName = makeCvFileName(cleanName);
        const { error: uploadErr } = await supabase.storage.from('documents_repository').upload(fileName, cvFile);
        if (uploadErr) throw new Error('Lỗi upload CV: ' + uploadErr.message);
        const { data: urlData } = supabase.storage.from('documents_repository').getPublicUrl(fileName);
        cvUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('hnm_candidates').insert([{
        ...candidateForm,
        cv_url: cvUrl
      }]);
      if (error) throw error;

      toast.success('Đã thêm hồ sơ ứng viên!');
      setIsCandidateModalOpen(false);
      setCandidateForm({ full_name: '', email: '', phone: '', position_applied: '', status: 'PENDING' });
      setCvFile(null);
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateCandidateStatus = async (id, status) => {
    try {
      const { error } = await supabase.from('hnm_candidates').update({ status }).eq('id', id);
      if (error) throw error;
      toast.success('Đã cập nhật trạng thái');
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Ô "Tìm kiếm..." trước đây không lọc gì — nối vào bảng để hết nút chết.
  const filteredCampaigns = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return campaigns;
    return campaigns.filter((c) => [c.campaign_code, c.title, c.department]
      .some((v) => String(v || '').toLowerCase().includes(q)));
  }, [campaigns, searchTerm]);

  const filteredCandidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) => [c.full_name, c.phone, c.email, c.position_applied]
      .some((v) => String(v || '').toLowerCase().includes(q)));
  }, [candidates, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
            <Users className="text-blue-600 w-8 h-8" /> Quản lý Tuyển dụng
          </h1>
          <p className="text-slate-500 mt-2">Quản lý chiến dịch, hồ sơ ứng viên và AI đánh giá năng lực</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setIsCampaignModalOpen(true)}
            className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-xl font-bold hover:bg-slate-50 transition shadow-sm flex items-center gap-2"
          >
            <Briefcase size={18} /> Tạo chiến dịch
          </button>
          <button
            type="button"
            onClick={() => setIsCandidateModalOpen(true)}
            className="px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition shadow-md flex items-center gap-2"
          >
            <Plus size={18} /> Thêm Ứng viên
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-xl"><Briefcase size={24} /></div>
          <div>
            <p className="text-sm font-semibold text-slate-500">Chiến dịch đang mở</p>
            <h3 className="text-2xl font-bold text-slate-800">{campaigns.filter(c => c.status === 'OPEN').length}</h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl"><Users size={24} /></div>
          <div>
            <p className="text-sm font-semibold text-slate-500">Tổng ứng viên</p>
            <h3 className="text-2xl font-bold text-slate-800">{candidates.length}</h3>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-6 bg-white rounded-t-2xl px-4 pt-2 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('campaigns')}
          className={`px-6 py-4 font-bold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'campaigns' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Briefcase className="w-5 h-5" /> Vị trí Tuyển dụng ({campaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('candidates')}
          className={`px-6 py-4 font-bold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'candidates' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <FileText className="w-5 h-5" /> Hồ sơ Ứng viên ({candidates.length})
        </button>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {activeTab === 'campaigns' ? (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b">
                <tr>
                  <th className="p-4 font-semibold">Mã CD</th>
                  <th className="p-4 font-semibold">Vị trí tuyển dụng</th>
                  <th className="p-4 font-semibold">Bộ phận</th>
                  <th className="p-4 font-semibold text-center">Số lượng</th>
                  <th className="p-4 font-semibold text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr><td colSpan={5} className="p-8 text-center text-slate-500">Đang tải...</td></tr> :
                  filteredCampaigns.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-400">Chưa có chiến dịch nào.</td></tr> :
                    filteredCampaigns.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-4 font-mono text-blue-600 font-bold">{c.campaign_code}</td>
                        <td className="p-4 font-bold text-slate-800">{c.title}</td>
                        <td className="p-4 text-slate-600">{c.department}</td>
                        <td className="p-4 text-center font-semibold">{c.quantity}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${c.status === 'OPEN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                            {c.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}
                          </span>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b">
                <tr>
                  <th className="p-4 font-semibold">Ứng viên</th>
                  <th className="p-4 font-semibold">Liên hệ</th>
                  <th className="p-4 font-semibold">Vị trí</th>
                  <th className="p-4 font-semibold text-center">Trạng thái</th>
                  <th className="p-4 font-semibold text-center">CV</th>
                  <th className="p-4 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr><td colSpan={6} className="p-8 text-center text-slate-500">Đang tải...</td></tr> :
                  filteredCandidates.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">Chưa có ứng viên nào.</td></tr> :
                    filteredCandidates.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-4">
                          <div className="font-bold text-slate-800">{c.full_name}</div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-700">{c.phone}</div>
                          <div className="text-xs text-slate-500">{c.email}</div>
                        </td>
                        <td className="p-4 text-slate-600">{c.position_applied}</td>
                        <td className="p-4 text-center">{getStatusBadge(c.status)}</td>
                        <td className="p-4 text-center">
                          {c.cv_url ? (
                            <a href={c.cv_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-semibold text-xs">Xem CV</a>
                          ) : <span className="text-slate-400 text-xs">Không có</span>}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center justify-center gap-2">
                            <select
                              className="text-xs border border-slate-300 rounded-lg p-1 outline-none"
                              value={c.status}
                              onChange={(e) => updateCandidateStatus(c.id, e.target.value)}
                            >
                              <option value="PENDING">Chờ duyệt</option>
                              <option value="INTERVIEW">Phỏng vấn</option>
                              <option value="PASSED">Đạt</option>
                              <option value="REJECTED">Từ chối</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODAL: THÊM CHIẾN DỊCH */}
      {isCampaignModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><Briefcase size={18} /> Tạo Chiến dịch Tuyển dụng</h2>
              <button type="button" onClick={() => setIsCampaignModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveCampaign} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Vị trí Tuyển dụng *</label>
                <input type="text" required value={campaignForm.title} onChange={e => setCampaignForm({ ...campaignForm, title: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Đầu bếp chính" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Bộ phận</label>
                <select value={campaignForm.department} onChange={e => setCampaignForm({ ...campaignForm, department: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                  <option>Bộ phận Bếp</option>
                  <option>Bộ phận Kho</option>
                  <option>Phòng Kế Toán</option>
                  <option>Quầy Thu Ngân</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Số lượng cần tuyển</label>
                <input type="number" min="1" value={campaignForm.quantity} onChange={e => setCampaignForm({ ...campaignForm, quantity: Number(e.target.value) || 1 })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="pt-4 border-t flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsCampaignModalOpen(false)} className="px-5 py-2 border rounded-xl font-bold">Hủy</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50">
                  {isSubmitting ? 'Đang lưu...' : 'Tạo chiến dịch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: THÊM ỨNG VIÊN */}
      {isCandidateModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><UserPlus size={18} /> Thêm Hồ sơ Ứng viên</h2>
              <button type="button" onClick={() => setIsCandidateModalOpen(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveCandidate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold mb-1">Họ và Tên *</label>
                  <input type="text" required value={candidateForm.full_name} onChange={e => setCandidateForm({ ...candidateForm, full_name: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Nguyễn Văn A" />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Số điện thoại</label>
                  <input type="text" value={candidateForm.phone} onChange={e => setCandidateForm({ ...candidateForm, phone: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="09xx..." />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Email</label>
                  <input type="email" value={candidateForm.email} onChange={e => setCandidateForm({ ...candidateForm, email: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="email@gmail.com" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold mb-1">Vị trí ứng tuyển</label>
                  <input type="text" value={candidateForm.position_applied} onChange={e => setCandidateForm({ ...candidateForm, position_applied: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Đầu bếp chính" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold mb-1">File CV đính kèm (PDF)</label>
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors relative">
                    <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCvFile(e.target.files[0])} className="absolute inset-0 opacity-0 cursor-pointer" />
                    {cvFile ? <p className="text-blue-600 font-bold">{cvFile.name}</p> : <p className="text-slate-500 flex items-center justify-center gap-2"><UploadCloud size={18} /> Click để tải lên CV</p>}
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsCandidateModalOpen(false)} className="px-5 py-2 border rounded-xl font-bold">Hủy</button>
                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50">
                  {isSubmitting ? 'Đang xử lý...' : 'Lưu Hồ sơ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}