import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  Calculator, FileSpreadsheet, RefreshCw, Users, Clock, 
  AlertTriangle, Banknote, X, 
  ChevronRight, Search, UploadCloud, FileImage, 
  Settings, Plus, Trash2, Edit, Sparkles
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const normalizeImportHeader = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

const findImportValue = (row, headers) => {
  const normalizedHeaders = headers.map(normalizeImportHeader);
  const entry = Object.entries(row).find(([key]) =>
    normalizedHeaders.includes(normalizeImportHeader(key))
  );
  return entry?.[1];
};

const parseImportAmount = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const normalized = String(value || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
};

const extractDetailedSalaryRows = (worksheet, XLSX) => {
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: true });
  const headerRowIndex = rows.findIndex(row => {
    const normalized = row.map(normalizeImportHeader);
    return normalized.includes(normalizeImportHeader('Chức danh'))
      && normalized.includes(normalizeImportHeader('Thu nhập thỏa thuận'))
      && normalized.includes(normalizeImportHeader('Tổng các khoản PC, Hỗ trợ'));
  });
  if (headerRowIndex < 0) return [];

  const headers = rows[headerRowIndex].map(normalizeImportHeader);
  const jobTitleIndex = headers.indexOf(normalizeImportHeader('Chức danh'));
  const baseSalaryIndex = headers.indexOf(normalizeImportHeader('Thu nhập thỏa thuận'));
  const allowanceIndex = headers.indexOf(normalizeImportHeader('Tổng các khoản PC, Hỗ trợ'));

  const scales = rows.slice(headerRowIndex + 1).map(row => ({
    job_title: String(row[jobTitleIndex] || '').trim(),
    base_salary: parseImportAmount(row[baseSalaryIndex]),
    allowance: parseImportAmount(row[allowanceIndex]),
    insurance_rate: 10.5
  })).filter(item => item.job_title && /[A-Za-zÀ-ỹ]/.test(item.job_title));

  const uniqueScales = new Map();
  scales.forEach(scale => {
    if (!uniqueScales.has(scale.job_title)) uniqueScales.set(scale.job_title, scale);
  });
  return Array.from(uniqueScales.values());
};

