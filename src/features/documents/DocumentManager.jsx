import { useState } from 'react';
import { UploadCloud, FileText, FileSpreadsheet, Image as ImageIcon, File, Search, Download, Trash2, Eye } from 'lucide-react';

const mockFiles = [
  { id: '1', name: 'Bieu_mau_kiem_tra_ATTP_2026.docx', type: 'doc', size: '2.4 MB', date: '01/11/2026', uploader: 'Ban Quản lý' },
  { id: '2', name: 'Bang_quy_tac_xu_phat_nhan_vien.xlsx', type: 'xls', size: '1.1 MB', date: '30/10/2026', uploader: 'Phòng Nhân sự' },
  { id: '3', name: 'So_do_nha_bep_Ham_B1.pdf', type: 'pdf', size: '5.6 MB', date: '28/10/2026', uploader: 'Kỹ thuật' },
  { id: '4', name: 'Hinh_anh_mau_luu_thuc_pham_24h.jpg', type: 'img', size: '3.2 MB', date: '25/10/2026', uploader: 'Bếp trưởng' },
  { id: '5', name: 'Hop_dong_nguyen_lieu_thang_11.pdf', type: 'pdf', size: '8.1 MB', date: '24/10/2026', uploader: 'Thu mua' },
];

const getFileIcon = (type) => {
  switch (type) {
    case 'doc': return <FileText className="text-blue-600" size={24} />;
    case 'xls': return <FileSpreadsheet className="text-emerald-600" size={24} />;
    case 'pdf': return <File className="text-red-600" size={24} />;
    case 'img': return <ImageIcon className="text-purple-600" size={24} />;
    default: return <File className="text-slate-600" size={24} />;
  }
};

export default function DocumentManager() {
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Kho Tài liệu & Biểu mẫu</h1>
        <p className="text-sm text-slate-500 mt-1">Lưu trữ tập trung các file Word, Excel, PDF, Hình ảnh, Chứng từ...</p>
      </div>

      {/* VÙNG KÉO THẢ UPLOAD */}
      <div 
        className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center transition-all bg-white
          ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:border-emerald-400 hover:bg-slate-50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); alert('Đã nhận file! (Chức năng upload đang phát triển)'); }}
      >
        <div className="bg-emerald-100 p-4 rounded-full mb-4">
          <UploadCloud size={40} className="text-emerald-600" />
        </div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">Kéo thả file vào đây để tải lên</h3>
        <p className="text-slate-500 mb-6 text-sm">Hỗ trợ Word, Excel, PowerPoint, PDF, JPG, PNG, ZIP...</p>
        <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-sm transition">
          Hoặc Chọn file từ máy tính
        </button>
      </div>

      {/* DANH SÁCH TÀI LIỆU */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <h2 className="font-bold text-slate-800">Tất cả Tài liệu ({mockFiles.length})</h2>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input type="text" placeholder="Tìm tên file..." className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-slate-500 text-xs border-b">
              <tr>
                <th className="p-4">Tên Tài liệu</th>
                <th className="p-4 text-center">Dung lượng</th>
                <th className="p-4 text-center">Ngày tải lên</th>
                <th className="p-4">Người tải</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {mockFiles.map(file => (
                <tr key={file.id} className="border-b border-slate-100 hover:bg-slate-50 transition group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg">{getFileIcon(file.type)}</div>
                      <span className="font-bold text-slate-700">{file.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center text-slate-500 font-medium">{file.size}</td>
                  <td className="p-4 text-center text-slate-500">{file.date}</td>
                  <td className="p-4 text-slate-600 font-medium">{file.uploader}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition">
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Xem trước"><Eye size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg" title="Tải xuống"><Download size={18} /></button>
                      <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Xóa"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}