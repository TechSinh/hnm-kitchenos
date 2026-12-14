import { useEffect, useState } from 'react';
import { X, Save, Utensils } from 'lucide-react';
import { Diet, DietFormValues } from '../types';
import { Department } from '../../departments/types';

export const KITCHEN_STATIONS = [
  'Tổ Cơm & Bệnh lý thường (Bếp B1)',
  'Tổ Cháo & Súp bệnh lý (Bếp B1)',
  'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
  'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DietFormValues & { unit_price?: number; kitchen_station?: string }) => void;
  initialData?: (Diet & { unit_price?: number | null; kitchen_station?: string | null }) | null;
  isSubmitting: boolean;
  departments: Department[];
}

export default function DietFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting,
  departments,
}: Props) {
  const [formData, setFormData] = useState<
    DietFormValues & { unit_price: number; kitchen_station: string }
  >({
    diet_code: '',
    diet_name: '',
    unit_price: 30700,
    kitchen_station: KITCHEN_STATIONS[0],
    department_id: '',
    status: 'Active',
    description: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        diet_code: String(initialData.diet_code || ''),
        diet_name: String(initialData.diet_name || ''),
        unit_price: Number(initialData.unit_price ?? 30700) || 0,
        kitchen_station: String(initialData.kitchen_station || KITCHEN_STATIONS[0]),
        department_id: String(initialData.department_id || ''),
        status: String(initialData.status || 'Active'),
        description: String(initialData.description || ''),
      });
    } else {
      setFormData({
        diet_code: '',
        diet_name: '',
        unit_price: 30700,
        kitchen_station: KITCHEN_STATIONS[0],
        department_id: '',
        status: 'Active',
        description: '',
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      unit_price: Math.max(0, Number(formData.unit_price) || 0),
      kitchen_station: formData.kitchen_station || KITCHEN_STATIONS[0],
    });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'unit_price' ? Math.max(0, Number(value) || 0) : value,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="bg-slate-900 px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold">
                {initialData ? 'Cập nhật Chế Độ Ăn Bệnh Lý' : 'Thêm Chế Độ Ăn Bệnh Lý'}
              </h2>
              <p className="text-xs text-slate-300">
                Khai báo mã chế độ, đơn giá & tổ bếp phụ trách khớp phiếu báo ăn
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-300 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="text-xs font-black uppercase tracking-wide text-slate-600">
              1. Mã & Tên Chế Độ Ăn
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mã Chế Độ *</label>
                <input aria-label="Mã Chế Độ"
                  required
                  name="diet_code"
                  value={formData.diet_code}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono font-bold uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="VD: HP01A-15 hoặc BT01-11"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên Chế Độ *</label>
                <input aria-label="Tên Chế Độ"
                  required
                  name="diet_name"
                  value={formData.diet_name}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="VD: Dinh dưỡng bơm xông phụ chiều"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-3">
            <div className="text-xs font-black uppercase tracking-wide text-amber-900">
              2. Đơn giá & Tổ bếp phụ trách
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Đơn giá (đ) *</label>
                <input aria-label="Đơn giá (đ)"
                  required
                  type="number"
                  min="0"
                  step="100"
                  name="unit_price"
                  value={formData.unit_price}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-mono font-black text-emerald-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="VD: 27700 hoặc 30700"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tổ bếp phụ trách *</label>
                <select aria-label="Tổ bếp phụ trách"
                  name="kitchen_station"
                  value={formData.kitchen_station}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {KITCHEN_STATIONS.map((station) => (
                    <option key={station} value={station}>
                      {station}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Khoa Phòng Liên Kết</label>
              <select aria-label="Khoa Phòng Liên Kết"
                name="department_id"
                value={formData.department_id || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- Không liên kết (Dùng chung) --</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.department_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Trạng thái</label>
              <select aria-label="Trạng thái"
                name="status"
                value={formData.status || 'Active'}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Active">Đang áp dụng (Active)</option>
                <option value="Inactive">Ngừng áp dụng (Inactive)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả chi tiết / Định mức</label>
            <textarea aria-label="Mô tả chi tiết / Định mức"
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Nhập ghi chú hoặc định mức dinh dưỡng (Kcal, P, L, G)..."
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t">
            <button
              type="button"
              onClick={onClose}
              className="max-md:min-h-11 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="max-md:min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2 text-sm font-bold text-white shadow disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {isSubmitting ? 'Đang lưu...' : 'Lưu lại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

