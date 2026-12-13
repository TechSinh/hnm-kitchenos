import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  Send, Inbox, Plus, Search, Loader2, X,
  CheckCircle2, Clock, Trash2, FileText
} from 'lucide-react';
import { confirmAction } from '../../components/ui/ConfirmDialog';
import { toast } from 'sonner';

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
  const [activeTab, setActiveTab] = useState('IN');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const fetchDocs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('hnm_correspondences').select('*').order('sign_date', { ascending: false });
      if (error) throw error;
      setDocs(data || []);
    } catch (err) {
      console.error('Lỗi tải dữ liệu:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDocs(); }, []);

  const filteredDocs = useMemo(() => {
    const keyword = searchTerm.toLowerCase();
    return docs.filter(d => d.doc_type === activeTab && (
      (d.doc_number || '').toLowerCase().includes(keyword) ||
      (d.title || '').toLowerCase().includes(keyword) ||
      (d.sender_receiver || '').toLowerCase().includes(keyword)
    ));
  }, [docs, activeTab, searchTerm]);

  const openModal = () => {
    setFormData({ ...INITIAL_FORM_DATA, doc_type: activeTab, sign_date: new Date().toISOString().split('T')[0] });
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (isSaving) return;

    if (!formData.doc_number || !formData.title || !formData.sender_receiver) {
      toast.error('LỖI: Vui lòng nhập đầy đủ Số ký hiệu, Trích yếu và Nơi gửi/nhận.');
      return;
    }

    setIsSaving(true);

    try {
      let fileUrl = null;

      // 1. Upload File
      if (selectedFile) {
        const cleanName = selectedFile.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9.]/g, '_');
        const fileName = `correspondence/${Date.now()}_${cleanName}`;
        
        const uploadPromise = supabase.storage.from('documents').upload(fileName, selectedFile);
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Quá 15s không phản hồi. Mạng có thể bị chặn.")), 15000));

        const { error: uploadError } = await Promise.race([uploadPromise, timeoutPromise]);
        
        if (uploadError) throw new Error("Lỗi Upload: " + uploadError.message);
        
        const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);
        fileUrl = publicUrl;
      }

      // 2. Lưu Database
      const { error: dbError } = await supabase.from('hnm_correspondences').insert([{
        ...formData,
        file_url: fileUrl,
        created_by: user?.id
      }]);

      if (dbError) throw dbError;

      toast.success('THÀNH CÔNG: Đã lưu công văn vào hệ thống!');
      setIsModalOpen(false);
      setFormData(INITIAL_FORM_DATA);
      setSelectedFile(null);
      fetchDocs();
    } catch (err) {
      console.error("LỖI:", err);
      toast.error("LỖI: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.warning('Bạn không có quyền xóa!');
    if (!(await confirmAction('Xóa công văn này?'))) return;
    try {
      const { error } = await supabase.from('hnm_correspondences').delete().eq('id', id);
      if (error) throw error;
      fetchDocs();
    } catch (err) {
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
        </div>
        <button
          type="button"
          onClick={openModal}
          disabled={isSaving}
          className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition flex items-center gap-2 disabled:opacity-50"
        >
          <Plus size={18} /> Thêm Công văn
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="flex border-b border-slate-200 bg-slate-50">
          <button type="button" onClick={() => setActiveTab('IN')} className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 ${activeTab === 'IN' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500'}`}>
            <Inbox size={18} /> Văn bản ĐẾN
          </button>
          <button type="button" onClick={() => setActiveTab('OUT')} className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 ${activeTab === 'OUT' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-slate-500'}`}>
            <Send size={18} /> Văn bản ĐI
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 bg-white">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" placeholder="Tìm số ký hiệu, trích yếu..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b">
            <tr>
              <th className="p-4">Số ký hiệu / Ngày</th>
              <th className="p-4">Trích yếu nội dung</th>
              <th className="p-4">{activeTab === 'IN' ? 'Nơi gửi' : 'Nơi nhận'}</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="text-center py-10"><Loader2 className="animate-spin inline mr-2" />Đang tải...</td></tr>
            ) : filteredDocs.length === 0 ? (
              <tr><td colSpan={5} className="text-center py-10 text-slate-400">Không có văn bản nào.</td></tr>
            ) : (
              filteredDocs.map(doc => (
                <tr key={doc.id} className="border-b hover:bg-slate-50">
                  <td className="p-4">
                    <div className="font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded w-fit mb-1">{doc.doc_number}</div>
                    <div className="text-xs text-slate-500">{new Date(doc.sign_date).toLocaleDateString('vi-VN')}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{doc.title}</div>
                    {doc.file_url && (
                      <a href={doc.file_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1">
                        <FileText size={12} /> Xem file đính kèm
                      </a>
                    )}
                  </td>
                  <td className="p-4 font-semibold text-slate-700">{doc.sender_receiver}</td>
                  <td className="p-4 text-center">
                    {doc.status === 'Processed' ? (
                      <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded flex items-center justify-center gap-1 w-fit mx-auto">
                        <CheckCircle2 size={12} /> Đã xử lý
                      </span>
                    ) : (
                      <span className="text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded flex items-center justify-center gap-1 w-fit mx-auto">
                        <Clock size={12} /> Chờ xử lý
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    <button type="button" onClick={() => handleDelete(doc.id)} className="max-md:min-h-11 max-md:min-w-11 text-red-500 hover:bg-red-50 p-2 rounded">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border-4 border-blue-500">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold">Thêm Công văn</h2>
              <button type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving}><X size={20} /></button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Số ký hiệu *</label>
                <input aria-label="Số ký hiệu" type="text" value={formData.doc_number} onChange={e => setFormData({ ...formData, doc_number: e.target.value })} className="w-full border rounded-xl px-3 py-2" placeholder="VD: 123/CV-BVBM" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Trích yếu nội dung *</label>
                <input aria-label="Trích yếu nội dung" type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="w-full border rounded-xl px-3 py-2" placeholder="VD: V/v cung cấp suất ăn..." />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Nơi gửi/nhận *</label>
                <input aria-label="Nơi gửi/nhận" type="text" value={formData.sender_receiver} onChange={e => setFormData({ ...formData, sender_receiver: e.target.value })} className="w-full border rounded-xl px-3 py-2" placeholder="VD: BV Bạch Mai" />
              </div>
              
              <div>
                <label htmlFor="correspondence-file" className="block text-sm font-semibold mb-1">File đính kèm</label>
                <input
                  id="correspondence-file"
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                  disabled={isSaving}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setSelectedFile(file);
                  }}
                  className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-blue-50 file:text-blue-700"
                />
              </div>
              
              <div className="pt-4 border-t flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving} className="max-md:min-h-11 px-5 py-2 border rounded-xl font-bold disabled:opacity-50">Hủy</button>
                <button type="button" onClick={handleSave} disabled={isSaving} className="max-md:min-h-11 px-6 py-2 text-white bg-blue-600 rounded-xl font-bold flex items-center gap-2 disabled:opacity-50">
                  {isSaving ? <Loader2 className="animate-spin" size={16} /> : null}
                  {isSaving ? 'Đang lưu...' : 'Lưu Công văn'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}