// src/features/finance/PayrollManager.tsx (hoặc src/features/payroll/PayrollManager.tsx)
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Calculator, RefreshCw, Users, Clock, 
  AlertTriangle, Banknote, X, 
  ChevronRight, Search, UploadCloud, 
  Settings, Plus, Trash2, Edit
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
// 🟢 Đường dẫn lùi 3 cấp chuẩn xác từ thư mục features/<folder>/ về src/lib/supabase
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { parseSalaryScaleRows, salaryScaleHeaders } from './salaryScaleImport.mjs';
import { confirmAction } from '../../components/ui/ConfirmDialog';

export default function PayrollManager() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [activeTab, setActiveTab] = useState('payroll');
  const [loading, setLoading] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);
  
  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [salaryScales, setSalaryScales] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [isScaleModalOpen, setIsScaleModalOpen] = useState(false);
  const [editingScale, setEditingScale] = useState<any>(null);
  const [scaleForm, setScaleForm] = useState<any>({ job_title: '', base_salary: 0, allowance: 0, insurance_rate: 10.5 });

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importType, setImportType] = useState('excel');
  const [isProcessingFile, setIsProcessingFile] = useState(false);

  const [, setSelectedPayroll] = useState<any>(null);
  const [, setIsPayrollModalOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: payrollData, error: payrollErr } = await supabase
        .from('payrolls')
        .select(`
          *,
          employees (
            full_name,
            employee_code,
            departments!department_id (name)
          )
        `)
        .eq('month_year', selectedMonth)
        .order('created_at', { ascending: false });
        
      if (payrollErr) throw payrollErr;

      const { data: scalesData, error: scalesErr } = await supabase
        .from('hnm_salary_scales')
        .select('*')
        .order('base_salary', { ascending: false });
        
      if (!scalesErr) {
        setSalaryScales(scalesData || []);
      }

      const mergedData = (payrollData || []).map(p => ({
        ...p,
        staffInfo: {
          full_name: p.employees?.full_name || 'N/A',
          employee_code: p.employees?.employee_code || 'N/A',
          department: p.employees?.departments?.name || 'N/A',
          job_title: 'Nhân viên'
        },
        work_days: p.work_days || 0, 
        actual_salary: p.base_salary,
        allowance: 0, 
        insurance: 0,
        penalty: 0
      }));
      
      setPayrolls(mergedData);
    } catch (err: any) { 
      toast.error("Lỗi tải dữ liệu: " + err.message); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchData(); }, [selectedMonth]);

  const handleAutoCalculate = async () => {
    if (!(await confirmAction(`Hệ thống sẽ quét Chấm công và Phiếu OT để tính lương tháng ${selectedMonth}. Tiếp tục?`))) return;
    
    setIsCalculating(true);
    try {
      const { error } = await supabase.rpc('generate_monthly_payroll', { p_month_year: selectedMonth });
      if (error) throw error;
      
      toast.success("Đã tính xong lương và OT tự động!");
      fetchData(); 
    } catch (err: any) {
      toast.error("Lỗi tính lương: " + err.message);
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSaveScale = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingScale) {
        const { error } = await supabase.from('hnm_salary_scales').update(scaleForm).eq('id', editingScale.id).select('id').single();
        if (error) throw error;
        toast.success("Đã cập nhật bậc lương!");
      } else {
        const { error } = await supabase.from('hnm_salary_scales').insert([scaleForm]);
        if (error) throw error;
        toast.success("Đã thêm bậc lương mới!");
      }
      setIsScaleModalOpen(false);
      fetchData();
    } catch (err: any) { toast.error("Lỗi lưu bậc lương: " + err.message); }
  };

  const handleDeleteScale = async (id: string) => {
    if (!(await confirmAction("Xóa bậc lương này?"))) return;
    try { await supabase.from('hnm_salary_scales').delete().eq('id', id); toast.success("Đã xóa!"); fetchData(); }
    catch (err: any) { toast.error("Lỗi xóa: " + err.message); }
  };

  const downloadSalaryTemplate = async () => {
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([salaryScaleHeaders]), 'Bậc lương');
      XLSX.writeFile(workbook, 'Mau_bac_luong.xlsx');
    } catch (error: any) { toast.error('Không thể tải mẫu Excel: ' + error.message); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (importType === 'excel') {
      if (!file.name.toLowerCase().endsWith('.xlsx')) return toast.error('Chỉ hỗ trợ file .xlsx.');
      setIsProcessingFile(true);
      const reader = new FileReader();
      reader.onload = async (event: any) => {
        try {
          const XLSX = await import('xlsx');
          const data = new Uint8Array(event.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          if (!sheetName) throw new Error('Tệp không có trang tính.');
          const worksheet = workbook.Sheets[sheetName];
          const newScales = parseSalaryScaleRows(XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: true }));
          if (newScales.length > 0) {
            if (!(await confirmAction(`Tệp có ${newScales.length} bậc lương. Dữ liệu trùng chức danh sẽ bị cập nhật.`))) return;
            const { error } = await supabase.from('hnm_salary_scales').upsert(newScales, { onConflict: 'job_title' });
            if (error) throw error;
            toast.success(`Import thành công ${newScales.length} bậc lương!`);
            setIsImportModalOpen(false); setActiveTab('scales'); fetchData();
          } else { toast.error("Không tìm thấy dữ liệu hợp lệ."); }
        } catch (err: any) { toast.error("Lỗi đọc file: " + err.message); } finally { setIsProcessingFile(false); }
      };
      reader.readAsArrayBuffer(file);
    } else { toast.error('Nhập từ ảnh chưa kết nối.'); }
  };

  const stats = useMemo(() => ({
    totalNet: payrolls.reduce((sum, p) => sum + Number(p.net_salary || 0), 0),
    totalIns: payrolls.reduce((sum, p) => sum + Number(p.insurance || 0), 0),
    totalOT: payrolls.reduce((sum, p) => sum + Number(p.ot_amount || 0), 0),
    totalHours: payrolls.reduce((sum, p) => sum + Number(p.ot_hours || 0), 0)
  }), [payrolls]);

  const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  const filteredPayrolls = payrolls.filter(p => p.staffInfo?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Calculator className="w-7 h-7 text-blue-600" /> Bảng công & Tính lương</h1>
          <p className="text-slate-500 mt-1 text-sm">Đồng bộ từ Chấm công & Cấu hình Bậc lương vị trí</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input aria-label="Chọn tháng" type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="px-4 py-2 border rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm" />
          <button onClick={() => navigate('/attendance')} className="max-md:min-h-11 px-4 py-2 bg-white border rounded-xl text-sm font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2 shadow-sm"><Clock className="w-4 h-4 text-emerald-600"/> Chấm công</button>
          <button onClick={() => setIsImportModalOpen(true)} className="max-md:min-h-11 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 flex items-center gap-2 shadow-sm"><UploadCloud className="w-4 h-4"/> Import</button>
          
          <button 
            onClick={handleAutoCalculate} 
            disabled={isCalculating} 
            className={`max-md:min-h-11 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition ${
              isCalculating ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <Calculator className={`w-4 h-4 ${isCalculating ? 'animate-spin' : ''}`}/> 
            {isCalculating ? 'Đang tính...' : 'Tính tự động'}
          </button>
        </div>
      </div>

      <div className="flex border-b border-slate-200 mb-6">
        <button onClick={() => setActiveTab('payroll')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'payroll' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>Bảng lương tháng {selectedMonth}</button>
        <button onClick={() => setActiveTab('scales')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'scales' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}><Settings className="w-4 h-4"/> Cấu hình Bậc lương</button>
      </div>

      {activeTab === 'payroll' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 animate-fadeIn">
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-blue-500"><p className="text-sm font-semibold text-slate-500 flex justify-between">TỔNG QUỸ LƯƠNG <Banknote className="w-4 h-4 text-blue-500"/></p><p className="text-2xl font-bold text-blue-600 mt-2">{formatVND(stats.totalNet)}</p></div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-emerald-500"><p className="text-sm font-semibold text-slate-500 flex justify-between">TỔNG TIỀN OT <Users className="w-4 h-4 text-emerald-500"/></p><p className="text-2xl font-bold text-emerald-600 mt-2">{formatVND(stats.totalOT)}</p></div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-amber-500"><p className="text-sm font-semibold text-slate-500 flex justify-between">TỔNG GIỜ OT <Clock className="w-4 h-4 text-amber-500"/></p><p className="text-2xl font-bold text-amber-600 mt-2">{stats.totalHours} giờ</p></div>
            <div className="bg-white p-5 rounded-2xl border shadow-sm border-l-4 border-l-red-500"><p className="text-sm font-semibold text-slate-500 flex justify-between">TỔNG PHẠT <AlertTriangle className="w-4 h-4 text-red-500"/></p><p className="text-2xl font-bold text-red-600 mt-2">{formatVND(stats.totalIns)}</p></div>
          </div>

          <div className="bg-white rounded-2xl border shadow-sm overflow-hidden animate-fadeIn">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <div className="relative w-96"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><input type="text" placeholder="Tìm nhân viên..." className="w-full pl-9 pr-4 py-2 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
              <span className="text-sm font-semibold text-slate-500 bg-white px-3 py-1 rounded-lg border">Tháng {selectedMonth}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-800 text-white">
                  <tr>
                    <th className="px-4 py-4">Nhân viên</th>
                    <th className="px-4 py-4 text-center">Công</th>
                    <th className="px-4 py-4 text-right">Lương CB</th>
                    <th className="px-4 py-4 text-center text-amber-400">Giờ OT</th>
                    <th className="px-4 py-4 text-right text-emerald-400">Tiền OT</th>
                    <th className="px-4 py-4 text-right text-emerald-400">Thực lĩnh</th>
                    <th className="px-4 py-4 text-center">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? <tr><td colSpan={7} className="p-8 text-center"><RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-500"/></td></tr> : filteredPayrolls.length === 0 ? <tr><td colSpan={7} className="p-12 text-center text-slate-400">Chưa có dữ liệu lương. Hãy bấm "Tính tự động".</td></tr> : filteredPayrolls.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{p.staffInfo?.full_name}</div>
                        <div className="text-xs text-slate-500">{p.staffInfo?.employee_code} - {p.staffInfo?.department}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-bold">{p.work_days}</td>
                      <td className="px-4 py-3 text-right text-slate-600">{formatVND(p.base_salary)}</td>
                      <td className="px-4 py-3 text-center font-bold text-amber-600">{p.ot_hours}h</td>
                      <td className="px-4 py-3 text-right text-emerald-600">+{formatVND(p.ot_amount)}</td>
                      <td className="px-4 py-3 text-right font-black text-blue-600 text-base">{formatVND(p.net_salary)}</td>
                      <td className="px-4 py-3 text-center"><button onClick={() => { setSelectedPayroll(p); setIsPayrollModalOpen(true); }} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded"><ChevronRight className="w-5 h-5" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'scales' && (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
            <h3 className="font-bold text-slate-800">Danh mục Bậc lương</h3>
            <button onClick={() => { setEditingScale(null); setScaleForm({ job_title: '', base_salary: 0, allowance: 0, insurance_rate: 10.5 }); setIsScaleModalOpen(true); }} className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 flex items-center gap-2 shadow-sm"><Plus className="w-4 h-4" /> Thêm Bậc lương</button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white"><tr><th className="px-4 py-4">Chức danh</th><th className="px-4 py-4 text-right">Thu nhập thỏa thuận</th><th className="px-4 py-4 text-right">Tổng PC, Hỗ trợ</th><th className="px-4 py-4 text-center">Thao tác</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {salaryScales.map(scale => (
                <tr key={scale.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{scale.job_title}</td>
                  <td className="px-4 py-3 text-right text-blue-600 font-semibold">{formatVND(scale.base_salary)}</td>
                  <td className="px-4 py-3 text-right text-emerald-600">{formatVND(scale.allowance)}</td>
                  <td className="px-4 py-3 text-center"><button onClick={() => { setEditingScale(scale); setScaleForm(scale); setIsScaleModalOpen(true); }} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1"><Edit className="w-4 h-4"/></button><button onClick={() => handleDeleteScale(scale.id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isScaleModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white"><h3 className="font-bold text-lg">{editingScale ? 'Sửa Bậc lương' : 'Thêm Bậc lương'}</h3><button onClick={() => setIsScaleModalOpen(false)}><X className="w-5 h-5" /></button></div>
            <form onSubmit={handleSaveScale} className="p-6 space-y-4">
              <div><label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Chức danh</label><input aria-label="Chức danh" type="text" required value={scaleForm.job_title} onChange={e => setScaleForm({...scaleForm, job_title: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Thu nhập thỏa thuận</label><input aria-label="Thu nhập thỏa thuận" type="number" required value={scaleForm.base_salary} onChange={e => setScaleForm({...scaleForm, base_salary: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div><label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Tổng PC, Hỗ trợ</label><input aria-label="Tổng PC, Hỗ trợ" type="number" value={scaleForm.allowance} onChange={e => setScaleForm({...scaleForm, allowance: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div className="pt-4 flex justify-end gap-2"><button type="button" onClick={() => setIsScaleModalOpen(false)} className="max-md:min-h-11 px-4 py-2 border rounded-lg font-semibold">Hủy</button><button type="submit" className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg">Lưu</button></div>
            </form>
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-700 to-blue-800 px-5 py-4 flex justify-between items-center text-white"><h3 className="font-bold text-lg flex items-center gap-2"><UploadCloud className="w-5 h-5"/> Import Bậc Lương</h3><button onClick={() => setIsImportModalOpen(false)}><X className="w-5 h-5" /></button></div>
            <div className="p-6">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-slate-100 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                {isProcessingFile ? <div className="text-blue-600"><RefreshCw className="w-10 h-10 animate-spin mx-auto mb-3" /><p className="font-semibold">Đang xử lý...</p></div> : <><UploadCloud className="w-12 h-12 text-slate-400 mx-auto mb-3" /><p className="font-bold text-slate-700">Click để chọn file Excel (.xlsx)</p></>}
              </div>
              <input aria-label="Chọn tệp" type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx" className="hidden" />
              <button type="button" onClick={downloadSalaryTemplate} className="max-md:min-h-11 mt-4 w-full rounded-lg border border-blue-300 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Tải mẫu Excel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}