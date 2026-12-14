import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Department, DepartmentFormValues } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DepartmentFormValues) => void;
  initialData?: Department | null;
  isSubmitting: boolean;
}

export default function DepartmentFormModal({ isOpen, onClose, onSubmit, initialData, isSubmitting }: Props) {
  const [formData, setFormData] = useState<DepartmentFormValues>({
    department_code: '',
    department_name: '',
    building: '',
    floor: '',
    head_nurse: '',
    phone: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        department_code: String(initialData.department_code || ''),
        department_name: String(initialData.department_name || ''),
        building: String(initialData.building || ''),
        floor: String(initialData.floor || ''),
        head_nurse: String(initialData.head_nurse || ''),
        phone: String(initialData.phone || ''),
      });
    } else {
      setFormData({ department_code: '', department_name: '', building: '', floor: '', head_nurse: '', phone: '' });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-800">
            {initialData ? 'Sửa Khoa Phòng' : 'Thêm Khoa Phòng'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Khoa *</label>
              <input required name="department_code" value={formData.department_code} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="VD: K01" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên Khoa *</label>
              <input required name="department_name" value={formData.department_name} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="VD: Khoa Nội" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tòa nhà</label>
              <input name="building" value={formData.building || ''} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="VD: Tòa A" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tầng</label>
              <input name="floor" value={formData.floor || ''} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="VD: Tầng 3" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Trưởng khoa</label>
            <input aria-label="Trưởng khoa" name="head_nurse" value={formData.head_nurse || ''} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
            <input aria-label="Số điện thoại" name="phone" value={formData.phone || ''} onChange={handleChange} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="max-md:min-h-11 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100">Hủy</button>
            <button type="submit" disabled={isSubmitting} className="max-md:min-h-11 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {isSubmitting ? 'Đang lưu...' : 'Lưu lại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
