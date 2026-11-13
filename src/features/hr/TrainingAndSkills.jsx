import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, AlertTriangle, ShieldCheck, 
  Users, Award, RefreshCw, Save
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import ErrorBoundary from '../../components/ErrorBoundary';

export default function TrainingAndSkills() {
  const [activeTab, setActiveTab] = useState('warnings');
  const [loading, setLoading] = useState(true);
  
  const [expiringCerts, setExpiringCerts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [skills, setSkills] = useState([]);
  const [matrixData, setMatrixData] = useState({}); // Lưu cấp độ kỹ năng: matrixData[empId][skillId] = level

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Lấy dữ liệu cảnh báo hết hạn
      const { data: certData, error: certErr } = await supabase.from('v_expiring_certificates').select('*');
      if (!certErr) setExpiringCerts(certData || []);

      // 2. Lấy danh sách nhân viên
      const { data: empData, error: empErr } = await supabase
        .from('employees')
        .select('id, full_name, employee_code')
        .eq('status', 'ACTIVE')
        .order('full_name');
      if (empErr) throw empErr;
      setEmployees(empData || []);

      // 3. Lấy danh mục kỹ năng
      const { data: skillData, error: skillErr } = await supabase.from('skills').select('*').order('name');
      if (skillErr) throw skillErr;
      setSkills(skillData || []);

      // 4. Lấy dữ liệu ma trận kỹ năng
      const { data: matrixDataRes, error: matrixErr } = await supabase.from('employee_skills').select('*');
      if (matrixErr) throw matrixErr;
      
      const matrixObj = {};
      matrixDataRes.forEach(item => {
        if (!matrixObj[item.employee_id]) matrixObj[item.employee_id] = {};
        matrixObj[item.employee_id][item.skill_id] = item.level;
      });
      setMatrixData(matrixObj);

    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Cập nhật cấp độ kỹ năng
  const handleLevelChange = async (employeeId, skillId, newLevel) => {
    // Cập nhật UI ngay lập tức (Optimistic UI)
    setMatrixData(prev => ({
      ...prev,
      [employeeId]: {
        ...(prev[employeeId] || {}),
        [skillId]: newLevel
      }
    }));

    try {
      const { error } = await supabase.from('employee_skills').upsert({
        employee_id: employeeId,
        skill_id: skillId,
        level: newLevel,
        evaluated_date: new Date().toISOString().split('T')[0]
      }, { onConflict: 'employee_id, skill_id' });

      if (error) throw error;
      toast.success("Đã cập nhật kỹ năng!", { duration: 1000 });
    } catch (err) {
      toast.error("Lỗi lưu kỹ năng: " + err.message);
      fetchData(); // Revert nếu lỗi
    }
  };

  const getLevelColor = (level) => {
    switch (level) {
      case '0': return 'bg-slate-100 text-slate-400';
      case '1': return 'bg-amber-100 text-amber-700 font-bold';
      case '2': return 'bg-blue-100 text-blue-700 font-bold';
      case '3': return 'bg-emerald-100 text-emerald-700 font-black';
      default: return 'bg-slate-50 text-slate-300';
    }
  };

  const getLevelText = (level) => {
    switch (level) {
      case '0': return 'Cấp 0';
      case '1': return 'Cấp 1';
      case '2': return 'Cấp 2';
      case '3': return 'Cấp 3';
      default: return '--';
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        
        {/* HEADER */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <GraduationCap className="w-7 h-7 text-indigo-600" /> Đào tạo & Ma trận Kỹ năng
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Quản lý năng lực nhân sự và cảnh báo chứng chỉ sắp hết hạn</p>
          </div>
          <button onClick={fetchData} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 flex items-center gap-2 shadow-sm">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>

        {/* TABS */}
        <div className="flex border-b border-slate-200 mb-6 bg-white rounded-t-xl px-4 pt-2">
          <button 
            onClick={() => setActiveTab('warnings')} 
            className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'warnings' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <AlertTriangle className="w-4 h-4" /> Cảnh báo hết hạn ({expiringCerts.length})
          </button>
          <button 
            onClick={() => setActiveTab('matrix')} 
            className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'matrix' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            <Award className="w-4 h-4" /> Ma trận Kỹ năng
          </button>
        </div>

        {/* TAB 1: CẢNH BÁO HẾT HẠN */}
        {activeTab === 'warnings' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
            <div className="p-4 border-b bg-slate-50 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-rose-500" />
              <h2 className="font-bold text-slate-800">Danh sách chứng chỉ sắp hết hạn (Trong vòng 30 ngày)</h2>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-3">Mã NV</th>
                  <th className="px-4 py-3">Họ tên</th>
                  <th className="px-4 py-3">Loại chứng chỉ</th>
                  <th className="px-4 py-3">Ngày hết hạn</th>
                  <th className="px-4 py-3 text-center">Còn lại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500">Đang tải...</td></tr>
                ) : expiringCerts.length === 0 ? (
                  <tr><td colSpan={5} className="p-12 text-center text-emerald-600 font-semibold"><CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50"/> Tất cả chứng chỉ đều an toàn!</td></tr>
                ) : expiringCerts.map((cert, idx) => (
                  <tr key={idx} className="hover:bg-rose-50/30">
                    <td className="px-4 py-3 font-mono text-slate-600">{cert.employee_code}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{cert.full_name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs font-bold">{cert.certificate_type}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-rose-600">{new Date(cert.expiry_date).toLocaleDateString('vi-VN')}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-black text-rose-600 text-lg">{cert.days_left}</span> ngày
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: MA TRẬN KỸ NĂNG */}
        {activeTab === 'matrix' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-500" />
                <h2 className="font-bold text-slate-800">Ma trận Năng lực Nhân sự</h2>
              </div>
              <div className="flex gap-2 text-xs font-semibold">
                <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded">Cấp 0: Chưa biết</span>
                <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded">Cấp 1: Đang học</span>
                <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">Cấp 2: Làm được</span>
                <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded">Cấp 3: Thành thạo</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-100 text-slate-700 border-b">
                  <tr>
                    <th className="px-4 py-4 sticky left-0 bg-slate-100 z-10 border-r font-bold min-w-[200px]">Nhân viên</th>
                    {skills.map(skill => (
                      <th key={skill.id} className="px-4 py-4 text-center border-r font-semibold text-xs min-w-[120px]">{skill.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {employees.map(emp => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 sticky left-0 bg-white z-10 border-r shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                        <div className="font-bold text-slate-800">{emp.full_name}</div>
                        <div className="text-xs text-slate-500 font-mono">{emp.employee_code}</div>
                      </td>
                      {skills.map(skill => {
                        const currentLevel = matrixData[emp.id]?.[skill.id] || '0';
                        return (
                          <td key={skill.id} className="px-2 py-3 text-center border-r">
                            <select 
                              value={currentLevel}
                              onChange={(e) => handleLevelChange(emp.id, skill.id, e.target.value)}
                              className={`w-full max-w-[100px] mx-auto py-1.5 px-2 rounded-lg text-xs outline-none cursor-pointer border border-transparent focus:border-indigo-300 transition ${getLevelColor(currentLevel)}`}
                            >
                              <option value="0">Cấp 0</option>
                              <option value="1">Cấp 1</option>
                              <option value="2">Cấp 2</option>
                              <option value="3">Cấp 3</option>
                            </select>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </ErrorBoundary>
  );
}

// Icon CheckCircle bị thiếu trong import ở trên, tôi thêm vào đây cho đủ
import { CheckCircle } from 'lucide-react';