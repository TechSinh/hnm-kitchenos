import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle, XCircle, FileText, Search, Plus, 
  Clock, AlertCircle, RefreshCw, Eye, ShieldCheck, X, Send
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function ApprovalManager() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // State cho Modal Xem chi tiết & Phê duyệt
  const [selectedReq, setSelectedReq] = useState(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState(''); // 'APPROVE' hoặc 'REJECT'
  const [feedbackNote, setFeedbackNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hàm format tiền
  const formatVND = (amount) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  // Hàm format ngày
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_approval_requests')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setRequests(data || []);
    } catch (err) {
      console.error("Lỗi tải danh sách đề xuất:", err);
      toast.error("Không thể tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Mở Modal xử lý
  const openActionModal = (req, type) => {
    setSelectedReq(req);
    setActionType(type);
    setFeedbackNote('');
    setIsActionModalOpen(true);
  };

  // Xử lý Phê duyệt / Từ chối
  const handleProcessAction = async (e) => {
    e.preventDefault();
    if (actionType === 'REJECT' && !feedbackNote.trim()) {
      return toast.error("Vui lòng nhập lý do từ chối!");
    }

    setIsSubmitting(true);
    try {
      const newStatus = actionType === 'APPROVE' ? 'Approved' : 'Rejected';
      
      // Lưu ý: Cập nhật trạng thái và ghi chú phản hồi
      // (Giả sử bảng của bạn có cột description để lưu ghi chú, hoặc bạn có thể thêm cột 'approval_note')
      const updateData = {
        status: newStatus,
        // Nếu bạn có cột approval_note trong DB thì bỏ comment dòng dưới:
        // approval_note: feedbackNote 
        description: `${selectedReq.description || ''}\n\n[Phản hồi: ${feedbackNote}]`
      };

      const { error } = await supabase
        .from('hnm_approval_requests')
        .update(updateData)
        .eq('id', selectedReq.id);

      if (error) throw error;

      toast.success(actionType === 'APPROVE' ? "Đã phê duyệt thành công!" : "Đã từ chối đề xuất!");
      setIsActionModalOpen(false);
      fetchRequests(); // Tải lại danh sách
    } catch (err) {
      toast.error("Lỗi xử lý: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Lọc dữ liệu
  const filteredRequests = useMemo(() => {
    return requests.filter(req => {
      const matchSearch = 
        req.request_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.title?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStatus = filterStatus === 'ALL' || req.status === filterStatus;
      
      return matchSearch && matchStatus;
    });
  }, [requests, searchTerm, filterStatus]);

  // Thống kê
  const stats = useMemo(() => {
    return {
      pending: requests.filter(r => r.status === 'Pending').length,
      approved: requests.filter(r => r.status === 'Approved').length,
      rejected: requests.filter(r => r.status === 'Rejected').length,
    };
  }, [requests]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-blue-600" /> Đề xuất & Phê duyệt
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quy trình trình ký, xin duyệt kinh phí và mua sắm nội bộ</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors">
          <Plus className="w-4 h-4" /> Tạo đề xuất mới
        </button>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <button 
          onClick={() => setFilterStatus('Pending')}
          className={`p-5 rounded-xl border text-left transition-all ${filterStatus === 'Pending' ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-200' : 'bg-white border-slate-200 shadow-sm hover:border-amber-300'}`}
        >
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            ĐANG CHỜ DUYỆT <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats.pending}</div>
        </button>

        <button 
          onClick={() => setFilterStatus('Approved')}
          className={`p-5 rounded-xl border text-left transition-all ${filterStatus === 'Approved' ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200' : 'bg-white border-slate-200 shadow-sm hover:border-emerald-300'}`}
        >
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            ĐÃ DUYỆT <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats.approved}</div>
        </button>

        <button 
          onClick={() => setFilterStatus('Rejected')}
          className={`p-5 rounded-xl border text-left transition-all ${filterStatus === 'Rejected' ? 'bg-red-50 border-red-300 ring-2 ring-red-200' : 'bg-white border-slate-200 shadow-sm hover:border-red-300'}`}
        >
          <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">
            BỊ TỪ CHỐI <XCircle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
        </button>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã đề xuất, tiêu đề..." 
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-500">Trạng thái:</span>
          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-sm font-semibold"
          >
            <option value="ALL">Tất cả</option>
            <option value="Pending">Chờ duyệt</option>
            <option value="Approved">Đã duyệt</option>
            <option value="Rejected">Từ chối</option>
          </select>
          <button onClick={fetchRequests} className="p-2 ml-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors" title="Làm mới">
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã đề xuất</th>
                <th className="px-4 py-3 font-semibold">Tiêu đề & Người tạo</th>
                <th className="px-4 py-3 font-semibold text-right">Số tiền</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredRequests.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Không có đề xuất nào.</td></tr>
              ) : (
                filteredRequests.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono text-blue-600 font-bold">{req.request_code}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{formatDate(req.created_at)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{req.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Người tạo: {req.created_by || 'Admin'}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-700">
                      {formatVND(req.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {req.status === 'Pending' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-700"><Clock className="w-3 h-3"/> Chờ duyệt</span>}
                      {req.status === 'Approved' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-700"><CheckCircle className="w-3 h-3"/> Đã duyệt</span>}
                      {req.status === 'Rejected' && <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-red-100 text-red-700"><XCircle className="w-3 h-3"/> Từ chối</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Nút Xem chi tiết */}
                        <button 
                          onClick={() => { setSelectedReq(req); setIsActionModalOpen(true); setActionType('VIEW'); }}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        
                        {/* Nút Duyệt / Từ chối (Chỉ hiện khi đang chờ duyệt) */}
                        {req.status === 'Pending' && (
                          <>
                            <button 
                              onClick={() => openActionModal(req, 'APPROVE')} 
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" 
                              title="Phê duyệt"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => openActionModal(req, 'REJECT')} 
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                              title="Từ chối"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL XEM CHI TIẾT & XỬ LÝ */}
      {isActionModalOpen && selectedReq && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            
            {/* Header Modal */}
            <div className={`px-5 py-4 flex justify-between items-center text-white ${actionType === 'APPROVE' ? 'bg-emerald-600' : actionType === 'REJECT' ? 'bg-red-600' : 'bg-slate-800'}`}>
              <h3 className="font-bold text-lg flex items-center gap-2">
                {actionType === 'VIEW' && <><FileText className="w-5 h-5"/> Chi tiết Đề xuất</>}
                {actionType === 'APPROVE' && <><CheckCircle className="w-5 h-5"/> Phê duyệt Đề xuất</>}
                {actionType === 'REJECT' && <><XCircle className="w-5 h-5"/> Từ chối Đề xuất</>}
              </h3>
              <button onClick={() => setIsActionModalOpen(false)} className="hover:text-slate-300 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body Modal */}
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Mã đề xuất</div>
                  <div className="font-bold text-slate-800">{selectedReq.request_code}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Ngày tạo</div>
                  <div className="font-medium text-slate-800">{formatDate(selectedReq.created_at)}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Tiêu đề</div>
                  <div className="font-bold text-slate-800 text-lg">{selectedReq.title}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Số tiền đề xuất</div>
                  <div className="font-bold text-blue-600 text-xl">{formatVND(selectedReq.amount)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Loại đề xuất</div>
                  <div className="font-medium text-slate-800">{selectedReq.request_type || 'Chi phí'}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500 uppercase font-semibold mb-1">Nội dung / Lý do</div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 whitespace-pre-wrap">
                    {selectedReq.description || 'Không có mô tả chi tiết.'}
                  </div>
                </div>
              </div>

              {/* Vùng nhập phản hồi (Chỉ hiện khi Duyệt/Từ chối) */}
              {actionType !== 'VIEW' && (
                <form onSubmit={handleProcessAction} className="border-t pt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Ý kiến phản hồi {actionType === 'REJECT' && <span className="text-red-500">*</span>}
                    </label>
                    <textarea 
                      value={feedbackNote}
                      onChange={(e) => setFeedbackNote(e.target.value)}
                      placeholder={actionType === 'APPROVE' ? "Nhập ghi chú (không bắt buộc)..." : "Bắt buộc nhập lý do từ chối..."}
                      rows="3"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                    ></textarea>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setIsActionModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">
                      Hủy
                    </button>
                    <button 
                      type="submit" 
                      disabled={isSubmitting}
                      className={`px-5 py-2 text-white font-bold rounded-lg flex items-center gap-2 transition-colors shadow-sm ${actionType === 'APPROVE' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
                    >
                      {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      {isSubmitting ? 'Đang xử lý...' : 'Xác nhận'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}