import { useState, useEffect } from 'react';
import { 
  Wallet, ShieldCheck, Utensils, Search, FileSpreadsheet, 
  Lock, Eye, X, Calculator, TrendingUp 
} from 'lucide-react';

// ==========================================
// HÀM TIỆN ÍCH
// ==========================================
const formatVND = (amount: number) => {
  if (!amount || amount === 0) return <span className="text-slate-400">—</span>;
  return <span>{Math.round(amount).toLocaleString('vi-VN')} đ</span>;
};

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'KITCHEN_MANAGER': return <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Quản lý chung</span>;
    case 'HEAD_CHEF': return <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Bếp trưởng</span>;
    case 'CHEF': return <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Đầu bếp chính</span>;
    case 'SERVER_CASHIER': return <span className="bg-teal-100 text-teal-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Thu ngân & PV</span>;
    case 'CLEANER_WASHER': return <span className="bg-slate-200 text-slate-700 px-2 py-1 rounded-md text-[11px] font-bold whitespace-nowrap">Tạp vụ & Rửa</span>;
    default: return <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-[11px] font-bold">{role}</span>;
  }
};

// ==========================================
// MOCK DATA (Sẽ thay bằng API gọi Supabase sau)
// ==========================================
const initialMockData = [
  { id: '1', name: 'Nguyễn Văn A', role: 'KITCHEN_MANAGER', baseSalary: 15000000, insuranceSalary: 6000000, workdays: 26, earlyShifts: 4, otHours: 0, advance: 0, isInsuranceEnabled: true },
  { id: '2', name: 'Trần Thị B', role: 'HEAD_CHEF', baseSalary: 12000000, insuranceSalary: 5000000, workdays: 24, earlyShifts: 10, otHours: 5, advance: 1000000, isInsuranceEnabled: true },
  { id: '3', name: 'Lê Văn C', role: 'CHEF', baseSalary: 8000000, insuranceSalary: 4500000, workdays: 26, earlyShifts: 0, otHours: 10, advance: 0, isInsuranceEnabled: true },
  { id: '4', name: 'Phạm Thị D', role: 'SERVER_CASHIER', baseSalary: 6000000, insuranceSalary: 4500000, workdays: 2, earlyShifts: 1, otHours: 0, advance: 0, isInsuranceEnabled: false }, // Nhân viên mới, 2 công, tắt BH
  { id: '5', name: 'Hoàng Văn E', role: 'CLEANER_WASHER', baseSalary: 5000000, insuranceSalary: 4500000, workdays: 0, earlyShifts: 0, otHours: 0, advance: 0, isInsuranceEnabled: true },
];

