import { useState } from 'react';
import { 
  HeartPulse, Syringe, AlertTriangle, CheckCircle2, 
  Printer, Plus, X, Search, Filter, Stethoscope 
} from 'lucide-react';

const mockPatients = [
  { 
    id: 'BN-001', name: 'Nguyễn Văn A', bed: 'Giường 12 - Khoa ICU', doctor: 'BS. Trần Văn B', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây. Hoàn toàn không nêm muối. Nhiệt độ ấm 38 độ C.',
    instruction: '300ml nạp sẵn 5 xilanh 60ml. Bơm chậm 15 phút/cữ.', 
    time: '11:30', status: 'COOKING' 
  },
  { 
    id: 'BN-002', name: 'Lê Thị C', bed: 'Giường 05 - Tim mạch', doctor: 'BS. Phạm D', 
    dietType: 'LOW_SALT', dietLabel: 'Nhạt <1.5g muối', 
    formula: 'Cơm trắng, thịt gà luộc xé phay, canh bí đao. Gia vị nêm nhạt.',
    instruction: 'Tổng muối cả ngày <1.5g. Không dùng nước mắm.', 
    time: '11:45', status: 'DELIVERED' 
  },
  { 
    id: 'BN-003', name: 'Trần Văn E', bed: 'Giường 22 - Nội thận', doctor: 'BS. Nguyễn F', 
    dietType: 'RENAL', dietLabel: 'Kiêng Đạm/Kali', 
    formula: 'Cháo trắng loãng, thịt bò băm nhuyễn. Hạn chế rau xanh lá.',
    instruction: 'Giảm đạm < 0.6g/kg/ngày. Hạn chế Kali.', 
    time: '11:30', status: 'PENDING' 
  },
  { 
    id: 'BN-004', name: 'Hoàng Thị G', bed: 'Giường 08 - Hồi sức', doctor: 'BS. Lê H', 
    dietType: 'TUBE_FEEDING', dietLabel: 'Bơm xông Xilanh', 
    formula: 'Sữa dinh dưỡng y tế pha sẵn theo chuẩn, không qua chế biến.',
    instruction: '500ml/cữ x 3 cữ. Bơm qua ống thông dạ dày.', 
    time: '14:00', status: 'PENDING' 
  }
];

const getDietBadge = (type) => {
  switch(type) {
    case 'TUBE_FEEDING': return <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><Syringe size={12}/> Bơm xông Xilanh</span>;
    case 'LOW_SALT': return <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1"><AlertTriangle size={12}/> Nhạt &lt;1.5g muối</span>;
    case 'RENAL': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Kiêng Đạm/Kali</span>;
    default: return <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold">Chế độ khác</span>;
  }
};

const getStatusBadge = (status) => {
  switch(status) {
    case 'PENDING': return <span className="text-amber-600 text-xs font-bold">● Chờ xác nhận</span>;
    case 'COOKING': return <span className="text-blue-600 text-xs font-bold animate-pulse">● Bếp B1 đang nấu</span>;
    case 'DELIVERED': return <span className="text-emerald-600 text-xs font-bold">● Đã giao Khoa</span>;
    default: return null;
  }
};

