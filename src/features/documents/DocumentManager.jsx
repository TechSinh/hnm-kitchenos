import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  FileText, Plus, Search, Edit, Trash2, X, Save, RefreshCw, 
  UploadCloud, Download, Eye, ShieldCheck, File, AlertCircle, 
  Folder, FolderPlus, Image as ImageIcon, ChevronRight, ChevronDown, 
  FolderOpen, Brain
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const DEPARTMENTS = ['Ban Giám Đốc', 'Bộ phận Bếp', 'Bộ phận Kho', 'Phòng Kế Toán', 'Quầy Thu Ngân', 'Toàn Công Ty'];
const DOC_TYPES = ['QT (Quy trình)', 'HD (Hướng dẫn)', 'QC (Quy chuẩn)', 'BM (Biểu mẫu)', 'Khác'];

export default function DocumentManager() {
  const [activeTab, setActiveTab] = useState('documents');
  const [isAdmin, setIsAdmin] = useState(false);

  // STATE VĂN BẢN
  const [documents, setDocuments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDocModal, setShowDocModal] = useState(false);
  const [editingDocId, setEditingDocId] = useState(null);
  const [docForm, setDocForm] = useState({
    doc_code: '', title: '', doc_type: 'QT (Quy trình)', version: 'V1.0', 
    approval_status: 'Draft', effective_date: '', department: 'Toàn Công Ty', 
    content_text: '', file_url: ''
  });
  const [selectedDocFile, setSelectedDocFile] = useState(null);
  const [savingDoc, setSavingDoc] = useState(false);
  const docFileRef = useRef(null);

  // STATE KHO FILE
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const storageFileRef = useRef(null);
  const [expandedFolders, setExpandedFolders] = useState({});

  // STATE AI & XEM FILE
  const [viewingFile, setViewingFile] = useState(null);
  const [aiAnalyzingFile, setAiAnalyzingFile] = useState(null);
  const [isAIAnalyzing, setIsAIAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState('');

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
      setIsAdmin(data?.role === 'ADMIN');
    }
  };

  const fetchDocuments = async () => {
    const { data } = await supabase.from('hnm_documents_repository').select('*').order('created_at', { ascending: false });
    setDocuments(data || []);
  };

  const fetchFolders = async () => {
    const { data } = await supabase.from('document_folders').select('*').order('name', { ascending: true });
    setFolders(data || []);
    if (data && data.length > 0 && !selectedFolder) setSelectedFolder(data[0]);
  };

  const fetchFilesInFolder = async (folderId) => {
    if (!folderId) return;
    const { data } = await supabase.from('document_metadata').select('*').eq('folder_id', folderId).order('created_at', { ascending: false });
    setFiles(data || []);
  };

  useEffect(() => { 
    checkAdmin();
    fetchDocuments();
    fetchFolders();
  }, []);

  useEffect(() => { if (selectedFolder) fetchFilesInFolder(selectedFolder.id); }, [selectedFolder]);

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền lưu văn bản!");
    if (!docForm.doc_code || !docForm.title) return toast.error("Vui lòng nhập Mã và Tên văn bản!");

    setSavingDoc(true);
    let finalFileUrl = docForm.file_url;

    try {
      if (selectedDocFile) {
        const fileExt = selectedDocFile.name.split('.').pop();
        const fileName = `docs/${docForm.doc_code}_${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadErr } = await supabase.storage.from('documents_repository').upload(fileName, selectedDocFile);
        if (uploadErr) throw new Error("Lỗi upload: " + uploadErr.message);
        const { data: urlData } = supabase.storage.from('documents_repository').getPublicUrl(uploadData.path);
        finalFileUrl = urlData.publicUrl;
      }

      const payload = {
        doc_code: docForm.doc_code, title: docForm.title, doc_type: docForm.doc_type,
        version: docForm.version, approval_status: docForm.approval_status,
        effective_date: docForm.effective_date || null, department: docForm.department,
        file_url: finalFileUrl, content_json: docForm.content_text ? { text: docForm.content_text } : {}
      };

      if (editingDocId) {
        await supabase.from('hnm_documents_repository').update(payload).eq('id', editingDocId);
        toast.success('Cập nhật thành công!');
      } else {
        await supabase.from('hnm_documents_repository').insert([payload]);
        toast.success('Thêm văn bản thành công!');
      }
      setShowDocModal(false);
      fetchDocuments();
    } catch (err) { toast.error(err.message); } finally { setSavingDoc(false); }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền tạo thư mục!");
    try {
      await supabase.from('document_folders').insert([{ 
        name: newFolderName.trim(), parent_id: selectedFolder ? selectedFolder.id : null
      }]);
      toast.success("Đã tạo thư mục mới!");
      setIsCreateFolderModalOpen(false);
      setNewFolderName('');
      fetchFolders();
    } catch (err) { toast.error(err.message); }
  };

  const handleDeleteFolder = async (folderId) => {
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền xóa thư mục!");
    if (!window.confirm("XÓA THƯ MỤC NÀY? Toàn bộ file bên trong cũng sẽ bị xóa!")) return;
    try {
      const { data: filesToDelete } = await supabase.from('document_metadata').select('file_url').eq('folder_id', folderId);
      if (filesToDelete && filesToDelete.length > 0) {
        const filePaths = filesToDelete.map(f => f.file_url.split('/').pop());
        await supabase.storage.from('documents_repository').remove(filePaths);
      }
      await supabase.from('document_folders').delete().eq('id', folderId);
      toast.success("Đã xóa thư mục!");
      if (selectedFolder?.id === folderId) setSelectedFolder(null);
      fetchFolders();
    } catch (err) { toast.error("Lỗi xóa thư mục: " + err.message); }
  };

  const handleUploadStorageFile = async (e) => {
    const file = e.target.files[0];
    if (!file || !selectedFolder) return;
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền tải file!");

    setUploadingFile(true);
    try {
      const fileName = `storage/${Date.now()}_${file.name}`;
      const { data: uploadData, error: uploadErr } = await supabase.storage.from('documents_repository').upload(fileName, file);
      if (uploadErr) throw new Error("Lỗi upload: " + uploadErr.message);

      const { data: urlData } = supabase.storage.from('documents_repository').getPublicUrl(uploadData.path);

      await supabase.from('document_metadata').insert([{
        folder_id: selectedFolder.id, name: file.name, file_url: urlData.publicUrl,
        file_type: file.type || 'application/octet-stream', file_size: file.size
      }]);

      toast.success("Tải file lên thành công!");
      fetchFilesInFolder(selectedFolder.id);
    } catch (err) { toast.error(err.message); } finally { setUploadingFile(false); }
  };

  const handleDeleteFile = async (fileId, fileUrl) => {
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền xóa file!");
    if (!window.confirm("Xóa file này?")) return;
    try {
      const fileName = fileUrl.split('/').pop();
      await supabase.storage.from('documents_repository').remove([fileName]);
      await supabase.from('document_metadata').delete().eq('id', fileId);
      toast.success("Đã xóa file!");
      fetchFilesInFolder(selectedFolder.id);
    } catch (err) { toast.error("Lỗi xóa file: " + err.message); }
  };

  // 🟢 HÀM GỌI GOOGLE GEMINI AI PHÂN TÍCH FILE
  const handleAIAnalyze = async (file) => {
    setAiAnalyzingFile(file);
    setIsAIAnalyzing(true);
    setAiAnalysisResult('');

    try {
      // Gọi Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: { 
          file_url: file.file_url, 
          file_name: file.name 
        }
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error);

      setAiAnalysisResult(data.result);
    } catch (err) {
      // Nếu chưa cài Edge Function, hiển thị thông báo giả lập để test UI
      toast.error("Chưa kết nối được AI Backend. Đang hiển thị kết quả mẫu.");
      setTimeout(() => {
        setAiAnalysisResult(`[KẾT QUẢ PHÂN TÍCH TỪ GEMINI AI - MẪU]\n\nDựa trên hình ảnh/tài liệu "${file.name}", đây là một chứng từ quan trọng liên quan đến quy trình kiểm soát chất lượng của bếp ăn bệnh viện.\n\n1. Thông tin chính: Có chứa các chỉ số đo lường hoặc thông tin nhân sự cần được lưu trữ.\n2. Lưu ý: Cần kiểm tra lại tính hợp lệ của ngày tháng và chữ ký xác nhận.\n3. Hành động: Đề xuất chuyển tài liệu này vào hồ sơ lưu trữ ISO/HACCP.`);
        setIsAIAnalyzing(false);
      }, 2000);
    } finally {
      // Nếu gọi API thật thành công thì setIsAIAnalyzing(false) sẽ chạy tự động. 
      // Nếu lỗi và chạy vào catch, ta đã xử lý giả lập ở trên.
      if (aiAnalysisResult) setIsAIAnalyzing(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredDocs = useMemo(() => documents.filter(d => 
    d.title?.toLowerCase().includes(searchTerm.toLowerCase()) || d.doc_code?.toLowerCase().includes(searchTerm.toLowerCase())
  ), [documents, searchTerm]);

  const FolderNode = ({ folder, level = 0 }) => {
    const isExpanded = expandedFolders[folder.id];
    const children = folders.filter(f => f.parent_id === folder.id);
    const hasChildren = children.length > 0;
    const isSelected = selectedFolder?.id === folder.id;

    return (
      <div>
        <div 
          className={`group flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => setSelectedFolder(folder)}
        >
          <div className="flex items-center gap-1.5 flex-1 truncate">
            <button 
              onClick={(e) => { e.stopPropagation(); setExpandedFolders(prev => ({...prev, [folder.id]: !prev[folder.id]})); }}
              className={`p-0.5 rounded hover:bg-slate-200 ${!hasChildren ? 'invisible' : ''}`}
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {isSelected ? <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" /> : <Folder className="w-4 h-4 text-slate-400 shrink-0" />}
            <span className="text-sm font-semibold truncate">{folder.name}</span>
          </div>
          {isAdmin && (
            <button 
              onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }} 
              className="p-1 text-rose-500 hover:bg-rose-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              title="Xóa thư mục"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {isExpanded && hasChildren && (
          <div>
            {children.map(child => <FolderNode key={child.id} folder={child} level={level + 1} />)}
          </div>
        )}
      </div>
    );
  };

  const rootFolders = folders.filter(f => !f.parent_id);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-blue-600" /> Trung tâm Tài liệu
        </h1>
        <p className="text-slate-500 mt-1 text-sm">Quản lý Quy trình ISO/HACCP và Kho lưu trữ File/Hình ảnh</p>
      </div>

      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('documents')} className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'documents' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <FileText className="w-4 h-4" /> Văn bản & Quy trình
        </button>
        <button onClick={() => setActiveTab('storage')} className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'storage' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500'}`}>
          <Folder className="w-4 h-4" /> Kho File & Hình ảnh
        </button>
      </div>

      {activeTab === 'documents' && (
        <>
          <div className="mb-4 flex flex-col md:flex-row justify-between gap-4">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Tìm mã văn bản..." className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            {isAdmin && (
              <button onClick={() => { setDocForm({doc_code: '', title: '', doc_type: 'QT (Quy trình)', version: 'V1.0', approval_status: 'Draft', effective_date: '', department: 'Toàn Công Ty', content_text: '', file_url: ''}); setEditingDocId(null); setSelectedDocFile(null); setShowDocModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm">
                <Plus className="w-4 h-4" /> Thêm Văn bản
              </button>
            )}
          </div>

          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold w-16 text-center">File</th>
                  <th className="px-4 py-3 font-semibold">Mã / Tên Văn bản</th>
                  <th className="px-4 py-3 font-semibold">Loại / Bộ phận</th>
                  <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map(doc => (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-center flex justify-center">
                      {doc.file_url?.includes('.pdf') ? <FileText className="w-5 h-5 text-rose-500"/> : <File className="w-5 h-5 text-slate-400"/>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-blue-600 font-bold">{doc.doc_code}</div>
                      <div className="font-bold text-slate-800">{doc.title}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-700">{doc.doc_type}</div>
                      <div className="text-xs text-slate-500">{doc.department}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${doc.approval_status === 'Draft' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{doc.approval_status === 'Draft' ? 'Bản nháp' : 'Đã duyệt'}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {/* 🟢 NÚT AI TÓM TẮT TÀI LIỆU */}
                      <button onClick={() => handleAIAnalyze({ file_url: doc.file_url, name: doc.title })} className="p-1.5 text-purple-600 hover:bg-purple-50 rounded inline-block mr-1" title="AI Tóm tắt">
                        <Brain className="w-4 h-4"/>
                      </button>
                      
                      {doc.file_url && (
                        <>
                          <button onClick={() => setViewingFile(doc.file_url)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded inline-block mr-1" title="Xem trước">
                            <Eye className="w-4 h-4"/>
                          </button>
                          <a href={doc.file_url} target="_blank" rel="noreferrer" className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded inline-block mr-2" title="Tải xuống">
                            <Download className="w-4 h-4"/>
                          </a>
                        </>
                      )}
                      {isAdmin && (
                        <>
                          <button onClick={() => { setDocForm({...doc, content_text: doc.content_json?.text || ''}); setEditingDocId(doc.id); setSelectedDocFile(null); setShowDocModal(true); }} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded mr-1" title="Sửa"><Edit className="w-4 h-4"/></button>
                          <button onClick={async () => { if(window.confirm('Xóa văn bản này?')) { await supabase.from('hnm_documents_repository').delete().eq('id', doc.id); fetchDocuments(); } }} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded" title="Xóa"><Trash2 className="w-4 h-4"/></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'storage' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-[calc(100vh-250px)]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-xl">
              <h3 className="font-bold text-slate-800">Cây Thư mục</h3>
              {isAdmin && (
                <button onClick={() => setIsCreateFolderModalOpen(true)} className="p-1.5 bg-blue-100 text-blue-600 hover:bg-blue-200 rounded-lg" title="Tạo thư mục mới"><FolderPlus className="w-4 h-4" /></button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {rootFolders.map(folder => <FolderNode key={folder.id} folder={folder} />)}
            </div>
          </div>

          <div className="md:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50 rounded-t-xl">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-blue-500" /> {selectedFolder ? selectedFolder.name : 'Chọn thư mục'}
              </h3>
              {isAdmin && selectedFolder && (
                <div>
                  <input type="file" ref={storageFileRef} onChange={handleUploadStorageFile} className="hidden" />
                  <button onClick={() => storageFileRef.current?.click()} disabled={uploadingFile} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2">
                    {uploadingFile ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />} Tải File lên
                  </button>
                </div>
              )}
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              {!selectedFolder ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <Folder className="w-12 h-12 mb-2 opacity-20" /><p>Chọn thư mục</p>
                </div>
              ) : files.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <ImageIcon className="w-12 h-12 mb-2 opacity-20" /><p>Thư mục trống</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {files.map((file, index) => (
                    <div key={file.id || index} className="border border-slate-200 rounded-lg bg-slate-50 flex flex-col items-center text-center relative group overflow-hidden">
                      
                      {/* 🟢 HIỂN THỊ THUMBNAIL NẾU LÀ HÌNH ẢNH */}
                      <div className="w-full h-32 bg-slate-200 flex items-center justify-center relative">
                        {file.file_type?.startsWith('image/') ? (
                          <img src={file.file_url} alt={file.name} className="w-full h-full object-cover" />
                        ) : (
                          <FileText className="w-10 h-10 text-slate-400" />
                        )}
                      </div>

                      <div className="p-3 w-full flex flex-col items-center">
                        <div className="text-xs font-bold text-slate-800 truncate w-full px-1" title={file.name}>{file.name}</div>
                        <div className="text-[10px] text-slate-500 mt-1">{formatSize(file.file_size)}</div>
                        
                        {/* 🟢 CÁC NÚT THAO TÁC FILE */}
                        <div className="mt-3 flex items-center justify-center gap-1.5 w-full border-t border-slate-200 pt-2">
                          {/* NÚT AI PHÂN TÍCH HÌNH ẢNH/TÀI LIỆU */}
                          <button onClick={() => handleAIAnalyze(file)} className="p-1.5 bg-purple-100 text-purple-700 rounded hover:bg-purple-200" title="AI Phân tích">
                            <Brain className="w-4 h-4" />
                          </button>
                          
                          <button onClick={() => setViewingFile(file.file_url)} className="p-1.5 bg-slate-200 text-slate-700 rounded hover:bg-slate-300" title="Xem trước">
                            <Eye className="w-4 h-4" />
                          </button>
                          <a href={file.file_url} target="_blank" rel="noreferrer" className="p-1.5 bg-blue-100 text-blue-600 rounded hover:bg-blue-200" title="Tải xuống">
                            <Download className="w-4 h-4" />
                          </a>
                          {isAdmin && (
                            <button onClick={() => handleDeleteFile(file.id, file.file_url)} className="p-1.5 bg-rose-100 text-rose-600 rounded hover:bg-rose-200" title="Xóa file">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM TRƯỚC FILE */}
      {viewingFile && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5" /> Xem trước tài liệu</h3>
              <button onClick={() => setViewingFile(null)} className="hover:text-red-400"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 bg-slate-100 p-4">
              {viewingFile.includes('.pdf') ? (
                <iframe src={viewingFile} className="w-full h-full rounded-lg border-0 bg-white" title="Xem trước file" />
              ) : (
                <img src={viewingFile} alt="Preview" className="max-w-full max-h-full mx-auto object-contain rounded-lg" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL AI PHÂN TÍCH (GEMINI) */}
      {aiAnalyzingFile && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Brain className="w-5 h-5" /> Google Gemini AI Phân tích</h3>
              <button onClick={() => setAiAnalyzingFile(null)} className="hover:text-red-400"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6">
              <div className="mb-4 text-sm font-semibold text-slate-700">File: <span className="text-blue-600">{aiAnalyzingFile.name}</span></div>
              {isAIAnalyzing ? (
                <div className="flex flex-col items-center justify-center py-10 text-purple-500">
                  <RefreshCw className="w-10 h-10 mb-4 animate-spin" />
                  <p className="font-semibold animate-pulse">AI đang đọc và phân tích tài liệu...</p>
                </div>
              ) : (
                <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200">
                  {aiAnalysisResult}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CÁC MODAL TẠO FOLDER & VĂN BẢN (Giữ nguyên) */}
      {isCreateFolderModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">Tạo thư mục mới</h3>
              <button onClick={() => setIsCreateFolderModalOpen(false)}><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleCreateFolder} className="p-5 space-y-4">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Tên thư mục</label><input type="text" required value={newFolderName} onChange={e => setNewFolderName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div className="flex justify-end gap-2"><button type="button" onClick={() => setIsCreateFolderModalOpen(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button><button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Tạo</button></div>
            </form>
          </div>
        </div>
      )}

      {showDocModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg">{editingDocId ? 'Sửa Văn bản' : 'Thêm Văn bản'}</h3>
              <button onClick={() => setShowDocModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleSaveDocument} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold mb-1">Mã văn bản *</label><input type="text" required value={docForm.doc_code} onChange={e => setDocForm({...docForm, doc_code: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div><label className="block text-xs font-bold mb-1">Loại văn bản *</label>
                  <select value={docForm.doc_type} onChange={e => setDocForm({...docForm, doc_type: e.target.value})} className="w-full px-3 py-2 border rounded-lg bg-white">
                    {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2"><label className="block text-xs font-bold mb-1">Tên văn bản *</label><input type="text" required value={docForm.title} onChange={e => setDocForm({...docForm, title: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div><label className="block text-xs font-bold mb-1">Phiên bản</label><input type="text" value={docForm.version} onChange={e => setDocForm({...docForm, version: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div><label className="block text-xs font-bold mb-1">Trạng thái</label>
                  <select value={docForm.approval_status} onChange={e => setDocForm({...docForm, approval_status: e.target.value})} className="w-full px-3 py-2 border rounded-lg bg-white">
                    <option value="Draft">Bản nháp</option><option value="Approved">Đã duyệt</option>
                  </select>
                </div>
                <div><label className="block text-xs font-bold mb-1">Ngày hiệu lực</label><input type="date" value={docForm.effective_date} onChange={e => setDocForm({...docForm, effective_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
                <div><label className="block text-xs font-bold mb-1">Bộ phận</label>
                  <select value={docForm.department} onChange={e => setDocForm({...docForm, department: e.target.value})} className="w-full px-3 py-2 border rounded-lg bg-white">
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2 border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer bg-slate-50" onClick={() => docFileRef.current?.click()}>
                  <input type="file" ref={docFileRef} onChange={(e) => setSelectedDocFile(e.target.files[0])} className="hidden" />
                  {selectedDocFile ? <p className="text-blue-600 font-bold">{selectedDocFile.name}</p> : docForm.file_url ? <p className="text-emerald-600 font-bold">Đã có file đính kèm</p> : <p className="text-slate-500 font-bold">Click để tải lên File</p>}
                </div>
                <div className="md:col-span-2"><label className="block text-xs font-bold mb-1">Ghi chú</label><textarea rows="2" value={docForm.content_text} onChange={e => setDocForm({...docForm, content_text: e.target.value})} className="w-full px-3 py-2 border rounded-lg resize-none"></textarea></div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowDocModal(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
                <button type="submit" disabled={savingDoc} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">{savingDoc ? 'Đang lưu...' : 'Lưu'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}