export default function PayrollManager() {
  const [payrollData, setPayrollData] = useState<any[]>(initialMockData);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<any>(null);

  // Hàm tính toán toàn bộ dữ liệu
  const processedData = payrollData.map(emp => {
    // 1. Lương theo công (Chia 26 ngày công chuẩn)
    const luongTheoCong = Math.round((emp.baseSalary / 26) * emp.workdays);
    
    // 2. Phụ cấp (Cơm 30k/công + Sáng 15k/ca sớm + Tăng ca 50k/giờ)
    const tienAnCa = emp.workdays * 30000;
    const tienAnSang = emp.earlyShifts * 15000;
    const tienTangCa = emp.otHours * 50000;
    const tienPhuCap = tienAnCa + tienAnSang + tienTangCa;
    
    // 3. Trích BHXH (Chỉ trừ khi làm >= 14 công VÀ Kế toán bật checkbox)
    const trichBHXH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.105) : 0;
    const congTyDongBH = (emp.workdays >= 14 && emp.isInsuranceEnabled) ? Math.round(emp.insuranceSalary * 0.215) : 0;
    
    // 4. Thực lĩnh
    const thucLinh = luongTheoCong + tienPhuCap - trichBHXH - emp.advance;

    return {
      ...emp,
      luongTheoCong,
      tienAnCa,
      tienAnSang,
      tienTangCa,
      tienPhuCap,
      trichBHXH,
      congTyDongBH,
      thucLinh
    };
  });

  // Tính toán KPIs
  const totalFund = processedData.reduce((sum, item) => sum + item.thucLinh, 0);
  const totalInsuranceEmp = processedData.reduce((sum, item) => sum + item.trichBHXH, 0);
  const totalInsuranceComp = processedData.reduce((sum, item) => sum + item.congTyDongBH, 0);
  const totalMeal = processedData.reduce((sum, item) => sum + item.tienPhuCap, 0);

  // Cập nhật State khi Kế toán sửa trực tiếp trên bảng
  const handleUpdate = (id: string, field: string, value: any) => {
    setPayrollData(prev => prev.map(emp => emp.id === id ? { ...emp, [field]: value } : emp));
  };

  const filteredData = processedData.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Xuất Excel (CSV)
  const handleExportExcel = () => {
    const headers = ['Nhân viên', 'Chức vụ', 'Lương CB', 'Công', 'Ca sớm', 'Tăng ca', 'Lương công', 'Phụ cấp', 'BHXH trừ', 'Tạm ứng', 'Thực lĩnh'];
    const rows = filteredData.map(r => [
      r.name, r.role, r.baseSalary, r.workdays, r.earlyShifts, r.otHours, r.luongTheoCong, r.tienPhuCap, r.trichBHXH, r.advance, r.thucLinh
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BangLuong_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Bảng công & Tính lương</h1>
          <p className="text-sm text-slate-500">Quản lý lương, bảo hiểm và phúc lợi nhân sự</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button onClick={handleExportExcel} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg font-bold shadow-sm transition flex items-center gap-2 text-sm">
            <Lock size={18} /> Chốt bảng lương
          </button>
        </div>
      </div>

      {/* 4 THẺ KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Wallet size={16} className="text-emerald-500"/> Tổng quỹ lương thực lĩnh</p>
          <p className="text-2xl font-black text-slate-800">{formatVND(totalFund)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><ShieldCheck size={16} className="text-blue-500"/> BHXH NV đóng (10.5%)</p>
          <p className="text-2xl font-black text-blue-600">{formatVND(totalInsuranceEmp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><TrendingUp size={16} className="text-purple-500"/> BHXH C.ty đóng (21.5%)</p>
          <p className="text-2xl font-black text-purple-600">{formatVND(totalInsuranceComp)}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-2 uppercase tracking-wide"><Utensils size={16} className="text-orange-500"/> Phúc lợi ăn uống</p>
          <p className="text-2xl font-black text-orange-600">{formatVND(totalMeal)}</p>
        </div>
      </div>

      {/* BẢNG LƯƠNG */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" placeholder="Tìm nhân viên..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="p-3">Nhân viên</th>
                <th className="p-3 text-center">Công</th>
                <th className="p-3 text-center">Sáng sớm</th>
                <th className="p-3 text-right">Lương CB</th>
                <th className="p-3 text-right">Lương công</th>
                <th className="p-3 text-right text-orange-600">Phụ cấp</th>
                <th className="p-3 text-center">Đóng BH</th>
                <th className="p-3 text-right text-blue-600">Trừ BHXH</th>
                <th className="p-3 text-right text-purple-600">Tạm ứng</th>
                <th className="p-3 text-right text-slate-800">Thực lĩnh</th>
                <th className="p-3 text-center"></th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="p-3">
                    <div className="font-bold text-slate-800 text-sm mb-0.5">{row.name}</div>
                    <div>{getRoleBadge(row.role)}</div>
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.workdays} onChange={(e) => handleUpdate(row.id, 'workdays', Number(e.target.value))} className="w-14 text-center border rounded p-1 font-bold text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-center">
                    <input type="number" value={row.earlyShifts} onChange={(e) => handleUpdate(row.id, 'earlyShifts', Number(e.target.value))} className="w-14 text-center border rounded p-1 text-sm focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right text-slate-500 text-xs">{formatVND(row.baseSalary)}</td>
                  <td className="p-3 text-right font-semibold">{formatVND(row.luongTheoCong)}</td>
                  <td className="p-3 text-right text-orange-600 text-xs font-semibold">{formatVND(row.tienPhuCap)}</td>
                  <td className="p-3 text-center">
                    <input type="checkbox" checked={row.isInsuranceEnabled} onChange={(e) => handleUpdate(row.id, 'isInsuranceEnabled', e.target.checked)} className="w-4 h-4 accent-emerald-600 cursor-pointer" title="Bật/tắt đóng BHXH tháng này" />
                  </td>
                  <td className="p-3 text-right text-red-500 text-xs font-semibold">{row.trichBHXH > 0 ? `-${Math.round(row.trichBHXH).toLocaleString()} đ` : '—'}</td>
                  <td className="p-3 text-right">
                    <input type="number" value={row.advance} onChange={(e) => handleUpdate(row.id, 'advance', Number(e.target.value))} className="w-20 text-right border rounded p-1 text-xs text-purple-600 focus:ring-1 focus:ring-emerald-500" />
                  </td>
                  <td className="p-3 text-right font-black text-blue-700 bg-blue-50/30">{formatVND(row.thucLinh)}</td>
                  <td className="p-3 text-center">
                    <button onClick={() => { setSelectedEmp(row); setIsModalOpen(true); }} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Xem phiếu lương">
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL PHIẾU LƯƠNG (PAYSLIP) */}
      {isModalOpen && selectedEmp && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold">Phiếu Lương</h2>
                <p className="text-slate-300 text-sm mt-1">Kỳ lương: Tháng {selectedMonth.split('-')[1]}/{selectedMonth.split('-')[0]}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 p-1.5 rounded-lg transition"><X size={20}/></button>
            </div>
            
            <div className="p-6">
              <div className="text-center mb-6 pb-4 border-b border-dashed">
                <p className="font-bold text-lg">{selectedEmp.name}</p>
                <div className="mt-1">{getRoleBadge(selectedEmp.role)}</div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương cơ bản:</span>
                  <span className="font-semibold">{formatVND(selectedEmp.baseSalary)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Lương theo công ({selectedEmp.workdays}/26):</span>
                  <span className="font-semibold">{formatVND(selectedEmp.luongTheoCong)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn ca ({selectedEmp.workdays} công):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnCa)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phụ cấp ăn sáng ({selectedEmp.earlyShifts} ca):</span>
                  <span className="font-semibold text-emerald-600">+{formatVND(selectedEmp.tienAnSang)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Trích nộp BHXH (10.5%):</span>
                  <span className="font-semibold text-red-500">-{formatVND(selectedEmp.trichBHXH)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tạm ứng:</span>
                  <span className="font-semibold text-purple-600">-{formatVND(selectedEmp.advance)}</span>
                </div>
                
                <div className="pt-4 mt-2 border-t-2 border-slate-200 flex justify-between items-center">
                  <span className="font-bold text-slate-800 uppercase">Thực lĩnh:</span>
                  <span className="font-black text-xl text-blue-700">{formatVND(selectedEmp.thucLinh)}</span>
                </div>
              </div>
            </div>
            
            <div className="bg-slate-50 p-4 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition">Đóng</button>
              <button className="px-4 py-2 text-sm font-bold text-white bg-slate-800 rounded-lg hover:bg-slate-900 transition">In phiếu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}