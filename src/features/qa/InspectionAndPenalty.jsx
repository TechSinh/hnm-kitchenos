import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, AlertTriangle, Plus, Search, Trash2, X, Save, RefreshCw, 
  Printer
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { confirmAction } from '../../components/ui/ConfirmDialog';

export default function InspectionAndPenalty() {
  const [violations, setViolations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // State cho tính năng in
  const [printTarget, setPrintTarget] = useState(null);

  const [formData, setFormData] = useState({
    employee_id: '',
    location: '',
    violation_type: '',
    deduction_amount: 0,
    rule_reference: '',
    notes: ''
  });

  // ==========================================
  // FETCH DATA (🟢 ĐÃ CẬP NHẬT BẢNG MỚI)
  // ==========================================
  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy danh sách nhân sự từ bảng `employees`
      const { data: staffData, error: staffError } = await supabase
        .from('employees')
        .select('id, employee_code, full_name')
        .eq('status', 'ACTIVE')
        .order('full_name');
      if (staffError) throw staffError;
      setEmployees(staffData || []);

      // 2. Lấy danh sách vi phạm từ bảng `violations`
      const { data: violationData, error: violationError } = await supabase
        .from('violations')
        .select(`
          *,
          employee:employee_id (full_name, employee_code)
        `)
        .order('occurred_at', { ascending: false });
      if (violationError) throw violationError;
      
      // Map dữ liệu để khớp với UI cũ
      const mappedViolations = (violationData || []).map(v => ({
        ...v,
        created_at: v.occurred_at, // Map occurred_at thành created_at cho UI cũ dùng
        violation_type: v.type === 'FOOD_SAFETY' ? v.description : v.description, // Lấy description làm nội dung
      }));
      
      setViolations(mappedViolations);

    } catch (err) {
      console.error(err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ==========================================
  // HANDLERS
  // ==========================================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employee_id || !formData.violation_type) {
      return toast.error('Vui lòng chọn nhân viên và nhập nội dung vi phạm!');
    }

    setSaving(true);
    try {
      // 🟢 CẬP NHẬT: Insert vào bảng `violations` mới
      const { error } = await supabase.from('violations').insert([{
        employee_id: formData.employee_id,
        type: 'FOOD_SAFETY', // Mặc định là lỗi ATTP để kích hoạt Điểm liệt
        description: formData.violation_type,
        location: formData.location,
        deduction_amount: Number(formData.deduction_amount) || 0,
        rule_reference: formData.rule_reference,
        notes: formData.notes
      }]);
      if (error) throw error;

      toast.success('Đã lập biên bản! KPI tháng này của nhân viên đã bị hạ xuống Loại D (Điểm liệt).', { duration: 5000 });
      setIsModalOpen(false);
      setFormData({ employee_id: '', location: '', violation_type: '', deduction_amount: 0, rule_reference: '', notes: '' });
      fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmAction('Bạn có chắc muốn xóa biên bản này?'))) return;
    try {
      const { error: deleteErr } = await supabase.from('violations').delete().eq('id', id);
      if (deleteErr) throw deleteErr;
      toast.success('Đã xóa biên bản!');
      fetchData();
    } catch (err) {
      toast.error('Lỗi xóa: ' + err.message);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredViolations = violations.filter(v => 
    v.employee?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.violation_type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalFines = violations.reduce((sum, v) => sum + Number(v.deduction_amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans relative">
      
      {/* CSS ẨN GIAO DIỆN KHI IN */}
      <style>
        {`
          @media print {
            @page { size: A4 portrait; margin: 20mm 20mm 20mm 30mm; }
            html, body { min-height: 0 !important; background: white !important; }
            body * { visibility: hidden !important; }
            #print-modal, #print-modal * { visibility: visible !important; }
            #print-modal {
              position: absolute !important; inset: 0 auto auto 0 !important;
              display: block !important; width: 100% !important; height: auto !important;
              overflow: visible !important; padding: 0 !important; margin: 0 !important;
              background: white !important; backdrop-filter: none !important;
            }
            #print-modal .no-print { display: none !important; }
            #printable-area {
              position: static !important; width: auto !important; max-width: none !important;
              min-height: 0 !important; height: auto !important; padding: 0 !important;
              margin: 0 !important; background: white !important; color: black !important;
              box-shadow: none !important; font-family: "Times New Roman", Times, serif !important;
              font-size: 12pt !important; line-height: 1.15 !important;
            }
            #printable-area * {
              color: black !important; background: transparent !important;
              box-shadow: none !important; font-family: "Times New Roman", Times, serif !important;
              line-height: 1.15 !important;
            }
            #printable-area h1, #printable-area h2 { font-size: 13pt !important; }
            #printable-area p, #printable-area li { font-size: 12pt !important; }
          }
        `}
      </style>

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="w-7 h-7 text-red-600" /> Nghiệp vụ Kiểm tra & Kỷ luật
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý biên bản vi phạm và mức phạt nhân sự</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="max-md:min-h-11 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 flex items-center gap-2 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" /> Lập biên bản
        </button>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 no-print">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-sm font-semibold text-slate-500 mb-1">Tổng số vụ vi phạm</div>
          <div className="text-2xl font-bold text-slate-800">{violations.length} <span className="text-sm font-normal text-slate-500">vụ</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-sm font-semibold text-slate-500 mb-1">Tổng tiền phạt</div>
          <div className="text-2xl font-bold text-red-600">{totalFines.toLocaleString('vi-VN')} <span className="text-sm font-normal text-slate-500">VNĐ</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="text-sm font-semibold text-slate-500 mb-1">Nhân sự đang hoạt động</div>
          <div className="text-2xl font-bold text-emerald-600">{employees.length} <span className="text-sm font-normal text-slate-500">người</span></div>
        </div>
      </div>

      {/* FILTER & TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="p-4 border-b border-slate-100">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm tên nhân viên, nội dung vi phạm..." 
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Ngày lập</th>
                <th className="px-4 py-3 font-semibold">Nhân viên vi phạm</th>
                <th className="px-4 py-3 font-semibold">Nội dung vi phạm</th>
                <th className="px-4 py-3 font-semibold">Khu vực</th>
                <th className="px-4 py-3 font-semibold text-right">Mức phạt</th>
                <th className="px-4 py-3 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredViolations.length === 0 ? (
                <tr><td colSpan="6" className="p-8 text-center text-slate-500">Chưa có biên bản vi phạm nào.</td></tr>
              ) : (
                filteredViolations.map(v => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{new Date(v.created_at).toLocaleDateString('vi-VN')}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-800">{v.employee?.full_name || 'N/A'}</div>
                      <div className="text-xs text-slate-500">{v.employee?.employee_code}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-700">{v.violation_type}</div>
                      <div className="text-xs text-slate-500 truncate max-w-xs">{v.rule_reference}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{v.location || '-'}</td>
                    <td className="px-4 py-3 text-right font-bold text-red-600">
                      {Number(v.deduction_amount).toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button 
                        onClick={() => setPrintTarget(v)} 
                        className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" 
                        title="In Biên bản"
                      >
                        <Printer className="w-4 h-4"/>
                      </button>
                      <button 
                        onClick={() => handleDelete(v.id)} 
                        className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors" 
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4"/>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LẬP BIÊN BẢN */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 no-print">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[90vh]">
            <div className="bg-slate-800 px-6 py-4 flex justify-between items-center text-white shrink-0">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400" /> Lập Biên bản Vi phạm
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Nhân viên vi phạm <span className="text-red-500">*</span>
                  </label>
                  <select aria-label="Nhân viên vi phạm"
                    name="employee_id"
                    value={formData.employee_id}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none bg-white font-medium"
                    required
                  >
                    <option value="">-- Chọn nhân viên --</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.employee_code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Khu vực xảy ra</label>
                  <input aria-label="Khu vực xảy ra"
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="VD: Hầm B1..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Mức phạt (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input aria-label="Mức phạt (VNĐ)"
                    type="number"
                    name="deduction_amount"
                    value={formData.deduction_amount}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                    Nội dung vi phạm <span className="text-red-500">*</span>
                  </label>
                  <input aria-label="Nội dung vi phạm"
                    type="text"
                    name="violation_type"
                    value={formData.violation_type}
                    onChange={handleChange}
                    placeholder="VD: Mất tem mác thực phẩm..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Căn cứ quy tắc</label>
                  <input aria-label="Căn cứ quy tắc"
                    type="text"
                    name="rule_reference"
                    value={formData.rule_reference}
                    onChange={handleChange}
                    placeholder="VD: Quy tắc 01: 100% thực phẩm phải có tem..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú thêm</label>
                  <textarea aria-label="Ghi chú thêm"
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="2"
                    placeholder="Đã nhắc nhở..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 px-4 py-2 border border-slate-300 rounded-lg font-semibold hover:bg-slate-50 transition-colors">
                  Hủy
                </button>
                <button type="submit" disabled={saving} className="max-md:min-h-11 px-4 py-2 bg-red-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-red-700 transition-colors">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {saving ? 'Đang lưu...' : 'Lưu biên bản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IN BIÊN BẢN RĂN ĐE (A4 PRINT VIEW) */}
      {printTarget && (
        <div id="print-modal" className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 overflow-y-auto">
          
          <div className="no-print fixed top-4 right-4 flex gap-2 z-50">
            <button 
              onClick={() => setPrintTarget(null)} 
              className="max-md:min-h-11 px-4 py-2 bg-slate-700 text-white rounded-lg shadow-lg font-semibold hover:bg-slate-600 transition flex items-center gap-2"
            >
              <X className="w-5 h-5" /> Đóng
            </button>
            <button 
              onClick={handlePrint} 
              className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg shadow-lg font-semibold hover:bg-blue-700 transition flex items-center gap-2 animate-bounce"
            >
              <Printer className="w-5 h-5" /> In Ngay
            </button>
          </div>

          <div className="bg-white w-full max-w-[210mm] min-h-[297mm] p-10 md:p-16 shadow-2xl text-slate-900 my-8" id="printable-area">
            
            <div className="text-center mb-8">
              <h3 className="font-bold text-lg uppercase">Công ty Cổ phần TM Hoàng Nhật Minh</h3>
              <h3 className="font-bold text-lg uppercase mb-4">Bộ phận Bếp ăn Bệnh viện Bạch Mai CS2</h3>
              <div className="border-t border-black w-32 mx-auto mb-4"></div>
              
              <h1 className="text-2xl font-black uppercase mb-1">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h1>
              <h2 className="text-lg font-bold mb-6">Độc lập - Tự do - Hạnh phúc</h2>
              
              <div className="border-b-2 border-black w-48 mx-auto mb-8"></div>
              
              <h1 className="text-3xl font-black text-red-600 uppercase tracking-wider mb-2">BIÊN BẢN XỬ LÝ KỶ LUẬT</h1>
              <p className="italic text-sm">(Lập ngày {new Date(printTarget.created_at).toLocaleDateString('vi-VN')})</p>
            </div>

            <div className="space-y-4 text-base leading-relaxed">
              <p><strong>Hôm nay, ngày {new Date(printTarget.created_at).getDate()} tháng {new Date(printTarget.created_at).getMonth() + 1} năm {new Date(printTarget.created_at).getFullYear()}, tại Văn phòng Ban Quản lý Bếp ăn.</strong></p>
              <p><strong>Chúng tôi gồm:</strong></p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Đại diện Ban Giám Đốc / Quản lý:</strong> Ông/Bà ...........................................</li>
                <li><strong>Nhân viên vi phạm:</strong> <span className="font-bold text-lg">{printTarget.employee?.full_name || '...................................'}</span></li>
                <li><strong>Mã nhân viên:</strong> {printTarget.employee?.employee_code || '..............'}</li>
              </ul>

              <p className="mt-6"><strong>Nội dung sự việc:</strong></p>
              <div className="p-4 bg-slate-50 border border-slate-300 rounded text-lg font-medium">
                Nhân viên đã vi phạm nội quy/quy định của Công ty với lỗi: <span className="text-red-600 font-bold">"{printTarget.violation_type}"</span>
              </div>
              
              <ul className="list-disc pl-6 space-y-2 mt-4">
                <li><strong>Khu vực xảy ra:</strong> {printTarget.location || 'Không xác định'}</li>
                <li><strong>Căn cứ quy định:</strong> {printTarget.rule_reference || 'Theo quy định chung của công ty'}</li>
                {printTarget.notes && <li><strong>Ghi chú/Ghi nhận:</strong> {printTarget.notes}</li>}
              </ul>

              <p className="mt-6 font-bold text-lg">
                Hình thức xử lý: Phạt tiền <span className="text-red-600 text-2xl">{Number(printTarget.deduction_amount).toLocaleString('vi-VN')} VNĐ</span>
              </p>

              <p className="mt-6 italic text-sm">
                Yêu cầu nhân viên nghiêm túc rút kinh nghiệm, khắc phục hậu quả. Nếu tái phạm, Công ty sẽ áp dụng các hình thức kỷ luật cao hơn theo quy định của Bộ luật Lao động hiện hành.
              </p>
              <p>Biên bản được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau./.</p>
            </div>

            <div className="flex justify-between mt-16 text-center">
              <div className="w-1/2">
                <h3 className="font-bold mb-1 uppercase">Người vi phạm</h3>
                <p className="italic text-sm mb-16">(Ký và ghi rõ họ tên)</p>
              </div>
              <div className="w-1/2">
                <h3 className="font-bold mb-1 uppercase">Đại diện Quản lý</h3>
                <p className="italic text-sm mb-16">(Ký và ghi rõ họ tên)</p>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}