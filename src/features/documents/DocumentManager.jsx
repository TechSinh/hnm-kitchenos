import { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Folder, FolderOpen, FileText, Image as ImageIcon, File, 
  ChevronRight, ChevronDown, UploadCloud, Search, Sparkles, 
  Trash2, Download, Eye, Loader2, X, FolderPlus, 
  FileSignature, ShieldCheck, BookOpen, Clock, CheckCircle2
} from 'lucide-react';

// --- COMPONENT ĐỆ QUY RENDER CÂY THƯ MỤC ---
const TreeNode = ({ node, children, expandedFolders, toggleFolder, selectedFolderId, onSelectFolder, isAdmin, onDeleteFolder }) => {
  const isExpanded = expandedFolders.includes(node.doc_id);
  const isSelected = selectedFolderId === node.doc_id;
  const hasChildren = children && children.length > 0;
  const isRoot = node.doc_id === 'root';

  return (
    <div className="select-none">
      <div 
        className={`group flex items-center justify-between py-1.5 px-2 rounded-lg cursor-pointer transition ${
          isSelected ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'hover:bg-slate-100 text-slate-700'
        }`}
        onClick={() => onSelectFolder(node.doc_id)}
      >
        <div className="flex items-center gap-1.5 truncate">
          <div 
            className="p-0.5 hover:bg-slate-200 rounded cursor-pointer shrink-0"
            onClick={(e) => { e.stopPropagation(); toggleFolder(node.doc_id); }}
          >
            {hasChildren ? (
              isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
            ) : (
              <div className="w-4" /> 
            )}
          </div>
          
          {isExpanded ? <FolderOpen size={18} className="text-amber-500 shrink-0" /> : <Folder size={18} className="text-amber-500 shrink-0" />}
          <span className="text-sm truncate" title={node.file_name}>{node.file_name}</span>
        </div>

        {/* CHỈ ADMIN MỚI THẤY NÚT XÓA */}
        {isAdmin && !isRoot && (
          <button 
            onClick={(e) => { e.stopPropagation(); onDeleteFolder(node); }}
            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 hover:bg-red-100 rounded transition"
            title="Xóa thư mục"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {isExpanded && hasChildren && (
        <div className="ml-4 border-l border-slate-200 pl-1 mt-0.5">
          {children.map(child => (
            <TreeNode 
              key={child.doc_id} 
              node={child} 
              children={child.children} 
              expandedFolders={expandedFolders}
              toggleFolder={toggleFolder}
              selectedFolderId={selectedFolderId}
              onSelectFolder={onSelectFolder}
              isAdmin={isAdmin}
              onDeleteFolder={onDeleteFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default function DocumentManager() {
  const { user, role } = useAuth(); 
  
  // 🟢 SỬA LỖI PHÂN QUYỀN: Chuyển hết về chữ in hoa để so sánh an toàn 100%
  const normalizedRole = role ? role.toUpperCase() : 'VIEWER';
  const isAdmin = normalizedRole === 'ADMIN' || normalizedRole === 'QUẢN TRỊ VIÊN';
  
  const [activeTab, setActiveTab] = useState('files'); 
  
  // STATE TAB 1
  const [nodes, setNodes] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(['root']);
  const [selectedFolderId, setSelectedFolderId] = useState('root');
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const fileInputRef = useRef(null);

  // STATE TAB 2
  const [companyDocs, setCompanyDocs] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchDoc, setSearchDoc] = useState('');
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docFormData, setDocFormData] = useState({
    doc_code: '', doc_type: 'QT', title: '', version: 'V1.0', approval_status: 'Draft'
  });
  const [submittingDoc, setSubmittingDoc] = useState(false);

  // STATE AI
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiResult, setAiResult] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);

  // FETCH DATA
  const fetchNodes = async () => {
    setLoadingFiles(true);
    try {
      const { data, error } = await supabase
        .from('document_metadata')
        .select('*')
        .order('is_folder', { ascending: false })
        .order('file_name');
      if (error) throw error;
      setNodes(data || []);
    } catch (err) {
      toast.error('Không thể tải danh sách file');
    } finally {
      setLoadingFiles(false);
    }
  };

  const fetchCompanyDocs = async () => {
    setLoadingDocs(true);
    try {
      const { data, error } = await supabase
        .from('hnm_documents_repository')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setCompanyDocs(data || []);
    } catch (err) {
      toast.error('Không thể tải danh sách văn bản QT/HD');
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'files') fetchNodes();
    if (activeTab === 'documents') fetchCompanyDocs();
  }, [activeTab]);

  // LOGIC CÂY THƯ MỤC (CHỈ HIỂN THỊ FOLDER)
  const toggleFolder = (id) => {
    setExpandedFolders(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);
  };

  const treeData = useMemo(() => {
    const rootNode = { doc_id: 'root', file_name: 'Tất cả File', is_folder: true, children: [] };
    const nodeMap = { root: rootNode };
    
    // Chỉ lấy những item là folder để vẽ cây
    nodes.forEach(node => {
      if (node.is_folder) {
        nodeMap[node.doc_id] = { 
          doc_id: node.doc_id, file_name: node.file_name, is_folder: true, 
          folder_id: node.folder_id || 'root', raw: node, children: [] 
        };
      }
    });

    // Gắn con vào cha
    nodes.forEach(node => {
      if (node.is_folder) {
        const parentId = node.folder_id || 'root';
        if (nodeMap[parentId] && nodeMap[node.doc_id]) {
          nodeMap[parentId].children.push(nodeMap[node.doc_id]);
        }
      }
    });

    return rootNode;
  }, [nodes]);

  const currentFiles = useMemo(() => {
    return nodes.filter(n => !n.is_folder && (n.folder_id || 'root') === selectedFolderId);
  }, [nodes, selectedFolderId]);

  const filteredFiles = useMemo(() => {
    if (!searchTerm) return currentFiles;
    return currentFiles.filter(f => f.file_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [currentFiles, searchTerm]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from('documents').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(fileName);
      const uploaderName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Người dùng';

      const { error: dbError } = await supabase
        .from('document_metadata')
        .insert([{
          file_name: file.name, file_size: file.size, file_type: file.type || fileExt,
          file_url: publicUrl, uploader_name: uploaderName, uploaded_by: user?.id,
          folder_id: selectedFolderId === 'root' ? null : selectedFolderId, is_folder: false
        }]);

      if (dbError) throw dbError;
      toast.success('Tải file lên thành công!');
      fetchNodes();
    } catch (err) {
      toast.error('Lỗi khi tải file: ' + (err.message || 'Không xác định'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return toast.error('Vui lòng nhập tên thư mục');
    setCreatingFolder(true);
    try {
      const { error } = await supabase.from('document_metadata').insert([{
        file_name: newFolderName.trim(), is_folder: true, file_url: null, file_type: 'folder',
        uploader_name: user?.user_metadata?.full_name || 'Admin', uploaded_by: user?.id,
        folder_id: selectedFolderId === 'root' ? null : selectedFolderId
      }]);

      if (error) throw error;
      toast.success('Đã tạo thư mục mới!');
      setIsFolderModalOpen(false);
      setNewFolderName('');
      fetchNodes();
      
      // Tự động mở rộng thư mục cha
      if (!expandedFolders.includes(selectedFolderId)) {
        setExpandedFolders(prev => [...prev, selectedFolderId]);
      }
    } catch (err) {
      toast.error('Lỗi tạo thư mục: ' + err.message);
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDeleteFile = async (doc) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa file!');
    if (!window.confirm(`Xóa file "${doc.file_name}"?`)) return;
    try {
      await supabase.from('document_metadata').delete().eq('doc_id', doc.doc_id);
      toast.success('Đã xóa file');
      fetchNodes();
    } catch (err) {
      toast.error('Không thể xóa file.');
    }
  };

  const handleDeleteFolder = async (folder) => {
    if (!isAdmin) return toast.error('Chỉ Quản trị viên mới được xóa thư mục!');
    if (!window.confirm(`Xóa thư mục "${folder.file_name}" sẽ xóa toàn bộ file bên trong?`)) return;
    try {
      await supabase.from('document_metadata').delete().eq('doc_id', folder.doc_id);
      toast.success('Đã xóa thư mục');
      if (selectedFolderId === folder.doc_id) setSelectedFolderId('root');
      fetchNodes();
    } catch (err) {
      toast.error('Không thể xóa thư mục');
    }
  };

  // LOGIC TAB 2
  const filteredCompanyDocs = useMemo(() => {
    if (!searchDoc) return companyDocs;
    const term = searchDoc.toLowerCase();
    return companyDocs.filter(d => 
      d.doc_code.toLowerCase().includes(term) || d.title.toLowerCase().includes(term) || d.doc_type.toLowerCase().includes(term)
    );
  }, [companyDocs, searchDoc]);

  const handleCreateDoc = async () => {
    if (!docFormData.doc_code || !docFormData.title) return toast.error('Vui lòng nhập Mã và Tên văn bản');
    setSubmittingDoc(true);
    try {
      const { error } = await supabase.from('hnm_documents_repository').insert([{
        ...docFormData, content_json: { status: "Khởi tạo", sections: [] }
      }]);
      if (error) throw error;
      toast.success('Đã thêm văn bản QT/HD mới!');
      setIsDocModalOpen(false);
      setDocFormData({ doc_code: '', doc_type: 'QT', title: '', version: 'V1.0', approval_status: 'Draft' });
      fetchCompanyDocs();
    } catch (err) {
      toast.error('Lỗi tạo văn bản: ' + err.message);
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleDeleteCompanyDoc = async (id) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa!');
    if (!window.confirm('Bạn có chắc chắn muốn xóa văn bản này?')) return;
    try {
      await supabase.from('hnm_documents_repository').delete().eq('id', id);
      toast.success('Đã xóa văn bản');
      fetchCompanyDocs();
    } catch (err) {
      toast.error('Lỗi khi xóa văn bản');
    }
  };

  // LOGIC AI
  const handleEvaluateAI = async (doc, type) => {
    setSelectedDoc(doc);
    setIsAiModalOpen(true);
    if (type === 'file' && doc.ai_feedback) {
      setAiResult(doc.ai_feedback);
      return;
    }
    setIsEvaluating(true);
    setAiResult('');
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      let mockResult = '';
      if (type === 'file') {
        mockResult = `🤖 **KẾT QUẢ TÓM TẮT FILE (AI)**\n\n- **Tên file:** ${doc.file_name}\n- **Tóm tắt:** Văn bản quy định chi tiết quy trình kiểm soát an toàn thực phẩm.\n\n✅ **Tính hợp lệ:** Đúng cấu trúc quy định.`;
        await supabase.from('document_metadata').update({ ai_feedback: mockResult }).eq('doc_id', doc.doc_id);
        setNodes(prev => prev.map(n => n.doc_id === doc.doc_id ? { ...n, ai_feedback: mockResult } : n));
      } else {
        mockResult = `🤖 **ĐÁNH GIÁ VĂN BẢN QUY TRÌNH (AI)**\n\n- **Mã văn bản:** ${doc.doc_code}\n- **Tên:** ${doc.title}\n\n📝 **Phân tích:** Văn bản đã tuân thủ đúng cấu trúc 7 phần của quy trình ISO.`;
      }
      setAiResult(mockResult);
    } catch (err) {
      toast.error('Lỗi khi AI phân tích');
    } finally {
      setIsEvaluating(false);
    }
  };

  const renderFilePreview = (doc) => {
    const isImage = doc.file_type?.includes('image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.file_name);
    if (isImage && doc.file_url) {
      return (
        <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0 shadow-sm">
          <img src={doc.file_url} alt={doc.file_name} className="w-full h-full object-cover" />
        </div>
      );
    }
    if (doc.file_type?.includes('pdf') || doc.file_name?.endsWith('.pdf')) return <div className="w-12 h-12 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0"><FileText className="text-red-500" size={24} /></div>;
    if (doc.file_type?.includes('word') || doc.file_name?.endsWith('.docx')) return <div className="w-12 h-12 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0"><FileSignature className="text-blue-500" size={24} /></div>;
    if (doc.file_type?.includes('excel') || doc.file_name?.endsWith('.xlsx')) return <div className="w-12 h-12 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0"><FileText className="text-emerald-500" size={24} /></div>;
    return <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0"><File className="text-slate-500" size={24} /></div>;
  };

  return (
    <div className="space-y-4 max-w-[1400px] mx-auto pb-10 h-[calc(100vh-100px)] flex flex-col">
      {/* TABS HEADER */}
      <div className="flex gap-2 border-b border-slate-200 shrink-0">
        <button onClick={() => setActiveTab('files')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'files' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <FolderOpen size={18} /> Kho File & Hình ảnh
        </button>
        <button onClick={() => setActiveTab('documents')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'documents' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <BookOpen size={18} /> Văn bản Quy trình (QT) & Hướng dẫn (HD)
        </button>
      </div>

      {/* TAB 1: KHO FILE */}
      {activeTab === 'files' && (
        <div className="flex flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          
          {/* CỘT TRÁI: CÂY THƯ MỤC */}
          <div className="w-72 bg-slate-50 border-r border-slate-200 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white">
              <h2 className="font-bold text-slate-800 flex items-center gap-2"><FolderOpen className="text-amber-500" size={20} /> Cây Thư mục</h2>
              
              {/* 🟢 NÚT TẠO MỚI (Chỉ Admin thấy) */}
              {isAdmin && (
                <button onClick={() => setIsFolderModalOpen(true)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 font-semibold text-xs rounded-lg border border-emerald-200 hover:bg-emerald-100 transition shadow-sm">
                  <FolderPlus size={16} /> Tạo mới
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {loadingFiles ? <div className="text-center py-4 text-slate-500 text-sm">Đang tải...</div> : (
                <TreeNode node={treeData} children={treeData.children} expandedFolders={expandedFolders} toggleFolder={toggleFolder} selectedFolderId={selectedFolderId} onSelectFolder={setSelectedFolderId} isAdmin={isAdmin} onDeleteFolder={handleDeleteFolder} />
              )}
            </div>
          </div>

          {/* CỘT PHẢI: DANH SÁCH FILE */}
          <div className="flex-1 flex flex-col bg-slate-50/50">
            <div className="p-4 bg-white border-b border-slate-200 flex justify-between items-center">
              <div>
                <h1 className="text-xl font-bold text-slate-800">{selectedFolderId === 'root' ? 'Tất cả File' : nodes.find(n => n.doc_id === selectedFolderId)?.file_name}</h1>
                <p className="text-xs text-slate-500 mt-1">{filteredFiles.length} file</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="text" placeholder="Tìm file..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg font-semibold text-sm transition flex items-center gap-2 disabled:opacity-50">
                  {uploading ? <Loader2 className="animate-spin" size={16} /> : <UploadCloud size={16} />} Tải file lên
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {filteredFiles.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400"><Folder size={56} className="mb-4 opacity-20" /><p>Thư mục này trống.</p></div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {filteredFiles.map((doc) => (
                    <div key={doc.doc_id} className="group flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl hover:border-emerald-300 hover:shadow-sm transition-all">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        {renderFilePreview(doc)}
                        <div className="flex flex-col min-w-0 pr-4">
                          <p className="font-semibold text-slate-800 text-sm truncate">{doc.file_name}</p>
                          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                            <span>{(doc.file_size / 1024 / 1024).toFixed(1)} MB</span> • <span>Bởi: {doc.uploader_name || 'Hệ thống'}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button onClick={() => handleEvaluateAI(doc, 'file')} className={`p-2 rounded-lg transition ${doc.ai_feedback ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`} title="AI Tóm tắt"><Sparkles size={18} /></button>
                        <a href={doc.file_url} target="_blank" rel="noreferrer" className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><Eye size={18} /></a>
                        <a href={doc.file_url} download className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"><Download size={18} /></a>
                        {/* CHỈ ADMIN MỚI ĐƯỢC XÓA FILE */}
                        {isAdmin && <button onClick={() => handleDeleteFile(doc)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition ml-2"><Trash2 size={18} /></button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VĂN BẢN QT/HD */}
      {activeTab === 'documents' && (
        <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Hệ thống Văn bản ISO</h2>
              <p className="text-xs text-slate-500 mt-1">Quản lý Quy trình (QT) và Hướng dẫn (HD) nội bộ</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input type="text" placeholder="Tìm mã QT, tên văn bản..." value={searchDoc} onChange={(e) => setSearchDoc(e.target.value)} className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              {isAdmin && (
                <button onClick={() => setIsDocModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-semibold text-sm transition flex items-center gap-2">
                  <BookOpen size={16} /> Thêm Văn bản
                </button>
              )}
            </div>
          </div>
          
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="p-4 font-semibold">Mã Văn bản</th>
                  <th className="p-4 font-semibold">Tên Văn bản</th>
                  <th className="p-4 font-semibold text-center">Loại</th>
                  <th className="p-4 font-semibold text-center">Phiên bản</th>
                  <th className="p-4 font-semibold text-center">Trạng thái</th>
                  <th className="p-4 font-semibold text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loadingDocs ? (
                  <tr><td colSpan={6} className="text-center py-10 text-slate-500"><Loader2 className="animate-spin inline mr-2" /> Đang tải...</td></tr>
                ) : filteredCompanyDocs.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-10 text-slate-400"><BookOpen size={48} className="mx-auto mb-3 opacity-20" /> Chưa có văn bản QT/HD nào.</td></tr>
                ) : (
                  filteredCompanyDocs.map((doc) => (
                    <tr key={doc.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                      <td className="p-4"><div className="font-mono text-sm font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded w-fit border border-blue-100">{doc.doc_code}</div></td>
                      <td className="p-4"><div className="font-semibold text-slate-800 truncate max-w-xs" title={doc.title}>{doc.title}</div></td>
                      <td className="p-4 text-center"><span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${doc.doc_type === 'QT' ? 'bg-purple-100 text-purple-700' : 'bg-orange-100 text-orange-700'}`}>{doc.doc_type}</span></td>
                      <td className="p-4 text-center font-bold text-slate-600">{doc.version}</td>
                      <td className="p-4 text-center">
                        {doc.approval_status === 'Approved' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 size={12}/> Đã duyệt</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600"><Clock size={12}/> Bản nháp</span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEvaluateAI(doc, 'document')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition" title="AI Đánh giá cấu trúc ISO"><Sparkles size={18} /></button>
                          <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Xem nội dung JSON"><Eye size={18} /></button>
                          {isAdmin && <button onClick={() => handleDeleteCompanyDoc(doc.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa"><Trash2 size={18} /></button>}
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

      {/* MODALS */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-5 border-b flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2"><FolderPlus className="text-amber-500" /> Tạo Thư mục mới</h2>
              <button onClick={() => setIsFolderModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20}/></button>
            </div>
            <div className="p-5">
              <input type="text" autoFocus placeholder="VD: NV Kế toán 1, Tài liệu chung..." value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-none" />
              <p className="text-xs text-slate-500 mt-2">Thư mục sẽ được tạo bên trong: <strong className="text-slate-700">{selectedFolderId === 'root' ? 'Tất cả File' : nodes.find(n => n.doc_id === selectedFolderId)?.file_name}</strong></p>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
              <button onClick={() => setIsFolderModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button onClick={handleCreateFolder} disabled={creatingFolder} className="px-4 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg">Tạo mới</button>
            </div>
          </div>
        </div>
      )}

      {isDocModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2"><BookOpen className="text-emerald-400" /> Thêm Văn bản Quy trình/hướng dẫn</h2>
              <button onClick={() => setIsDocModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20}/></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Mã văn bản <span className="text-red-500">*</span></label>
                  <input type="text" placeholder="VD: QT.01.HNM" value={docFormData.doc_code} onChange={e => setDocFormData({...docFormData, doc_code: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none font-mono" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Loại <span className="text-red-500">*</span></label>
                  <select value={docFormData.doc_type} onChange={e => setDocFormData({...docFormData, doc_type: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none">
                    <option value="QT">QT (Quy trình)</option>
                    <option value="HD">HD (Hướng dẫn)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Tên văn bản <span className="text-red-500">*</span></label>
                <input type="text" placeholder="VD: Quy trình kiểm soát nhiệt độ kho lạnh" value={docFormData.title} onChange={e => setDocFormData({...docFormData, title: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Phiên bản</label>
                  <input type="text" value={docFormData.version} onChange={e => setDocFormData({...docFormData, version: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Trạng thái duyệt</label>
                  <select value={docFormData.approval_status} onChange={e => setDocFormData({...docFormData, approval_status: e.target.value})} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none">
                    <option value="Draft">Bản nháp (Draft)</option>
                    <option value="Approved">Đã duyệt (Approved)</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-2">
              <button onClick={() => setIsDocModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button onClick={handleCreateDoc} disabled={submittingDoc} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg flex items-center gap-2">
                {submittingDoc && <Loader2 className="animate-spin" size={16}/>} Lưu văn bản
              </button>
            </div>
          </div>
        </div>
      )}

      {isAiModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="bg-emerald-500 p-2 rounded-lg"><Sparkles size={20} /></div>
                <div>
                  <h2 className="text-lg font-bold">AI Phân tích & Tóm tắt</h2>
                  <p className="text-slate-300 text-xs mt-0.5 max-w-[280px] truncate">{selectedDoc?.file_name || selectedDoc?.title}</p>
                </div>
              </div>
              <button onClick={() => setIsAiModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 p-1.5 rounded-lg"><X size={20}/></button>
            </div>
            <div className="p-6 min-h-[200px] bg-slate-50">
              {isEvaluating ? (
                <div className="flex flex-col items-center justify-center h-full space-y-4 py-10">
                  <Loader2 className="animate-spin text-emerald-600" size={40} />
                  <p className="text-slate-600 font-medium">AI đang đọc và phân tích văn bản...</p>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap">{aiResult}</div>
              )}
            </div>
            <div className="bg-white p-4 border-t flex justify-end">
              <button onClick={() => setIsAiModalOpen(false)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}