import { useState, useEffect, useRef, useMemo } from 'react';
import {
  UploadCloud, FileText, FileSpreadsheet, Image as ImageIcon, File,
  Search, Download, Trash2, Eye, RefreshCw, Share2, Folder,
  FolderPlus, LayoutGrid, List, AlertTriangle, CheckCircle2, ShieldCheck, Bot, ChevronRight, ChevronDown, Plus
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';

const isImageFile = (fileName, fileType) => {
  if (!fileName && !fileType) return false;
  const ext = (fileName || '').split('.').pop()?.toLowerCase() || '';
  return fileType?.includes('image') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext);
};

const getFileIcon = (type, size = 24) => {
  if (!type) return <File className="text-slate-500" size={size} />;
  if (type.includes('pdf')) return <File className="text-red-500" size={size} />;
  if (type.includes('word') || type.includes('document')) return <FileText className="text-blue-600" size={size} />;
  if (type.includes('excel') || type.includes('spreadsheet') || type.includes('csv')) return <FileSpreadsheet className="text-emerald-600" size={size} />;
  return <File className="text-slate-500" size={size} />;
};

const formatSize = (bytes) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export default function DocumentManager() {
  const { session, userRole } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [viewMode, setViewMode] = useState('list');
  const [activeFolder, setActiveFolder] = useState(null);
  const [expandedFolders, setExpandedFolders] = useState({}); // Quản lý trạng thái đóng/mở của cây
  
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
  
  // Modal Tạo thư mục
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [parentFolderId, setParentFolderId] = useState(''); 
  
  const fileInputRef = useRef(null);
  const isAdmin = userRole === 'admin' || session?.user?.email === 'admin@hnm.vn';

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: fData, error: fErr } = await supabase.from('document_folders').select('*').order('created_at', { ascending: true });
      if (fErr) throw fErr;
      setFolders(fData || []);

      const { data: dData, error: dErr } = await supabase.from('document_metadata').select('*').order('created_at', { ascending: false });
      if (dErr) throw dErr;
      setDocuments(dData || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchData(); 
    const channel = supabase.channel('realtime-documents')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'document_metadata' }, () => { fetchData(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // XÂY DỰNG CÂY THƯ MỤC TỪ DỮ LIỆU PHẲNG
  const folderTree = useMemo(() => {
    const map = {};
    const roots = [];
    // Khởi tạo map
    folders.forEach(f => { map[f.folder_id] = { ...f, children: [] }; });
    // Nối cha - con
    folders.forEach(f => {
      if (f.parent_id && map[f.parent_id]) {
        map[f.parent_id].children.push(map[f.folder_id]);
      } else {
        roots.push(map[f.folder_id]);
      }
    });
    return roots;
  }, [folders]);

  // Lấy đường dẫn (Breadcrumb) của thư mục đang chọn
  const breadcrumbPath = useMemo(() => {
    if (!activeFolder) return [];
    const path = [];
    let currentId = activeFolder;
    while (currentId) {
      const folder = folders.find(f => f.folder_id === currentId);
      if (folder) {
        path.unshift(folder);
        currentId = folder.parent_id;
      } else break;
    }
    return path;
  }, [activeFolder, folders]);

  const toggleExpand = (folderId) => {
    setExpandedFolders(prev => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const handleUpload = async (files) => {
    if (!files || files.length === 0 || !activeFolder) return toast.error('Vui lòng chọn thư mục!');
    if (!session?.user) return toast.error('Vui lòng đăng nhập');

    setUploading(true);
    // Lấy tên folder hiện tại để check xem có phải folder Quy chuẩn không
    const currentFolder = folders.find(f => f.folder_id === activeFolder);
    
    // Kiểm tra xem folder hiện tại hoặc folder cha có chứa chữ "Quy chuẩn" không
    let isQuyChuan = currentFolder?.folder_name.includes('Quy chuẩn');
    let parent = currentFolder;
    while (!isQuyChuan && parent?.parent_id) {
      parent = folders.find(f => f.folder_id === parent.parent_id);
      if (parent?.folder_name.includes('Quy chuẩn')) isQuyChuan = true;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

      try {
        const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);

        const { error: dbError } = await supabase.from('document_metadata').insert([{
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          file_url: publicUrl,
          uploaded_by: session.user.id,
          uploader_name: session.user.email?.split('@')[0] || 'Nhân viên',
          folder_id: activeFolder,
          status: isQuyChuan ? 'PENDING' : 'MANAGER_APPROVED'
        }]);
        if (dbError) throw dbError;
      } catch (err) {
        toast.error(`Lỗi tải file ${file.name}: ` + err.message);
      }
    }
    toast.success('Đã tải lên thành công!');
    setUploading(false);
    fetchData();
  };

  const handleManualReview = async (docId, newStatus) => {
    try {
      await supabase.from('document_metadata').update({
        status: newStatus,
        ai_feedback: `[Sếp duyệt thủ công]`
      }).eq('doc_id', docId);
      toast.success('Đã cập nhật trạng thái!');
    } catch (err) { toast.error('Lỗi: ' + err.message); }
  };

  const confirmDeleteFile = async () => {
    if (!deleteTarget) return;
    try {
      await supabase.from('document_metadata').delete().eq('doc_id', deleteTarget.doc_id);
      const fileName = deleteTarget.file_url?.split('/').pop();
      if (fileName) await supabase.storage.from('documents').remove([fileName]);
      toast.success('Đã xóa tài liệu');
      setDeleteTarget(null);
      fetchData();
    } catch (err) { toast.error('Lỗi khi xóa: ' + err.message); }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      const { error } = await supabase.from('document_folders').insert([{ 
        folder_name: newFolderName.trim(),
        parent_id: parentFolderId || null
      }]);
      if (error) {
        if (error.code === '23505') throw new Error('Thư mục này đã tồn tại!');
        throw error;
      }
      toast.success('Đã tạo thư mục mới');
      setNewFolderName('');
      setParentFolderId('');
      setShowCreateFolder(false);
      
      // Tự động mở rộng folder cha nếu vừa tạo folder con
      if (parentFolderId) {
        setExpandedFolders(prev => ({ ...prev, [parentFolderId]: true }));
      }
      fetchData();
    } catch (err) { toast.error(err.message); }
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    try {
      const { error } = await supabase.from('document_folders').delete().eq('folder_id', deleteFolderTarget.folder_id);
      if (error) throw error;
      
      toast.success('Đã xóa thư mục thành công');
      setDeleteFolderTarget(null);
      
      // Nếu thư mục đang mở hoặc thư mục con của nó bị xóa, reset lại
      if (activeFolder === deleteFolderTarget.folder_id) {
        setActiveFolder(null);
      }
      fetchData();
    } catch (err) { 
      toast.error('Lỗi khi xóa thư mục: ' + err.message); 
    }
  };

  const handleShare = (url) => {
    navigator.clipboard.writeText(url);
    toast.success('Đã copy link chia sẻ vào bộ nhớ tạm!');
  };

  // HÀM ĐỆ QUY RENDER CÂY THƯ MỤC
  const renderTree = (nodes, level = 0) => {
    return nodes.map(node => {
      const isExpanded = expandedFolders[node.folder_id];
      const isActive = activeFolder === node.folder_id;
      const hasChildren = node.children && node.children.length > 0;

      return (
        <div key={node.folder_id} className="flex flex-col">
          <div 
            className={`group flex items-center justify-between px-2 py-2 rounded-lg cursor-pointer transition ${isActive ? 'bg-emerald-50 text-emerald-700 font-bold' : 'text-slate-600 hover:bg-slate-50 font-medium'}`}
            style={{ paddingLeft: `${level * 16 + 8}px` }}
            onClick={() => setActiveFolder(node.folder_id)}
          >
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <button 
                onClick={(e) => { e.stopPropagation(); toggleExpand(node.folder_id); }}
                className={`p-1 rounded hover:bg-slate-200 transition ${!hasChildren ? 'opacity-0 pointer-events-none' : ''}`}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
              <Folder size={16} className={isActive ? 'text-emerald-500 fill-emerald-100' : 'text-slate-400'} />
              <span className="truncate text-sm ml-1">{node.folder_name}</span>
            </div>
            
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
              {isAdmin && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); setParentFolderId(node.folder_id); setShowCreateFolder(true); }} className="p-1 text-blue-500 hover:bg-blue-100 rounded" title="Thêm thư mục con">
                    <Plus size={14} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setDeleteFolderTarget(node); }} className="p-1 text-red-500 hover:bg-red-100 rounded" title="Xóa thư mục">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
          {isExpanded && hasChildren && (
            <div className="flex flex-col mt-1 space-y-1">
              {renderTree(node.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const filteredDocs = documents.filter(d => {
    const safeFileName = d.file_name || '';
    const matchesSearch = safeFileName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFolder = activeFolder ? d.folder_id === activeFolder : false;
    return matchesSearch && matchesFolder;
  });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="max-w-[1500px] mx-auto space-y-4">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-7 h-7 text-emerald-600" /> Hệ thống Lưu trữ & Kiểm duyệt
            </h1>
            <p className="text-sm text-slate-500 mt-1">Quản lý tài liệu theo cơ cấu phòng ban, tự động kiểm duyệt bằng AI</p>
          </div>
          <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-sm border border-slate-200">
            <button onClick={() => setViewMode('list')} className={`p-2 rounded-lg transition ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'text-slate-400'}`}><List size={20} /></button>
            <button onClick={() => setViewMode('grid')} className={`p-2 rounded-lg transition ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'text-slate-400'}`}><LayoutGrid size={20} /></button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* SIDEBAR CÂY THƯ MỤC */}
          <div className="w-full lg:w-80 shrink-0 space-y-4">
            {isAdmin && (
              <button 
                onClick={() => { setParentFolderId(''); setShowCreateFolder(true); }} 
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm"
              >
                <FolderPlus size={18} /> Tạo Phòng Ban / Thư mục
              </button>
            )}
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 min-h-[300px]">
              <h3 className="text-xs font-bold text-slate-400 uppercase px-3 py-2 mb-2">Cơ cấu tổ chức</h3>
              <div className="space-y-1">
                {folderTree.length === 0 ? (
                  <p className="text-xs text-slate-400 px-3 py-2 italic text-center">Chưa có thư mục nào</p>
                ) : (
                  renderTree(folderTree)
                )}
              </div>
            </div>
          </div>

          {/* MAIN CONTENT */}
          <div className="flex-1 space-y-4">
            
            {/* BREADCRUMB ĐƯỜNG DẪN */}
            {breadcrumbPath.length > 0 && (
              <div className="flex items-center gap-1 text-sm text-slate-500 bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm w-fit">
                <Folder size={16} className="text-emerald-500" />
                <span className="cursor-pointer hover:text-emerald-600 transition" onClick={() => setActiveFolder(null)}>Kho tài liệu</span>
                {breadcrumbPath.map((b, idx) => (
                  <div key={b.folder_id} className="flex items-center gap-1">
                    <ChevronRight size={14} className="text-slate-300 mx-1" />
                    <span 
                      className={`cursor-pointer hover:text-emerald-600 transition ${idx === breadcrumbPath.length - 1 ? 'font-bold text-slate-800' : ''}`}
                      onClick={() => setActiveFolder(b.folder_id)}
                    >
                      {b.folder_name}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex gap-4 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="text" placeholder="Tìm tên tài liệu..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl outline-none" />
              </div>
              <button onClick={fetchData} className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition"><RefreshCw size={18} className={loading ? 'animate-spin' : ''} /></button>
            </div>

            <div className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center transition-all bg-white ${!activeFolder ? 'opacity-50 pointer-events-none' : ''} ${uploading ? 'border-amber-400' : 'border-slate-300 hover:border-emerald-500'}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handleUpload(e.dataTransfer.files); }}>
              <UploadCloud size={32} className={`mb-2 ${uploading ? 'text-amber-500 animate-bounce' : 'text-emerald-500'}`} />
              <p className="font-bold text-slate-700">{uploading ? 'Hệ thống đang xử lý...' : 'Kéo thả file (PDF, Ảnh) vào đây'}</p>
              <p className="text-xs text-slate-400 mt-1 mb-2">Nơi lưu trữ: <span className="font-bold text-slate-600">{breadcrumbPath.length > 0 ? breadcrumbPath[breadcrumbPath.length-1].folder_name : 'Chưa chọn thư mục'}</span></p>
              <input type="file" multiple ref={fileInputRef} className="hidden" onChange={(e) => handleUpload(e.target.files)} />
              <button onClick={() => fileInputRef.current?.click()} className="text-sm font-bold text-emerald-600 hover:underline">Hoặc chọn file</button>
            </div>

            {!activeFolder ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 flex flex-col items-center">
                <Folder className="w-16 h-16 text-slate-200 mb-4" />
                <p className="text-slate-600 font-bold text-lg">Vui lòng chọn một thư mục</p>
                <p className="text-slate-400 text-sm mt-1">Chọn thư mục ở cột bên trái để xem hoặc tải tài liệu lên.</p>
              </div>
            ) : loading ? (
              <div className="text-center py-20 text-slate-500 bg-white rounded-2xl border border-slate-200">Đang tải...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 flex flex-col items-center">
                <Folder className="w-16 h-16 text-slate-200 mb-4" />
                <p className="text-slate-600 font-bold text-lg">Thư mục trống</p>
                <p className="text-slate-400 text-sm mt-1">Chưa có tài liệu nào được nộp vào đây.</p>
              </div>
            ) : viewMode === 'list' ? (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-50 text-slate-500 text-xs border-b">
                    <tr>
                      <th className="p-4 font-semibold">Tài liệu</th>
                      <th className="p-4 font-semibold text-center">Người nộp</th>
                      <th className="p-4 font-semibold text-center w-72">Trạng thái & Phân tích của AI</th>
                      <th className="p-4 font-semibold text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocs.map(file => {
                      const canDelete = isAdmin || file.uploaded_by === session?.user?.id;
                      const isImage = isImageFile(file.file_name, file.file_type);
                      
                      return (
                        <tr key={file.doc_id} className="border-b border-slate-100 hover:bg-slate-50 transition group">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
                                {isImage ? (
                                  <img 
                                    src={file.file_url} 
                                    alt={file.file_name || 'Hình ảnh'} 
                                    className="w-full h-full object-cover hover:scale-110 transition-transform cursor-pointer" 
                                    onClick={() => window.open(file.file_url, '_blank')}
                                  />
                                ) : (
                                  getFileIcon(file.file_type, 24)
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-slate-800 max-w-[250px] truncate" title={file.file_name}>{file.file_name || 'Không có tên'}</p>
                                <p className="text-xs text-slate-400 mt-0.5">{formatSize(file.file_size)} • {new Date(file.created_at).toLocaleString('vi-VN')}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <span className="font-semibold text-slate-700 uppercase">{file.uploader_name || 'N/A'}</span>
                          </td>
                          
                          <td className="p-4 text-center">
                            <div className="flex flex-col items-center justify-center gap-1">
                              {file.status === 'MANAGER_APPROVED' && (
                                <>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md">
                                    <CheckCircle2 size={12}/> Đã duyệt
                                  </span>
                                  {file.ai_feedback && (
                                    <span className="text-[11px] text-emerald-600 font-medium italic max-w-[250px] text-center break-words whitespace-normal line-clamp-2" title={file.ai_feedback}>
                                      "{file.ai_feedback}"
                                    </span>
                                  )}
                                </>
                              )}
                              
                              {file.status === 'PENDING' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md animate-pulse">
                                  <Bot size={12}/> Đang duyệt...
                                </span>
                              )}
                              
                              {file.status === 'FAILED' && (
                                <>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md">
                                    <AlertTriangle size={12}/> Bị từ chối
                                  </span>
                                  <span className="text-[11px] text-red-500 font-medium max-w-[250px] text-center break-words whitespace-normal line-clamp-2" title={file.ai_feedback}>
                                    {file.ai_feedback || "Không có lý do cụ thể"}
                                  </span>
                                  {isAdmin && (
                                    <button onClick={() => handleManualReview(file.doc_id, 'MANAGER_APPROVED')} className="text-[10px] text-blue-600 hover:underline font-bold mt-1">
                                      (Sếp duyệt lại)
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>

                          <td className="p-4">
                            <div className="flex items-center justify-center gap-1 opacity-60 group-hover:opacity-100 transition">
                              <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-400 hover:text-blue-600 rounded-lg" title="Xem"><Eye size={18} /></a>
                              <button onClick={() => handleShare(file.file_url)} className="p-2 text-slate-400 hover:text-amber-600 rounded-lg" title="Chia sẻ"><Share2 size={18} /></button>
                              {canDelete && (
                                <button onClick={() => setDeleteTarget(file)} className="p-2 text-slate-400 hover:text-red-600 rounded-lg" title="Xóa"><Trash2 size={18} /></button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* MODAL XÓA FILE */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-800 mb-2">Cảnh báo xóa File</h3>
            <p className="text-sm text-slate-500 mb-6">Tài liệu <strong>{deleteTarget.file_name}</strong> sẽ bị xóa vĩnh viễn.</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteTarget(null)} className="px-4 py-2 text-sm font-bold text-slate-600 border border-slate-300 rounded-lg">Hủy</button>
              <button onClick={confirmDeleteFile} className="px-4 py-2 text-sm font-bold text-white bg-red-600 rounded-lg">Xóa vĩnh viễn</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÓA THƯ MỤC */}
      {deleteFolderTarget && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 text-center border-t-4 border-red-500">
            <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-3 animate-bounce" />
            <h3 className="font-bold text-xl text-slate-800 mb-2">XÓA THƯ MỤC?</h3>
            <p className="text-sm text-slate-600 mb-4">
              Bạn đang chuẩn bị xóa thư mục <strong className="text-red-600">"{deleteFolderTarget.folder_name}"</strong>.
            </p>
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg mb-6 border border-red-200">
              Toàn bộ tài liệu và <strong>thư mục con</strong> bên trong cũng sẽ bị xóa vĩnh viễn. Bạn có chắc chắn không?
            </div>
            <div className="flex justify-center gap-2">
              <button onClick={() => setDeleteFolderTarget(null)} className="px-5 py-2 text-sm font-bold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50">Hủy</button>
              <button onClick={confirmDeleteFolder} className="px-5 py-2 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 shadow-md">Xóa thư mục</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TẠO THƯ MỤC */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="font-bold text-lg text-slate-800 mb-4 flex items-center gap-2"><FolderPlus className="text-blue-500"/> Tạo thư mục mới</h3>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên thư mục / phòng ban</label>
                <input 
                  type="text" 
                  value={newFolderName} 
                  onChange={e => setNewFolderName(e.target.value)} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                  placeholder="VD: Phòng Kế Toán, Báo cáo tháng 11..." 
                  autoFocus 
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()} 
                />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trực thuộc thư mục nào? (Không bắt buộc)</label>
                <select 
                  value={parentFolderId} 
                  onChange={e => setParentFolderId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-- Cấp cao nhất (Phòng ban gốc) --</option>
                  {folders.map(f => (
                    <option key={f.folder_id} value={f.folder_id}>{f.folder_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setShowCreateFolder(false)} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg">Hủy</button>
              <button onClick={handleCreateFolder} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">Tạo thư mục</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}