export default function ClinicalMealsPage() {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredPatients = activeFilter === 'ALL' 
    ? mockPatients 
    : mockPatients.filter(p => p.dietType === activeFilter);

  const tubeFeedings = mockPatients.filter(p => p.dietType === 'TUBE_FEEDING').length;
  const delivered = mockPatients.filter(p => p.status === 'DELIVERED').length;

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <HeartPulse className="text-red-500" /> Suất ăn Bệnh lý (Clinical Nutrition)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Quản lý Y lệnh dinh dưỡng đặc thù từ Bác sĩ chuyển xuống Bếp Hầm B1</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
          <Plus size={18} /> Tạo Y lệnh mới
        </button>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng suất hôm nay</p>
          <p className="text-3xl font-black text-slate-800">24 <span className="text-sm font-medium text-slate-500">suất</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-200 bg-red-50">
          <p className="text-xs font-semibold text-red-600 mb-1 uppercase tracking-wide flex items-center gap-1"><Syringe size={14}/> Ca Bơm xông Xilanh</p>
          <p className="text-3xl font-black text-red-600">{tubeFeedings} <span className="text-sm font-medium text-red-500">ca nặng</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Chế độ Muối/Đường đặc biệt</p>
          <p className="text-3xl font-black text-amber-500">8 <span className="text-sm font-medium text-slate-500">ca</span></p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Đã bàn giao lên Khoa</p>
          <p className="text-3xl font-black text-emerald-600">{delivered} <span className="text-sm font-medium text-slate-500">/ 24</span></p>
        </div>
      </div>

      {/* BỘ LỌC */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'ALL', label: 'Tất cả' },
          { id: 'TUBE_FEEDING', label: 'Bơm xông Xilanh' },
          { id: 'LOW_SALT', label: 'Ăn nhạt (<2g muối)' },
          { id: 'RENAL', label: 'Tiểu đường/Thận' },
        ].map(f => (
          <button 
            key={f.id} 
            onClick={() => setActiveFilter(f.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${activeFilter === f.id ? 'bg-slate-800 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* BẢNG DANH SÁCH Y LỆNH */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-normal">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b">
              <tr>
                <th className="p-4 w-48">Bệnh nhân & Giường/Khoa</th>
                <th className="p-4 w-40">Bác sĩ hướng dẫn</th>
                <th className="p-4 w-40">Loại chế độ</th>
                <th className="p-4 w-72">Công thức & Chỉ dẫn của BS cho Bếp B1</th>
                <th className="p-4 text-center">Giờ giao</th>
                <th className="p-4 text-center">Trạng thái</th>
                <th className="p-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map(p => (
                <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-4">
                    <div className="font-bold text-slate-800">{p.name}</div>
                    <div className="text-xs text-blue-600 font-medium mt-0.5">{p.bed}</div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{p.doctor}</td>
                  <td className="p-4">{getDietBadge(p.dietType)}</td>
                  <td className="p-4 text-xs text-slate-600">
                    <p className="mb-1"><span className="font-semibold text-slate-800">Công thức:</span> {p.formula}</p>
                    <p className="text-amber-600 font-semibold bg-amber-50 p-1.5 rounded border border-amber-100">Lưu ý: {p.instruction}</p>
                  </td>
                  <td className="p-4 text-center font-bold text-slate-800">{p.time}</td>
                  <td className="p-4 text-center">{getStatusBadge(p.status)}</td>
                  <td className="p-4 text-center">
                    <button className="bg-slate-800 hover:bg-slate-900 text-white p-2 rounded-lg transition flex items-center justify-center mx-auto mb-2" title="In tem dán">
                      <Printer size={16} />
                    </button>
                    <span className="text-[10px] text-slate-500 font-semibold block">In Tem</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO Y LỆNH MỚI */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Tạo Y lệnh Dinh dưỡng mới</h2>
                <p className="text-slate-300 text-sm mt-1">Chuyển trực tiếp xuống màn hình Bếp Hầm B1</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Tên Bệnh nhân</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Nguyễn Văn A" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Khoa / Số giường</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: Khoa ICU - Giường 12" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Loại chế độ ăn (Y lệnh)</label>
                <select className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold">
                  <option>Bơm xông bằng Xilanh (Tube feeding)</option>
                  <option>Chế độ Ăn nhạt (Hạn chế muối)</option>
                  <option>Chế độ Tiểu đường / Thận (Kiêng đạm/đường)</option>
                  <option>Chế độ lỏng / Súp xay nhuyễn</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Liều muối/ngày</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: <1.5g" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Thể tích bơm (ml)</label>
                  <input type="text" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 250ml" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Số cữ / Ngày</label>
                  <input type="number" className="w-full border border-slate-300 rounded-lg p-2.5" placeholder="VD: 4" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Ghi chú đặc biệt của Bác sĩ / Dặn dò Bếp B1</label>
                <textarea rows="3" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm" placeholder="VD: Súp thịt nạc + bí đỏ xay nhuyễn lọc qua rây, không nêm muối..."></textarea>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Hủy</button>
              <button className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition shadow-sm">Lưu & Chuyển xuống Bếp</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}