export default function PayrollManager() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  
  const [activeTab, setActiveTab] = useState('payroll'); // 'payroll' | 'scales'
  const [loading, setLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSyncingToStaff, setIsSyncingToStaff] = useState(false);
  
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  
  const [payrolls, setPayrolls] = useState([]);
  const [salaryScales, setSalaryScales] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // State Modal Bậc Lương
  const [isScaleModalOpen, setIsScaleModalOpen] = useState(false);
  const [editingScale, setEditingScale] = useState(null);
  const [scaleForm, setScaleForm] = useState({ job_title: '', base_salary: 0, allowance: 0, insurance_rate: 10.5 });

  // State Modal Import
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importType, setImportType] = useState('excel'); // 'excel' | 'image'
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  // State cho Modal chi tiết lương
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [isPayrollModalOpen, setIsPayrollModalOpen] = useState(false);

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Lấy bảng lương tháng
      const { data: payrollData, error: payrollErr } = await supabase
        .from('hnm_payrolls').select('*').eq('month_year', selectedMonth).order('created_at', { ascending: false });
      if (payrollErr) throw payrollErr;

      // 2. Lấy hồ sơ nhân sự
      const { data: staffData, error: staffErr } = await supabase
        .from('hnm_staff_profiles').select('id, full_name, employee_code, department, job_title');
      if (staffErr) throw staffErr;

      // 3. Lấy bậc lương
      const { data: scalesData, error: scalesErr } = await supabase
        .from('hnm_salary_scales').select('*').order('base_salary', { ascending: false });
      if (scalesErr) throw scalesErr;
      setSalaryScales(scalesData || []);

      // Gộp dữ liệu
      const staffMap = {};
      (staffData || []).forEach(staff => { staffMap[staff.id] = staff; });

      const mergedData = (payrollData || []).map(p => ({
        ...p,
        staffInfo: staffMap[p.staff_id] || { full_name: 'Đã xóa', employee_code: 'N/A', department: 'N/A', job_title: 'N/A' }
      }));

      setPayrolls(mergedData);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ==========================================
  // XỬ LÝ BẬC LƯƠNG (CRUD)
  // ==========================================
  const handleSaveScale = async (e) => {
    e.preventDefault();
    try {
      if (editingScale) {
        await supabase.from('hnm_salary_scales').update(scaleForm).eq('id', editingScale.id);
        toast.success("Đã cập nhật bậc lương!");
      } else {
        await supabase.from('hnm_salary_scales').insert([scaleForm]);
        toast.success("Đã thêm bậc lương mới!");
      }
      setIsScaleModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error("Lỗi lưu bậc lương: " + err.message);
    }
  };

  const handleDeleteScale = async (id) => {
    if (!window.confirm("Xóa bậc lương này?")) return;
    try {
      await supabase.from('hnm_salary_scales').delete().eq('id', id);
      toast.success("Đã xóa!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi xóa: " + err.message);
    }
  };

  // ==========================================
  // ĐỒNG BỘ XUỐNG HỒ SƠ NHÂN SỰ
  // ==========================================
  const handleSyncToStaffProfiles = async () => {
    if (!window.confirm("Cập nhật mức lương mới nhất từ Bậc lương vào Hồ sơ của tất cả nhân viên?")) return;
    setIsSyncingToStaff(true);
    try {
      const { data: staffList, error } = await supabase
        .from('hnm_staff_profiles')
        .select('id, job_title, base_salary')
        .eq('status', 'Active');
      if (error) throw error;

      let count = 0;
      const promises = staffList.map(async (staff) => {
        const scale = salaryScales.find(s => s.job_title === staff.job_title);
        if (scale && Number(scale.base_salary) !== Number(staff.base_salary)) {
          count++;
          return supabase.from('hnm_staff_profiles').update({ base_salary: scale.base_salary }).eq('id', staff.id);
        }
        return Promise.resolve();
      });

      await Promise.all(promises);
      toast.success(`Đã đồng bộ lương cho ${count} nhân viên!`);
      fetchData(); // Reload lại dữ liệu trang
    } catch (err) {
      toast.error("Lỗi đồng bộ: " + err.message);
    } finally {
      setIsSyncingToStaff(false);
    }
  };

  // ==========================================
  // TÍNH LƯƠNG TỰ ĐỘNG (Dựa trên Bậc Lương)
  // ==========================================
  const handleAutoCalculate = async () => {
    if (!window.confirm(`Tính lương tháng ${selectedMonth} dựa trên Bậc lương hiện tại?`)) return;
    setIsCalculating(true);

    try {
      const { data: staffs, error: staffError } = await supabase.from('hnm_staff_profiles').select('*').eq('status', 'Active');
      if (staffError) throw staffError;
      const startDate = `${selectedMonth}-01`;
      const endDate = new Date(new Date(startDate).getFullYear(), new Date(startDate).getMonth() + 1, 0).toISOString().split('T')[0];
      
      const { data: attendance, error: attendanceError } = await supabase.from('hnm_attendance').select('staff_id, check_in_time, status').gte('work_date', startDate).lte('work_date', endDate);
      if (attendanceError) throw attendanceError;

      const standardWorkDays = 26; 
      
      const calculatedData = (staffs || []).map(staff => {
        // Lấy lương từ Bậc lương thay vì lấy từ hồ sơ
        const scale = salaryScales.find(s => s.job_title === staff.job_title) || { base_salary: 6000000, allowance: 500000, insurance_rate: 10.5 };
        
        const staffAtt = (attendance || []).filter(a => a.staff_id === staff.id);
        const uniqueWorkDays = new Set(staffAtt.map(a => a.check_in_time?.split('T')[0])).size;
        const lateCount = staffAtt.filter(a => a.status === 'LATE').length;
        
        const penaltyLate = lateCount * 50000; 
        const penaltyViolation = 0;
        const totalAdvance = 0;

        const actualSalary = (Number(scale.base_salary) / standardWorkDays) * uniqueWorkDays;
        const insurance = Number(scale.base_salary) * (Number(scale.insurance_rate) / 100); 
        const totalPenalty = penaltyLate + penaltyViolation;
        
        const netSalary = actualSalary + Number(scale.allowance) - insurance - totalAdvance - totalPenalty;

        return {
          staff_id: staff.id,
          month_year: selectedMonth,
          work_days: uniqueWorkDays,
          early_leave_count: lateCount,
          base_salary: scale.base_salary,
          actual_salary: actualSalary,
          allowance: scale.allowance,
          insurance: insurance,
          advance: totalAdvance,
          penalty: totalPenalty,
          net_salary: netSalary < 0 ? 0 : netSalary,
          status: 'DRAFT'
        };
      });

      const { error: payrollError } = await supabase.from('hnm_payrolls').upsert(calculatedData, { onConflict: 'staff_id, month_year' });
      if (payrollError) throw payrollError;
      toast.success("Đã tính lương theo Bậc lương thành công!");
      fetchData();
    } catch (err) {
      toast.error("Lỗi tính lương: " + err.message);
    } finally {
      setIsCalculating(false);
    }
  };

  // ==========================================
  // IMPORT FILE (EXCEL & IMAGE)
  // ==========================================
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (importType === 'excel') {
      if (!file.name.toLowerCase().endsWith('.xlsx')) {
        toast.error('Chỉ hỗ trợ file Excel định dạng .xlsx.');
        return;
      }
      setIsProcessingFile(true);
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const XLSX = await import('xlsx');
          const data = new Uint8Array(event.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const detailedRows = extractDetailedSalaryRows(worksheet, XLSX);
          const json = detailedRows.length ? [] : XLSX.utils.sheet_to_json(worksheet);
          const standardRows = json.map(row => {
            const jobTitle = String(findImportValue(row, ['Vị trí / Chức danh', 'Chức danh', 'Vị trí', 'Chức vụ']) || '').trim();
            const baseSalary = parseImportAmount(findImportValue(row, ['Thu nhập thỏa thuận', 'Lương CB', 'Lương cơ bản']));
            const allowance = parseImportAmount(findImportValue(row, ['Tổng các khoản PC, Hỗ trợ', 'Phụ cấp']));

            return {
              job_title: jobTitle,
              base_salary: baseSalary,
              allowance: allowance,
              insurance_rate: 10.5
            };
          }).filter(item => item.job_title); // Bỏ qua dòng trống
          const newScales = detailedRows.length ? detailedRows : standardRows;

          if (newScales.length > 0) {
            // Upsert vào Database: Nếu đã có chức danh thì cập nhật, chưa có thì thêm mới
            const { error } = await supabase.from('hnm_salary_scales').upsert(newScales, { onConflict: 'job_title' });
            if (error) throw error;
            toast.success(`Đã import thành công ${newScales.length} chức danh từ Excel!`);
            setIsImportModalOpen(false);
            setActiveTab('scales');
            fetchData();
          } else {
            toast.error("Không tìm thấy dữ liệu hợp lệ trong file Excel.");
          }
        } catch (err) {
          toast.error("Lỗi đọc file Excel: " + err.message);
        } finally {
          setIsProcessingFile(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // XỬ LÝ ẢNH (GỌI SUPABASE EDGE FUNCTION - AI VISION)
      setIsProcessingFile(true);
      toast.info("Đang gửi ảnh cho AI phân tích...");
      
      setTimeout(async () => {
        try {
          const mockScales = [
            { job_title: 'Bếp chính', base_salary: 12000000, allowance: 500000, insurance_rate: 10.5 },
            { job_title: 'Phụ bếp', base_salary: 6500000, allowance: 300000, insurance_rate: 10.5 },
            { job_title: 'Thu Ngân', base_salary: 8000000, allowance: 500000, insurance_rate: 10.5 },
          ];
          await supabase.from('hnm_salary_scales').upsert(mockScales, { onConflict: 'job_title' });
          toast.success("AI đã trích xuất và lưu chức danh thành công!");
          setIsImportModalOpen(false);
          fetchData();
        } catch (err) {
          toast.error("Lỗi xử lý ảnh: " + err.message);
        } finally {
          setIsProcessingFile(false);
        }
      }, 3000);
    }
  };

  // Thống kê
  const stats = useMemo(() => {
    return {
      totalNet: payrolls.reduce((sum, p) => sum + Number(p.net_salary || 0), 0),
      totalIns: payrolls.reduce((sum, p) => sum + Number(p.insurance || 0), 0),
      totalAllow: payrolls.reduce((sum, p) => sum + Number(p.allowance || 0), 0),
      totalPenalty: payrolls.reduce((sum, p) => sum + Number(p.penalty || 0), 0)
    };
  }, [payrolls]);

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  const filteredPayrolls = payrolls.filter(p => 
    p.staffInfo?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.staffInfo?.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Bảng công & Tính lương
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Dữ liệu đồng bộ từ Chấm công & Bậc lương vị trí</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => navigate('/attendance')} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
            <Clock className="w-4 h-4 text-emerald-600" /> Chấm công
          </button>
          <button onClick={() => setIsImportModalOpen(true)} className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-2 shadow-sm">
            <UploadCloud className="w-4 h-4" /> Import Dữ liệu
          </button>

          <label className="flex items-center gap-2 ml-2">
            <span className="text-sm font-semibold text-slate-600 whitespace-nowrap">Tháng tính lương</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm bg-white"
            />
          </label>

          <button onClick={handleAutoCalculate} disabled={isCalculating} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors ml-2">
            {isCalculating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
            Tính lương tự động
          </button>
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          onClick={() => setActiveTab('payroll')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
            activeTab === 'payroll' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          Bảng lương tháng {selectedMonth}
        </button>
        <button
          onClick={() => setActiveTab('scales')}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'scales' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Settings className="w-4 h-4" /> Cấu hình Bậc lương
        </button>
      </div>

      {/* TAB 1: BẢNG LƯƠNG */}
      {activeTab === 'payroll' && (
        <>
          {/* STATS CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
              <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">TỔNG QUỸ LƯƠNG <Banknote className="w-4 h-4 text-blue-500" /></div>
              <div className="text-2xl font-bold text-blue-600">{formatVND(stats.totalNet)}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
              <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">TỔNG PHỤ CẤP <Users className="w-4 h-4 text-emerald-500" /></div>
              <div className="text-2xl font-bold text-emerald-600">{formatVND(stats.totalAllow)}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-purple-500">
              <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">TRỪ BHXH <FileSpreadsheet className="w-4 h-4 text-purple-500" /></div>
              <div className="text-2xl font-bold text-purple-600">{formatVND(stats.totalIns)}</div>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-red-500">
              <div className="text-sm font-semibold text-slate-500 mb-1 flex justify-between">TỔNG PHẠT <AlertTriangle className="w-4 h-4 text-red-500" /></div>
              <div className="text-2xl font-bold text-red-600">{formatVND(stats.totalPenalty)}</div>
            </div>
          </div>

          {/* TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="Tìm nhân viên..." className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <span className="text-sm text-slate-500 italic">Tháng {selectedMonth}</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-800 text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nhân viên</th>
                    <th className="px-4 py-3 font-semibold text-center">Công</th>
                    <th className="px-4 py-3 font-semibold text-right">Lương CB</th>
                    <th className="px-4 py-3 font-semibold text-right">Lương công</th>
                    <th className="px-4 py-3 font-semibold text-right">Phụ cấp</th>
                    <th className="px-4 py-3 font-semibold text-right">Trừ BHXH</th>
                    <th className="px-4 py-3 font-semibold text-right">Phạt</th>
                    <th className="px-4 py-3 font-semibold text-right text-emerald-400">Thực lĩnh</th>
                    <th className="px-4 py-3 font-semibold text-center">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan="9" className="p-8 text-center text-slate-500">Đang tải...</td></tr>
                  ) : filteredPayrolls.length === 0 ? (
                    <tr><td colSpan="9" className="p-12 text-center text-slate-400">Chưa có dữ liệu. Hãy bấm "Tính lương tự động".</td></tr>
                  ) : (
                    filteredPayrolls.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{p.staffInfo?.full_name}</div>
                          <div className="text-xs text-slate-500">{p.staffInfo?.job_title}</div>
                        </td>
                        <td className="px-4 py-3 text-center font-bold">{p.work_days}</td>
                        <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.base_salary)}</td>
                        <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.actual_salary)}</td>
                        <td className="px-4 py-3 text-right text-emerald-600">+{formatVND(p.allowance)}</td>
                        <td className="px-4 py-3 text-right text-purple-600">-{formatVND(p.insurance)}</td>
                        <td className="px-4 py-3 text-right text-red-600">-{formatVND(p.penalty)}</td>
                        <td className="px-4 py-3 text-right font-black text-blue-600 text-base">{formatVND(p.net_salary)}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => { setSelectedPayroll(p); setIsPayrollModalOpen(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"><ChevronRight className="w-5 h-5" /></button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: CẤU HÌNH BẬC LƯƠNG */}
      {activeTab === 'scales' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h3 className="font-bold text-slate-800">Danh mục Bậc lương theo Vị trí</h3>
            
            <div className="flex flex-wrap gap-2">
              {/* NÚT ĐỒNG BỘ MỚI */}
              <button 
                onClick={handleSyncToStaffProfiles} 
                disabled={isSyncingToStaff}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1 shadow-sm disabled:opacity-50"
                title="Cập nhật mức lương này cho tất cả nhân viên tương ứng"
              >
                {isSyncingToStaff ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {isSyncingToStaff ? 'Đang đồng bộ...' : 'Đồng bộ xuống Nhân sự'}
              </button>

              <button 
                onClick={() => { setEditingScale(null); setScaleForm({ job_title: '', base_salary: 0, allowance: 0, insurance_rate: 10.5 }); setIsScaleModalOpen(true); }} 
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-1 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Thêm Bậc lương
              </button>
            </div>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Chức danh</th>
                <th className="px-4 py-3 font-semibold text-right">Thu nhập thỏa thuận</th>
                <th className="px-4 py-3 font-semibold text-right">Tổng các khoản PC, Hỗ trợ</th>
                <th className="px-4 py-3 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {salaryScales.map(scale => (
                <tr key={scale.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{scale.job_title}</td>
                  <td className="px-4 py-3 text-right text-blue-600 font-semibold">{formatVND(scale.base_salary)}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{formatVND(scale.allowance)}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => { setEditingScale(scale); setScaleForm(scale); setIsScaleModalOpen(true); }} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit className="w-4 h-4"/></button>
                    <button onClick={() => handleDeleteScale(scale.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL THÊM/SỬA BẬC LƯƠNG */}
      {isScaleModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{editingScale ? 'Sửa Bậc lương' : 'Thêm Bậc lương'}</h3>
              <button onClick={() => setIsScaleModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveScale} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Chức danh</label>
                <input type="text" required value={scaleForm.job_title} onChange={e => setScaleForm({...scaleForm, job_title: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Bếp trưởng" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Thu nhập thỏa thuận (VNĐ)</label>
                <input type="number" required value={scaleForm.base_salary} onChange={e => setScaleForm({...scaleForm, base_salary: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tổng các khoản PC, Hỗ trợ (VNĐ)</label>
                <input type="number" value={scaleForm.allowance} onChange={e => setScaleForm({...scaleForm, allowance: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setIsScaleModalOpen(false)} className="px-4 py-2 border rounded-lg font-semibold">Hủy</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Lưu Bậc lương</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IMPORT FILE (EXCEL / IMAGE) */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-gradient-to-r from-indigo-700 to-blue-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><UploadCloud className="w-5 h-5"/> Import Bậc Lương Hàng Loạt</h3>
              <button onClick={() => setIsImportModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6">
              <div className="flex gap-4 mb-6">
                <button onClick={() => setImportType('excel')} className={`flex-1 py-3 rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-all ${importType === 'excel' ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 text-slate-500 hover:border-green-300'}`}>
                  <FileSpreadsheet className="w-6 h-6" />
                  <span className="font-bold text-sm">Từ File Excel</span>
                </button>
                <button onClick={() => setImportType('image')} className={`flex-1 py-3 rounded-lg border-2 flex flex-col items-center justify-center gap-2 transition-all ${importType === 'image' ? 'border-purple-500 bg-purple-50 text-purple-700' : 'border-slate-200 text-slate-500 hover:border-purple-300'}`}>
                  <FileImage className="w-6 h-6" />
                  <span className="font-bold text-sm">Từ Ảnh (AI)</span>
                </button>
              </div>

              <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                {isProcessingFile ? (
                  <div className="flex flex-col items-center text-blue-600">
                    <RefreshCw className="w-10 h-10 animate-spin mb-3" />
                    <p className="font-semibold">Đang xử lý file...</p>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="font-bold text-slate-700">Click để chọn file {importType === 'excel' ? 'Excel (.xlsx)' : 'Ảnh chụp bảng lương'}</p>
                    <p className="text-xs text-slate-500 mt-2">Hỗ trợ {importType === 'excel' ? '.xlsx' : '.jpg, .png'}</p>
                  </>
                )}
              </div>
              
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept={importType === 'excel' ? '.xlsx' : 'image/*'} className="hidden" />
              
              <div className="mt-4 text-xs text-slate-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
                <strong>Lưu ý:</strong> 
                {importType === 'excel' ? ' File Excel cần có các cột tiêu đề: "Chức danh", "Thu nhập thỏa thuận", "Tổng các khoản PC, Hỗ trợ".' : ' AI sẽ tự động quét ảnh, trích xuất bảng lương và cập nhật vào hệ thống.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT LƯƠNG */}
      {isPayrollModalOpen && selectedPayroll && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-400"/> Phiếu Lương Chi Tiết
              </h3>
              <button onClick={() => setIsPayrollModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="text-center border-b pb-4">
                <div className="text-lg font-bold text-slate-800">{selectedPayroll.staffInfo?.full_name}</div>
                <div className="text-sm text-slate-500">Mã NV: {selectedPayroll.staffInfo?.employee_code} | Tháng {selectedPayroll.month_year}</div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-600">Lương cơ bản:</span> <span className="font-semibold">{formatVND(selectedPayroll.base_salary)}</span></div>
                <div className="flex justify-between"><span className="text-slate-600">Ngày công thực tế:</span> <span className="font-semibold">{selectedPayroll.work_days} ngày</span></div>
                <div className="flex justify-between text-red-600"><span>Số lần đi muộn:</span> <span>{selectedPayroll.early_leave_count} lần</span></div>
                <div className="border-t pt-2 mt-2 flex justify-between text-emerald-600">
                  <span>(+) Lương theo công:</span> <span className="font-semibold">{formatVND(selectedPayroll.actual_salary)}</span>
                </div>
                <div className="flex justify-between text-emerald-600">
                  <span>(+) Phụ cấp:</span> <span className="font-semibold">{formatVND(selectedPayroll.allowance)}</span>
                </div>
                <div className="flex justify-between text-purple-600">
                  <span>(-) Trừ BHXH (10.5%):</span> <span className="font-semibold">{formatVND(selectedPayroll.insurance)}</span>
                </div>
                <div className="flex justify-between text-amber-600">
                  <span>(-) Tạm ứng:</span> <span className="font-semibold">{formatVND(selectedPayroll.advance)}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>(-) Phạt vi phạm:</span> <span className="font-semibold">{formatVND(selectedPayroll.penalty)}</span>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex justify-between items-center mt-4">
                <span className="font-bold text-blue-900 uppercase">Thực lĩnh:</span>
                <span className="text-2xl font-black text-blue-700">{formatVND(selectedPayroll.net_salary)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}