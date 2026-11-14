import React, { useState, useEffect, useMemo } from 'react';
import { GraduationCap, Plus, AlertTriangle, Loader2, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const SKILLS = [
  { code: 'SKILL_SO_CHE', name: 'Sơ chế' },
  { code: 'SKILL_BEP_CHINH', name: 'Bếp chính' },
  { code: 'SKILL_BENH_LY', name: 'Suất ăn bệnh lý' },
  { code: 'SKILL_POS', name: 'Thu ngân / POS' }
];

export default function SkillMatrix() {
  const [employees, setEmployees] = useState([]);
  const [matrix, setMatrix] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form thêm kỹ năng
  const [form, setForm] = useState({ employee_id: '', skill_code: '', proficiency_level: 1 });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resEmp, resMatrix] = await Promise.all([
        supabase.from('hnm_employees').select('employee_id, full_name, position_title').eq('status', 'ACTIVE').order('full_name'),
        supabase.from('hnm_skill_matrix').select('*')
      ]);
      if (resEmp.error) throw resEmp.error;
      if (resMatrix.error) throw resMatrix.error;
      setEmployees(resEmp.data || []);
      setMatrix(resMatrix.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!form.employee_id || !form.skill_code) return toast.warning("Chọn nhân viên và kỹ năng!");
    
    setSaving(true);
    try {
      const { error } = await supabase.from('hnm_skill_matrix').upsert({
        employee_id: form.employee_id,
        skill_code: form.skill_code,
        proficiency_level: Number(form.proficiency_level),
        last_evaluated_date: new Date().toISOString().split('T')[0]
      }, { onConflict: 'employee_id, skill_code' });

      if (error) throw error;
      toast.success("Đã cập nhật ma trận kỹ năng!");
      fetchData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Hàm lấy cấp độ kỹ năng của 1 nhân viên
  const getLevel = (empId, skillCode) => {
    const record = matrix.find(m => m.employee_id === empId && m.skill_code === skillCode);
    return record ? record.proficiency_level : 0;
  };

  // Cảnh báo rủi ro "Độc canh" (Skill nào có < 2 người đạt cấp 3+)
  const bottleneckSkills = useMemo(() => {
    return SKILLS.filter(skill => {
      const experts = matrix.filter(m => m.skill_code === skill.code && m.proficiency_level >= 3);
      return experts.length < 2;
    });
  }, [matrix]);

  if (loading) return <div className="p-10 text-center"><Loader2 className="animate-spin mx-auto text-blue-500" /></div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <GraduationCap className="text-blue-600 w-7 h-7" /> Ma trận Kỹ năng Đa nhiệm (ĐT.02)
          </h1>
          <p className="text-sm text-slate-500 mt-1">Quản lý năng lực nhân sự theo 4 cấp độ (1: Mới - 4: Chuyên gia).</p>
        </div>
      </div>

      {/* Cảnh báo Độc canh */}
      {bottleneckSkills.length > 0 && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <div>
            <p className="font-bold text-lg">CẢNH BÁO RỦI RO ĐỘC CANH!</p>
            <p className="text-sm">Các vị trí sau có ít hơn 2 nhân sự đạt Cấp 3 (Thành thạo): <strong>{bottleneckSkills.map(s => s.name).join(', ')}</strong>. Cần đào tạo chéo ngay để tránh gián đoạn vận hành.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* CỘT TRÁI: FORM THÊM KỸ NĂNG */}
        <div className="lg:col-span-1 bg-white p-5 rounded-xl shadow-sm border h-fit">
          <h2 className="font-bold text-slate-800 mb-4">Cập nhật Kỹ năng</h2>
          <form onSubmit={handleAddSkill} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">Nhân viên</label>
              <select value={form.employee_id} onChange={e => setForm({...form, employee_id: e.target.value})} className="w-full mt-1 p-2 border rounded-lg text-sm">
                <option value="">-- Chọn NV --</option>
                {employees.map(emp => <option key={emp.employee_id} value={emp.employee_id}>{emp.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">Kỹ năng</label>
              <select value={form.skill_code} onChange={e => setForm({...form, skill_code: e.target.value})} className="w-full mt-1 p-2 border rounded-lg text-sm">
                <option value="">-- Chọn Kỹ năng --</option>
                {SKILLS.map(skill => <option key={skill.code} value={skill.code}>{skill.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">Cấp độ (1-4)</label>
              <select value={form.proficiency_level} onChange={e => setForm({...form, proficiency_level: e.target.value})} className="w-full mt-1 p-2 border rounded-lg text-sm font-bold">
                <option value="1">Cấp 1: Mới tiếp nhận</option>
                <option value="2">Cấp 2: Cơ bản</option>
                <option value="3">Cấp 3: Thành thạo độc lập</option>
                <option value="4">Cấp 4: Chuyên gia (Mentor)</option>
              </select>
            </div>
            <button type="submit" disabled={saving} className="w-full py-2 bg-blue-600 text-white rounded-lg font-bold flex justify-center gap-2 hover:bg-blue-700">
              {saving ? <Loader2 className="animate-spin w-4 h-4"/> : <Save className="w-4 h-4"/>} Lưu
            </button>
          </form>
        </div>

        {/* CỘT PHẢI: BẢNG MA TRẬN */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="p-4 bg-slate-800 text-white font-bold">Bảng Ma trận Kỹ năng</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-100 text-slate-600 border-b">
                <tr>
                  <th className="p-3 border-r">Nhân viên</th>
                  {SKILLS.map(skill => (
                    <th key={skill.code} className="p-3 text-center border-r">{skill.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map(emp => (
                  <tr key={emp.employee_id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold border-r">
                      {emp.full_name}
                      <span className="block text-xs text-slate-400 font-normal">{emp.position_title}</span>
                    </td>
                    {SKILLS.map(skill => {
                      const level = getLevel(emp.employee_id, skill.code);
                      let colorClass = 'bg-slate-100 text-slate-400';
                      if (level === 1) colorClass = 'bg-rose-100 text-rose-700';
                      if (level === 2) colorClass = 'bg-amber-100 text-amber-700';
                      if (level === 3) colorClass = 'bg-emerald-100 text-emerald-700';
                      if (level === 4) colorClass = 'bg-blue-100 text-blue-700 font-black';
                      
                      return (
                        <td key={skill.code} className="p-3 text-center border-r">
                          {level > 0 ? (
                            <span className={`px-2 py-1 rounded text-xs font-bold ${colorClass}`}>Cấp {level}</span>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}