import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, Save, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export default function ViolationModal({ isOpen, onClose, onSuccess }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    employee_id: '',
    location: '',
    violation_type: '',
    deduction_amount: 0,
    rule_reference: '',
    notes: ''
  });

  // 🟢 LẤY DỮ LIỆU TỪ BẢNG MỚI (hnm_staff_profiles)
  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_staff_profiles')
        .select('id, employee_code, full_name, department')
        .eq('status', 'Active') // Chỉ lấy nhân viên đang làm việc
        .order('full_name', { ascending: true });

      if (error) throw error;
      setEmployees(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách nhân viên:', err);
      toast.error('Không thể tải danh sách nhân viên: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEmployees();
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employee_id || !formData.violation_type) {
      return toast.error('Vui lòng chọn nhân viên và nhập mức phạt!');
    }

    setSaving(true);
    try {
      // Lưu biên bản vào Database (Giả sử bảng tên là hnm_violations)
      // Bạn hãy đổi tên bảng cho đúng với Database của bạn
      const { error } = await supabase.from('hnm_violations').insert([{
        ...formData,
        created_at: new Date().toISOString()
      }]);

      if (error) throw error;
      
      toast.success('Đã lập biên bản vi phạm!');
      onSuccess(); // Callback reload trang cha
      onClose();
      
      // Reset form
      setFormData({
        employee_id: '', location: '', violation_type: '',
        deduction_amount: 0, rule_reference: '', notes: ''
      });
    } catch (err) {
      toast.error('Lỗi khi lưu biên bản: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn">
        
        {/* Header */}
        <div className="bg-slate-800 px-6 py-4 flex justify-between items-center text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" /> Lập Biên bản Vi phạm
          </h2>
          <button onClick={onClose} className="hover:text-red-400 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Chọn Nhân viên (Lấy từ bảng mới) */}
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                Nhân viên vi phạm <span className="text-red-500">*</span>
              </label>
              <select
                name="employee_id"
                value={formData.employee_id}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                disabled={loading}
              >
                <option value="">{loading ? 'Đang tải nhân viên...' : '-- Chọn nhân viên --'}</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name} ({emp.employee_code}) - {emp.department}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Khu vực xảy ra</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="VD: Hầm B1..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                Mức phạt (VNĐ) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="deduction_amount"
                value={formData.deduction_amount}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                Nội dung vi phạm <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="violation_type"
                value={formData.violation_type}
                onChange={handleChange}
                placeholder="VD: Mất tem mác thực phẩm..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Căn cứ quy tắc</label>
              <input
                type="text"
                name="rule_reference"
                value={formData.rule_reference}
                onChange={handleChange}
                placeholder="VD: Quy tắc 01: 100% thực phẩm phải có tem..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú thêm</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="2"
                placeholder="Đã nhắc nhở..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
              ></textarea>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg font-semibold hover:bg-slate-50">
              Hủy
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 bg-red-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-red-700">
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Đang lưu...' : 'Lưu biên bản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}