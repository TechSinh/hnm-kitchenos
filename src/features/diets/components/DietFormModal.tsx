import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Diet, DietFormValues } from '../types';
import { Department } from '../../departments/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DietFormValues) => void;
  initialData?: Diet | null;
  isSubmitting: boolean;
  departments: Department[];
}

export default function DietFormModal({ isOpen, onClose, onSubmit, initialData, isSubmitting, departments }: Props) {
  const [formData, setFormData] = useState<DietFormValues>({
    diet_code: '',
    diet_name: '',
    department_id: '',
    status: 'Active',
    description: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        diet_code: String(initialData.diet_code || ''),
        diet_name: String(initialData.diet_name || ''),
        department_id: String(initialData.department_id || ''),
        status: String(initialData.status || 'Active'),
        description: String(initialData.description || ''),
      });
    } else {
      setFormData({ diet_code: '', diet_name: '', department_id: '', status: 'Active', description: '' });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            {initialData ? 'Sửa Chế Độ Ăn' : 'Thêm Chế Độ Ăn'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Chế Độ *</label>
              <input required name="diet_code" value={formData.diet_code} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" placeholder="VD: CD01" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên Chế Độ *</label>
              <input required name="diet_name" value={formData.diet_name} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" placeholder="VD: Ăn mặn" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Khoa Phòng Liên Kết</label>
              <select name="department_id" value={formData.department_id || ''} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white">
                <option value="">-- Không liên kết --</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.department_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
              <select name="status" value={formData.status || 'Active'} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none bg-white">
                <option value="Active">Đang áp dụng (Active)</option>
                <option value="Inactive">Ngưng áp dụng (Inactive)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết</label>
            <textarea name="description" value={formData.description || ''} onChange={handleChange} rows={3} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" placeholder="Nhập ghi chú hoặc hướng dẫn..." />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">Hủy</button>
            <button type="submit" disabled={isSubmitting} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {isSubmitting ? 'Đang lưu...' : 'Lưu lại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}