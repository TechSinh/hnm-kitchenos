import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Send, Inbox, Plus, Search, Loader2, X, 
  CheckCircle2, Clock, Trash2, FileText
} from 'lucide-react';

const INITIAL_FORM_DATA = {
  doc_type: 'IN',
  doc_number: '',
  title: '',
  sender_receiver: '',
  sign_date: new Date().toISOString().split('T')[0],
  status: 'Pending'
};

export default function CorrespondenceManager() {
  const { user, role } = useAuth(); 
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('IN'); // 'IN' | 'OUT'
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_correspondences')
        .select('*')
        .order('sign_date', { ascending: false });
      if (error) throw error;
      setDocs(data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDocs(); }, []);

  const filteredDocs = useMemo(() => {
    return docs.filter(d => 
      d.doc_type === activeTab &&
      ((d.doc_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
       (d.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
       (d.sender_receiver || '').toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [docs, activeTab, searchTerm]);

  const handleSave = async () => {
    if (!formData.doc_number || !formData.title || !formData.sender_receiver) {
      return toast.error('Vui lòng nhập đầy đủ thông tin');
    }
    setSubmitting(true);
    
    try {
      let fileUrl = null;
      
      // 🟢 SỬA LỖI TẠI ĐÂY: Xử lý tên file trước khi upload
      if (file) {
        // 1. Loại bỏ dấu tiếng Việt và ký tự đặc biệt
        const cleanName = file.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd').replace(/Đ/g, 'D')
          .replace(/[^a-zA-Z0-9.]/g, '_'); // Thay khoảng trắng và ký tự lạ bằng dấu gạch dưới

        const fileName = `correspondence/${Date.now()}_${cleanName}`;
        
        // 2. Upload file
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(fileName, file);
          
        if (uploadError) {
          console.error("Chi tiết lỗi upload file:", uploadError);
          throw new Error('Không thể upload file đính kèm. Vui lòng thử lại.');
        }
        
        // 3. Lấy URL
        const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);
        fileUrl = publicUrl;
      }

      // Lưu vào database
      const payload = {
        ...formData,
        file_url: fileUrl,
        created_by: user?.id
      };

      const { error } = await supabase.from('hnm_correspondences').insert([payload]);
      
      if (error) {
        console.error("Chi tiết lỗi Database:", error);
        throw error;
      }

      toast.success('Đã ghi nhận công văn!');
      setIsModalOpen(false);
      setFormData({ ...INITIAL_FORM_DATA, doc_type: activeTab });
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchDocs();
    } catch (err) {
      console.error(err);
      toast.error('Lỗi: ' + (err.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id, newStatus) => {
    if (!isAdmin) return toast.error('Chỉ Quản trị viên mới có quyền xử lý!');
    try {
      const { error } = await supabase.from('hnm_correspondences').update({ status: newStatus }).eq('id', id);
      if (error) throw error;
      toast.success('Đã cập nhật trạng thái');
      fetchDocs();
    } catch (err) {
      toast.error('Lỗi cập nhật: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa!');
    if (!window.confirm('Xóa công văn này?')) return;
    try {
      const { data, error } = await supabase.from('hnm_correspondences').delete().eq('id', id).select('id');
      if (error) throw error;
      if (!data?.length) throw new Error('Không xóa được công văn; kiểm tra quyền hoặc dữ liệu đã thay đổi.');
      toast.success('Đã xóa');
      fetchDocs();
    } catch (err) {
      console.error('Lỗi khi xóa công văn:', err);
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Send className="text-blue-600" /> Quản lý Công văn (Văn bản đến/đi)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Theo dõi luồng văn bản, công văn nội bộ và với Bệnh viện</p>
        </div>
        <button 
          onClick={() => { setFormData({...INITIAL_FORM_DATA, doc_type: activeTab}); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
        >
          <Plus size={18} /> Thêm Công văn
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50">
          <button 
            onClick={() => setActiveTab('IN')}
            className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition ${activeTab === 'IN' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Inbox size={18} /> Văn bản ĐẾN
          </button>
          <button 
            onClick={() => setActiveTab('OUT')}
            className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition ${activeTab === 'OUT' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Send size={18} /> Văn bản ĐI
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" placeholder="Tìm số ký hiệu, trích yếu, nơi gửi..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Số ký hiệu / Ngày</th>
                <th className="p-4 font-semibold">Trích yếu nội dung</th>
                <th className="p-4 font-semibold">{activeTab === 'IN' ? 'Nơi gửi' : 'Nơi nhận'}</th>
                <th className="p-4 font-semibold text-center">Trạng thái</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-10 text-slate-500"><Loader2 className="animate-spin inline mr-2"/>Đang tải...</td></tr>
              ) : filteredDocs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-10 text-slate-400"><Inbox size={48} className="mx-auto mb-3 opacity-20" />Không có văn bản nào.</td></tr>
              ) : (
                filteredDocs.map(doc => (
                  <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="p-4">
                      <div className="font-mono text-sm font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded w-fit border border-blue-100 mb-1">{doc.doc_number}</div>
                      <div className="text-xs text-slate-500">{new Date(doc.sign_date).toLocaleDateString('vi-VN')}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-800 truncate max-w-[300px]">{doc.title}</div>
                      {doc.file_url && (
                        <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"><FileText size={12}/> Xem file đính kèm</a>
                      )}
                    </td>
                    <td className="p-4 font-semibold text-slate-700">{doc.sender_receiver}</td>
                    <td className="p-4 text-center">
                      {doc.status === 'Processed' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 size={12}/> Đã xử lý</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700"><Clock size={12}/> Chờ xử lý</span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        {isAdmin && doc.status === 'Pending' && (
                          <button onClick={() => handleUpdateStatus(doc.id, 'Processed')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition" title="Đánh dấu đã xử lý">
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        {isAdmin && (
                          <button onClick={() => handleDelete(doc.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
                            <Trash2 size={18} />
                          </button>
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

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><Send className="text-blue-400"/> Thêm Công văn</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Số ký hiệu <span className="text-red-500">*</span></label>
                <input type="text" value={formData.doc_number} onChange={e => setFormData({...formData, doc_number: e.target.value})} placeholder="VD: 123/CV-BVBM" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Trích yếu nội dung <span className="text-red-500">*</span></label>
                <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="VD: V/v cung cấp suất ăn bệnh lý..." className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">{formData.doc_type === 'IN' ? 'Nơi gửi' : 'Nơi nhận'} <span className="text-red-500">*</span></label>
                  <input type="text" value={formData.sender_receiver} onChange={e => setFormData({...formData, sender_receiver: e.target.value})} placeholder="VD: BV Bạch Mai" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày ban hành</label>
                  <input type="date" value={formData.sign_date} onChange={e => setFormData({...formData, sign_date: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">File đính kèm (Tùy chọn)</label>
                <input type="file" ref={fileInputRef} onChange={(e) => setFile(e.target.files[0])} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50">Hủy</button>
              <button onClick={handleSave} disabled={submitting} className="px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 flex items-center gap-2">
                {submitting && <Loader2 className="animate-spin" size={16}/>} Lưu Công văn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}