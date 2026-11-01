import { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, Search, Plus, Camera } from 'lucide-react';

const mockViolations = [
  { id: '1', employee: 'Trần Văn B', role: 'Đầu bếp chính', area: 'Hầm B1 - Kho thịt', errorType: 'Mất tem mác thực phẩm sống', rule: 'Quy tắc 01: 100% thực phẩm tươi sống phải có tem ngày nhập, ngày hết hạn.', penalty: 100000, time: '08:30', status: 'Đã xử lý' },
  { id: '2', employee: 'Lê Thị C', role: 'Thu ngân', area: 'Quầy Ẩm thực T2', errorType: 'Khu vực bán hàng bẩn, rác chưa đổ', rule: 'Quy tắc 05: Mặt bàn, khu vực quầy phải sạch sẽ, rác đổ cuối mỗi ca.', penalty: 50000, time: '11:45', status: 'Chờ xác nhận' },
  { id: '3', employee: 'Phạm Văn D', role: 'Tạp vụ', area: 'Kho khô', errorType: 'Sắp xếp hàng hóa lộn xộn', rule: 'Quy tắc 08: Hàng hóa phải xếp ngay ngắn, nguyên tắc FIFO (Nhập trước xuất trước).', penalty: 0, time: '14:15', status: 'Nhắc nhở' },
];

export default function InspectionAndPenalty() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-red-500" /> Nhật ký Kiểm tra & Xử phạt
          </h1>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận vi phạm vệ sinh, tem mác thực phẩm, tác phong của nhân viên trong ca.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Lập Biên bản mới
        </button>
      </div>

      {/* 3 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng số vi phạm hôm nay</p>
          <p className="text-3xl font-black text-slate-800">3 <span className="text-sm font-medium text-slate-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-amber-200 bg-amber-50">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Camera size={14}/> Lỗi Hình ảnh / Tem mác</p>
          <p className="text-3xl font-black text-amber-600">2 <span className="text-sm font-medium text-amber-500">vụ</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><AlertTriangle size={14}/> Tổng tiền phạt dự kiến</p>
          <p className="text-3xl font-black text-red-600">150.000 đ</p>
        </div>
      </div>

      {/* BẢNG DANH SÁCH VI PHẠM */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Nhân viên / Khu vực</th>
                <th className="p-4 w-48">Lỗi vi phạm</th>
                <th className="p-4 w-72">Căn cứ theo Quy tắc</th>
                <th className="p-4 text-center">Giờ ghi nhận</th>
                <th className="p-4 text-right">Mức phạt</th>
                <th className="p-4 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {mockViolations.map(v => (
                <tr key={v.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{v.employee} <span className="text-xs font-normal text-slate-500">({v.role})</span></div>
                    <div className="text-xs text-blue-600 font-medium mt-1">{v.area}</div>
                  </td>
                  <td className="p-4 font-semibold text-red-600">{v.errorType}</td>
                  <td className="p-4 text-xs text-slate-500 italic bg-slate-50/50">{v.rule}</td>
                  <td className="p-4 text-center font-bold text-slate-700">{v.time}</td>
                  <td className="p-4 text-right font-black text-red-600">
                    {v.penalty > 0 ? `-${v.penalty.toLocaleString()} đ` : 'Nhắc nhở'}
                  </td>
                  <td className="p-4 text-center">
                    {v.status === 'Đã xử lý' ? <span className="text-emerald-600 text-xs font-bold">● Đã xử lý</span> :
                     v.status === 'Chờ xác nhận' ? <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span> :
                     <span className="text-slate-500 text-xs font-bold">● Nhắc nhở</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LẬP BIÊN BẢN */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Lập Biên bản Vi phạm</h2>
                <p className="text-slate-300 text-sm mt-1">Ghi nhận lỗi và áp dụng mức phạt theo quy định</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Nhân viên vi phạm</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Trần Văn B (Đầu bếp)</option>
                    <option>Lê Thị C (Thu ngân)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khu vực xảy ra</label>
                  <select className="w-full border border-slate-300 rounded-lg p-2.5">
                    <option>Hầm B1 - Kho thịt</option>
                    <option>Hầm B1 - Khu sơ chế</option>
                    <option>Quầy Ẩm thực Tầng 2</option>
                    <option>Quầy Cơm Tầng 4</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Lỗi vi phạm (Theo bảng quy tắc)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold text-red-600">
                  <option>Mất tem mác thực phẩm sống (Phạt 100.000đ)</option>
                  <option>Khu vực bán hàng bẩn (Phạt 50.000đ)</option>
                  <option>Không đội mũ, đeo khẩu trang (Phạt 50.000đ)</option>
                  <option>Sắp xếp kho lộn xộn (Nhắc nhở)</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Hình ảnh bằng chứng (Tùy chọn)</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-500 bg-slate-50 hover:bg-slate-100 transition cursor-pointer">
                  <Camera size={32} className="mb-2" />
                  <span className="text-sm font-semibold">Bấm để tải ảnh lên hoặc Kéo thả ảnh</span>
                  <span className="text-xs mt-1">Hỗ trợ JPG, PNG (Tối đa 5MB)</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú thêm của Quản lý</label>
                <textarea rows="2" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Đã nhắc nhở và yêu cầu dán lại tem ngay lập tức..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-red-600 rounded-lg">Lưu Biên bản</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}