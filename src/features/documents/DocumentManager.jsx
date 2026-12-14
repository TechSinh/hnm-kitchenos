import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  FileText, Plus, Search, Edit, Trash2, X, RefreshCw,
  UploadCloud, Download, Eye, ShieldCheck, File,
  Folder, FolderPlus, Image as ImageIcon, ChevronRight, ChevronDown,
  FolderOpen, Brain, Copy, Check, RotateCcw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const DEPARTMENTS = ['Ban Giám Đốc', 'Bộ phận Bếp', 'Bộ phận Kho', 'Phòng Kế Toán', 'Quầy Thu Ngân', 'Toàn Công Ty'];
const DOC_TYPES = ['QT (Quy trình)', 'HD (Hướng dẫn)', 'QC (Quy chuẩn)', 'BM (Biểu mẫu)', 'Khác'];
const STORAGE_BUCKET = 'documents_repository';

function normalizeStorageUrl(rawUrl, bucket = STORAGE_BUCKET) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Chuẩn hóa nếu lỡ dán URL trang quản trị Dashboard Supabase Storage
  if (trimmed.includes('/storage/files/buckets/')) {
    try {
      const parsed = new URL(trimmed);
      const pathMatch = parsed.pathname.match(/\/storage\/files\/buckets\/([^/]+)/);
      const targetBucket = pathMatch?.[1] || bucket;
      const objectPath = parsed.searchParams.get('path') || parsed.searchParams.get('file');
      if (objectPath) {
        const { data } = supabase.storage.from(targetBucket).getPublicUrl(objectPath);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Giữ nguyên nếu không parse được URL
    }
  }

  return trimmed;
}

function extractStorageObjectPath(fileUrl, bucket = STORAGE_BUCKET) {
  if (!fileUrl || typeof fileUrl !== 'string') return '';
  try {
    const parsed = new URL(fileUrl);
    const marker = `/object/public/${bucket}/`;
    const signMarker = `/object/sign/${bucket}/`;
    const idxPublic = parsed.pathname.indexOf(marker);
    if (idxPublic !== -1) {
      return decodeURIComponent(parsed.pathname.slice(idxPublic + marker.length));
    }
    const idxSign = parsed.pathname.indexOf(signMarker);
    if (idxSign !== -1) {
      return decodeURIComponent(parsed.pathname.slice(idxSign + signMarker.length));
    }
  } catch {
    // Fallback nếu không phải URL đầy đủ
  }
  return fileUrl.split('/').pop() || '';
}

function guessMimeType(file) {
  if (file?.file_type && file.file_type !== 'application/octet-stream') {
    return file.file_type;
  }
  const lower = (file?.name || file?.file_url || '').toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  return file?.file_type || 'application/octet-stream';
}

export default function DocumentManager() {
  const [activeTab, setActiveTab] = useState('documents');
  const { role } = useAuth();
  const isAdmin = String(role || '').toUpperCase() === 'ADMIN';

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

  // STATE CHO AI
  const [aiAnalyzingFile, setAiAnalyzingFile] = useState(null);
  const [isAIAnalyzing, setIsAIAnalyzing] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const fetchDocuments = useCallback(async () => {
    const { data, error } = await supabase
      .from('hnm_documents_repository')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      toast.error(`Không tải được văn bản: ${error.message}`);
      return;
    }
    setDocuments(data || []);
  }, []);

  const fetchFolders = useCallback(async () => {
    const { data, error } = await supabase
      .from('document_folders')
      .select('*')
      .order('name', { ascending: true });
    if (error) {
      toast.error(`Không tải được danh sách thư mục: ${error.message}`);
      return;
    }
    setFolders(data || []);
    if (data && data.length > 0) {
      setSelectedFolder((prev) => prev || data[0]);
    }
  }, []);

  const fetchFilesInFolder = useCallback(async (folderId) => {
    if (!folderId) return;
    const { data, error } = await supabase
      .from('document_metadata')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });
    if (error) {
      toast.error(`Không tải được danh sách file: ${error.message}`);
      return;
    }

    const enrichedFiles = await Promise.all(
      (data || []).map(async (item) => {
        const normalized = normalizeStorageUrl(item.file_url, STORAGE_BUCKET);
        const objectPath = extractStorageObjectPath(normalized, STORAGE_BUCKET);
        if (objectPath) {
          const { data: signedData, error: signedErr } = await supabase.storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(objectPath, 3600);
          if (!signedErr && signedData?.signedUrl) {
            return { ...item, file_url: signedData.signedUrl };
          }
        }
        return { ...item, file_url: normalized };
      })
    );

    setFiles(enrichedFiles);
  }, []);

  useEffect(() => {
    fetchDocuments();
    fetchFolders();
  }, [fetchDocuments, fetchFolders]);

  useEffect(() => {
    if (selectedFolder) {
      fetchFilesInFolder(selectedFolder.id);
    } else {
      setFiles([]);
    }
  }, [selectedFolder, fetchFilesInFolder]);

  // HÀM GỌI AI PHÂN TÍCH
  const handleAIAnalyze = async (file) => {
    setAiAnalyzingFile(file);
    setIsAIAnalyzing(true);
    setAiAnalysisResult('');
    setIsCopied(false);

    try {
      let resolvedUrl = normalizeStorageUrl(file?.file_url, STORAGE_BUCKET);
      if (!resolvedUrl) {
        throw new Error('File không có đường dẫn hợp lệ (file_url trống). Vui lòng tải lại file.');
      }

      // Luôn ưu tiên tạo Signed URL (300s) cho object trong Storage để Edge Function tải trực tiếp không bị chặn quyền
      const objectPath = extractStorageObjectPath(resolvedUrl, STORAGE_BUCKET);
      if (objectPath) {
        const { data: signedData, error: signedErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .createSignedUrl(objectPath, 300);
        if (!signedErr && signedData?.signedUrl) {
          resolvedUrl = signedData.signedUrl;
        }
      }

      const resolvedType = guessMimeType(file);

      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: {
          action: 'ANALYZE_DOCUMENT',
          file_url: resolvedUrl,
          file_type: resolvedType,
          file_name: file?.name || 'document'
        }
      });

      if (error) {
        let errMsg = error.message || 'Lỗi gọi Edge Function gemini-analyze';
        try {
          if (error.context && typeof error.context.clone === 'function') {
            const errBody = await error.context.clone().json();
            if (errBody && errBody.error) errMsg = errBody.error;
          } else if (error.context && typeof error.context.json === 'function') {
            const errBody = await error.context.json();
            if (errBody && errBody.error) errMsg = errBody.error;
          }
        } catch (e) {
          console.log('Không thể parse lỗi:', e);
        }
        throw new Error(errMsg);
      }

      if (!data?.success) {
        throw new Error(data?.error || 'AI không trả về kết quả phân tích hợp lệ.');
      }

      setAiAnalysisResult(data.result);
    } catch (err) {
      console.error('Không thể phân tích tài liệu:', err);
      const message = err?.message || 'Lỗi kết nối AI Backend.';
      toast.error('Không thể phân tích tài liệu: ' + message);
      setAiAnalysisResult('Không có kết quả phân tích. Chi tiết lỗi: ' + message);
    } finally {
      setIsAIAnalyzing(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(aiAnalysisResult);
      setIsCopied(true);
      toast.success('Đã sao chép kết quả!');
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      toast.error('Không thể sao chép vào clipboard.');
    }
  };

  const handleSaveDocument = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền lưu văn bản!');
    if (!docForm.doc_code.trim() || !docForm.title.trim()) {
      return toast.error('Vui lòng nhập Mã và Tên văn bản!');
    }

    setSavingDoc(true);
    let finalFileUrl = normalizeStorageUrl(docForm.file_url, STORAGE_BUCKET);

    try {
      if (selectedDocFile) {
        const fileExt = selectedDocFile.name.split('.').pop();
        const cleanTitle = docForm.doc_code.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `docs/${cleanTitle}_${Date.now()}.${fileExt}`;

        const { data: uploadData, error: uploadErr } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(fileName, selectedDocFile, { upsert: true });
        if (uploadErr) throw new Error('Lỗi upload: ' + uploadErr.message);

        const { data: urlData } = supabase.storage
          .from(STORAGE_BUCKET)
          .getPublicUrl(uploadData.path);
        finalFileUrl = urlData.publicUrl;
      }

      const payload = {
        doc_code: docForm.doc_code.trim(),
        title: docForm.title.trim(),
        doc_type: docForm.doc_type,
        version: docForm.version,
        approval_status: docForm.approval_status,
        effective_date: docForm.effective_date || null,
        department: docForm.department,
        file_url: finalFileUrl,
        content_json: docForm.content_text ? { text: docForm.content_text } : {}
      };

      if (editingDocId) {
        const { error } = await supabase
          .from('hnm_documents_repository')
          .update(payload)
          .eq('id', editingDocId);
        if (error) throw error;
        toast.success('Cập nhật thành công!');
      } else {
        const { error } = await supabase
          .from('hnm_documents_repository')
          .insert([payload]);
        if (error) throw error;
        toast.success('Thêm văn bản thành công!');
      }
      setShowDocModal(false);
      fetchDocuments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền tạo thư mục!');
    try {
      const { error } = await supabase.from('document_folders').insert([{
        name: newFolderName.trim(),
        parent_id: selectedFolder ? selectedFolder.id : null
      }]);
      if (error) throw error;
      toast.success('Đã tạo thư mục mới!');
      setIsCreateFolderModalOpen(false);
      setNewFolderName('');
      fetchFolders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteFolder = async (folderId) => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền xóa thư mục!');
    if (!(await confirmAction('XÓA THƯ MỤC NÀY? Toàn bộ file bên trong cũng sẽ bị xóa!'))) return;
    try {
      const { error } = await supabase.from('document_folders').delete().eq('id', folderId);
      if (error) throw error;
      toast.success('Đã xóa thư mục!');
      if (selectedFolder?.id === folderId) setSelectedFolder(null);
      fetchFolders();
    } catch (err) {
      toast.error('Lỗi xóa thư mục: ' + err.message);
    }
  };

  const handleUploadStorageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedFolder) return;
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền tải file!');

    setUploadingFile(true);
    try {
      const cleanName = file.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9.]/g, '_');

      const fileName = `storage/${Date.now()}_${cleanName}`;

      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(fileName, file, { upsert: true });
      if (uploadErr) throw new Error('Lỗi upload: ' + uploadErr.message);

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(uploadData.path);

      const { error: insertErr } = await supabase.from('document_metadata').insert([{
        folder_id: selectedFolder.id,
        name: file.name,
        file_url: urlData.publicUrl,
        file_type: file.type || 'application/octet-stream',
        file_size: file.size
      }]);
      if (insertErr) throw insertErr;

      toast.success('Tải file lên thành công!');
      fetchFilesInFolder(selectedFolder.id);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingFile(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId, fileUrl) => {
    if (!isAdmin) return toast.error('Chỉ Admin mới có quyền xóa file!');
    if (!(await confirmAction('Xóa file này?'))) return;
    try {
      const objectPath = extractStorageObjectPath(fileUrl, STORAGE_BUCKET);
      if (objectPath) {
        await supabase.storage.from(STORAGE_BUCKET).remove([objectPath]);
      }
      const { error } = await supabase.from('document_metadata').delete().eq('id', fileId);
      if (error) throw error;
      toast.success('Đã xóa file!');
      fetchFilesInFolder(selectedFolder.id);
    } catch (err) {
      toast.error('Lỗi xóa file: ' + err.message);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredDocs = useMemo(() => documents.filter(d =>
    d.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.doc_code?.toLowerCase().includes(searchTerm.toLowerCase())
  ), [documents, searchTerm]);

  const FolderNode = ({ folder, level = 0 }) => {
    const isExpanded = expandedFolders[folder.id];
    const children = folders.filter(f => f.parent_id === folder.id);
    const hasChildren = children.length > 0;
    const isSelected = selectedFolder?.id === folder.id;

    return (
      <div>
        <div
          className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 ${isSelected ? 'bg-blue-50 border border-blue-200 text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-100 border border-transparent'}`}
          style={{ marginLeft: `${level * 16}px` }}
          onClick={() => setSelectedFolder(folder)}
        >
          <div className="flex items-center gap-2 flex-1 truncate">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedFolders(prev => ({ ...prev, [folder.id]: !prev[folder.id] }));
              }}
              className={`max-md:min-h-11 max-md:min-w-11 p-0.5 rounded hover:bg-slate-200 ${!hasChildren ? 'invisible' : ''}`}
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {isSelected ? <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" /> : <Folder className="w-4 h-4 text-slate-400 shrink-0" />}
            <span className="text-sm truncate">{folder.name}</span>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }}
              className="max-md:min-h-11 max-md:min-w-11 p-1 text-rose-500 hover:bg-rose-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              title="Xóa thư mục"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {isExpanded && hasChildren && (
          <div className="mt-1">
            {children.map(child => <FolderNode key={child.id} folder={child} level={level + 1} />)}
          </div>
        )}
      </div>
    );
  };

  const rootFolders = folders.filter(f => !f.parent_id);

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 md:p-8 font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3 tracking-tight">
          <div className="p-2 bg-blue-100 rounded-xl"><ShieldCheck className="w-8 h-8 text-blue-600" /></div>
          Trung tâm Tài liệu
        </h1>
        <p className="text-slate-500 mt-2 text-base font-medium">Quản lý Quy trình ISO/HACCP và Kho lưu trữ File/Hình ảnh nội bộ</p>
      </div>

      <div className="flex border-b border-slate-200 mb-6 bg-white rounded-t-2xl px-4 pt-2">
        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`px-6 py-4 font-bold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'documents' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <FileText className="w-5 h-5" /> Văn bản & Quy trình
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('storage')}
          className={`px-6 py-4 font-bold text-sm transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'storage' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Folder className="w-5 h-5" /> Kho File & Hình ảnh
        </button>
      </div>

      {activeTab === 'documents' && (
        <div className="animate-fadeIn">
          <div className="mb-6 flex flex-col md:flex-row justify-between gap-4">
            <div className="relative w-full md:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm mã văn bản, tên tài liệu..."
                className="w-full pl-12 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setDocForm({
                    doc_code: '', title: '', doc_type: 'QT (Quy trình)', version: 'V1.0',
                    approval_status: 'Draft', effective_date: '', department: 'Toàn Công Ty',
                    content_text: '', file_url: ''
                  });
                  setEditingDocId(null);
                  setSelectedDocFile(null);
                  setShowDocModal(true);
                }}
                className="px-5 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                <Plus className="w-5 h-5" /> Thêm Văn bản mới
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 w-16 text-center">File</th>
                  <th className="px-6 py-4">Mã / Tên Văn bản</th>
                  <th className="px-6 py-4">Loại / Bộ phận</th>
                  <th className="px-6 py-4 text-center">Trạng thái</th>
                  <th className="px-6 py-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-500">Chưa có văn bản nào. Hãy bấm "Thêm Văn bản mới".</td></tr>
                ) : filteredDocs.map(doc => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4 text-center flex justify-center">
                      <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-white transition-colors">
                        {doc.file_url?.includes('.pdf') ? <FileText className="w-5 h-5 text-rose-500" /> : <File className="w-5 h-5 text-slate-400" />}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-mono text-blue-700 font-bold mb-1">{doc.doc_code}</div>
                      <div className="font-bold text-slate-800 text-base">{doc.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-700">{doc.doc_type}</div>
                      <div className="text-xs text-slate-500 mt-1">{doc.department}</div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${doc.approval_status === 'Draft' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {doc.approval_status === 'Draft' ? 'Bản nháp' : 'Đã duyệt'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {doc.file_url && (
                          <>
                            <button type="button" onClick={() => window.open(doc.file_url, '_blank')} className="max-md:min-h-11 max-md:min-w-11 p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Xem trước">
                              <Eye className="w-4 h-4" />
                            </button>
                            <a href={doc.file_url} target="_blank" rel="noreferrer" className="max-md:min-h-11 max-md:min-w-11 p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Tải xuống">
                              <Download className="w-4 h-4" />
                            </a>
                          </>
                        )}
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDocForm({ ...doc, content_text: doc.content_json?.text || '' });
                                setEditingDocId(doc.id);
                                setSelectedDocFile(null);
                                setShowDocModal(true);
                              }}
                              className="max-md:min-h-11 max-md:min-w-11 p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if ((await confirmAction('Xóa văn bản này?'))) {
                                  try {
                                    const objectPath = extractStorageObjectPath(doc.file_url, STORAGE_BUCKET);
                                    if (objectPath) {
                                      const { error: removeErr } = await supabase.storage.from(STORAGE_BUCKET).remove([objectPath]);
                                      if (removeErr) throw removeErr;
                                    }
                                    const { error: deleteErr } = await supabase.from('hnm_documents_repository').delete().eq('id', doc.id);
                                    if (deleteErr) throw deleteErr;
                                    toast.success('Đã xóa văn bản.');
                                  } catch (err) {
                                    toast.error('Lỗi xóa văn bản: ' + (err?.message || 'Lỗi không xác định'));
                                  }
                                  fetchDocuments();
                                }
                              }}
                              className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'storage' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-[calc(100vh-280px)] animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2"><FolderOpen className="w-4 h-4 text-blue-500" /> Cây Thư mục</h3>
              {isAdmin && (
                <button type="button" onClick={() => setIsCreateFolderModalOpen(true)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 bg-blue-100 text-blue-600 hover:bg-blue-200 rounded-lg transition-colors" title="Tạo thư mục mới">
                  <FolderPlus className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {rootFolders.length === 0 ? (
                <div className="text-center text-slate-400 py-10 text-sm">Chưa có thư mục nào.</div>
              ) : rootFolders.map(folder => <FolderNode key={folder.id} folder={folder} />)}
            </div>
          </div>

          <div className="md:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-blue-500" /> {selectedFolder ? selectedFolder.name : 'Vui lòng chọn thư mục'}
              </h3>
              {isAdmin && selectedFolder && (
                <div>
                  <input aria-label="Chọn tệp" type="file" ref={storageFileRef} onChange={handleUploadStorageFile} className="hidden" />
                  <button
                    type="button"
                    onClick={() => storageFileRef.current?.click()}
                    disabled={uploadingFile}
                    className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
                  >
                    {uploadingFile ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />} Tải File lên
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50/30">
              {!selectedFolder ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <FolderOpen className="w-16 h-16 mb-4 text-slate-200" />
                  <p className="text-lg font-medium">Chọn một thư mục ở cột bên trái</p>
                  <p className="text-sm mt-1">để xem hoặc tải file lên</p>
                </div>
              ) : files.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <ImageIcon className="w-16 h-16 mb-4 text-slate-200" />
                  <p className="text-lg font-medium">Thư mục này đang trống</p>
                  <p className="text-sm mt-1">Hãy bấm "Tải File lên" để thêm tài liệu mới</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {files.map((file, index) => {
                    const previewUrl = normalizeStorageUrl(file.file_url, STORAGE_BUCKET);
                    return (
                      <div key={file.id || index} className="group bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden relative">
                        <div className="w-full h-36 bg-slate-100 flex items-center justify-center relative overflow-hidden">
                          {file.file_type?.startsWith('image/') ? (
                            <img src={previewUrl} alt={file.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <FileText className="w-12 h-12 text-slate-300" />
                          )}
                        </div>
                        <div className="p-4 flex flex-col items-center flex-1">
                          <div className="text-sm font-bold text-slate-800 text-center w-full truncate mb-1" title={file.name}>{file.name}</div>
                          <div className="text-xs text-slate-500 font-medium">{formatSize(file.file_size)}</div>

                          <div className="mt-auto pt-4 flex items-center justify-center gap-2 w-full border-t border-slate-100">
                            <button type="button" onClick={() => handleAIAnalyze(file)} className="max-md:min-h-11 max-md:min-w-11 p-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors" title="AI Phân tích">
                              <Brain className="w-4 h-4" />
                            </button>
                            <button type="button" onClick={() => window.open(previewUrl, '_blank')} className="max-md:min-h-11 max-md:min-w-11 p-2 bg-slate-50 text-slate-700 rounded-lg hover:bg-slate-100 transition-colors" title="Xem trước">
                              <Eye className="w-4 h-4" />
                            </button>
                            <a href={previewUrl} target="_blank" rel="noreferrer" className="max-md:min-h-11 max-md:min-w-11 p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors" title="Tải xuống">
                              <Download className="w-4 h-4" />
                            </a>
                            {isAdmin && (
                              <button type="button" onClick={() => handleDeleteFile(file.id, file.file_url)} className="max-md:min-h-11 max-md:min-w-11 p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors" title="Xóa file">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠO FOLDER */}
      {isCreateFolderModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">Tạo thư mục mới</h3>
              <button type="button" onClick={() => setIsCreateFolderModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateFolder} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Tên thư mục</label>
                <input aria-label="Tên thư mục"
                  type="text"
                  required
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="VD: Quy trình ISO 2024"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsCreateFolderModalOpen(false)} className="max-md:min-h-11 px-4 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
                <button type="submit" className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700">Tạo thư mục</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL AI PHÂN TÍCH */}
      {aiAnalyzingFile && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn flex flex-col max-h-[85vh]">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><Brain className="w-5 h-5" /> Google Gemini AI Phân tích</h3>
              <button type="button" onClick={() => setAiAnalyzingFile(null)} className="max-md:min-h-11 max-md:min-w-11 hover:text-red-400 p-1"><X className="w-5 h-5" /></button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
              <div className="mb-4 text-sm font-semibold text-slate-700 flex flex-wrap items-center justify-between gap-2">
                <span>File: <span className="text-blue-600">{aiAnalyzingFile.name}</span></span>
                <div className="flex items-center gap-2">
                  {!isAIAnalyzing && (
                    <button
                      type="button"
                      onClick={() => handleAIAnalyze(aiAnalyzingFile)}
                      className="max-md:min-h-11 flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg transition-colors text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Phân tích lại
                    </button>
                  )}
                  {!isAIAnalyzing && aiAnalysisResult && (
                    <button
                      type="button"
                      onClick={copyToClipboard}
                      className="max-md:min-h-11 flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors text-xs"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {isCopied ? 'Đã chép' : 'Sao chép kết quả'}
                    </button>
                  )}
                </div>
              </div>

              {isAIAnalyzing ? (
                <div className="flex flex-col items-center justify-center py-20 text-purple-500">
                  <RefreshCw className="w-12 h-12 mb-4 animate-spin" />
                  <p className="font-semibold animate-pulse text-lg">AI đang đọc và phân tích tài liệu...</p>
                  <p className="text-sm text-slate-500 mt-2">Quá trình này có thể mất vài giây.</p>
                </div>
              ) : (
                <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-inner">
                  {aiAnalysisResult}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM VĂN BẢN */}
      {showDocModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg">{editingDocId ? 'Sửa Văn bản' : 'Thêm Văn bản mới'}</h3>
              <button type="button" onClick={() => setShowDocModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveDocument} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Mã văn bản *</label>
                  <input aria-label="Mã văn bản" type="text" required value={docForm.doc_code} onChange={e => setDocForm({ ...docForm, doc_code: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Loại văn bản *</label>
                  <select aria-label="Loại văn bản" value={docForm.doc_type} onChange={e => setDocForm({ ...docForm, doc_type: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                    {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold mb-1">Tên văn bản *</label>
                  <input aria-label="Tên văn bản" type="text" required value={docForm.title} onChange={e => setDocForm({ ...docForm, title: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Phiên bản</label>
                  <input aria-label="Phiên bản" type="text" value={docForm.version} onChange={e => setDocForm({ ...docForm, version: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Trạng thái</label>
                  <select aria-label="Trạng thái" value={docForm.approval_status} onChange={e => setDocForm({ ...docForm, approval_status: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="Draft">Bản nháp</option>
                    <option value="Approved">Đã duyệt</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Ngày hiệu lực</label>
                  <input aria-label="Ngày hiệu lực" type="date" value={docForm.effective_date} onChange={e => setDocForm({ ...docForm, effective_date: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Bộ phận</label>
                  <select aria-label="Bộ phận" value={docForm.department} onChange={e => setDocForm({ ...docForm, department: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2 border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors" onClick={() => docFileRef.current?.click()}>
                  <input aria-label="Chọn tệp" type="file" ref={docFileRef} onChange={(e) => setSelectedDocFile(e.target.files?.[0] || null)} className="hidden" />
                  {selectedDocFile ? (
                    <p className="text-blue-600 font-bold">{selectedDocFile.name}</p>
                  ) : docForm.file_url ? (
                    <p className="text-emerald-600 font-bold">Đã có file đính kèm (Bấm để thay đổi)</p>
                  ) : (
                    <p className="text-slate-500 font-bold">Click để tải lên File đính kèm</p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold mb-1">Nội dung văn bản (Tùy chọn)</label>
                  <textarea aria-label="Nội dung văn bản (Tùy chọn)" rows="6" value={docForm.content_text} onChange={e => setDocForm({ ...docForm, content_text: e.target.value })} className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-y font-mono text-sm" placeholder="Nhập nội dung văn bản hoặc quy trình..."></textarea>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button type="button" onClick={() => setShowDocModal(false)} className="max-md:min-h-11 px-5 py-2 border border-slate-300 rounded-xl font-semibold text-slate-600 hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={savingDoc} className="max-md:min-h-11 px-5 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50 shadow-sm">
                  {savingDoc ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
                  {savingDoc ? 'Đang lưu...' : 'Lưu Văn bản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}