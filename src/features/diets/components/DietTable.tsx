import { Edit, Trash2 } from 'lucide-react';
import { Diet } from '../types';
import { Department } from '../../departments/types';

interface Props {
  data: Diet[];
  departments: Department[];
  onEdit: (item: Diet) => void;
  onDelete: (item: Diet) => void;
}

export default function DietTable({ data, departments, onEdit, onDelete }: Props) {
  if (!data || data.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không tìm thấy chế độ ăn nào.</div>;
  }

  // Hàm lấy tên khoa phòng từ department_id
  const getDeptName = (id: string | null) => {
    if (!id) return 'Chưa phân bổ';
    const dept = departments.find(d => d.id === id);
    return dept ? dept.department_name : 'Không xác định';
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-left text-sm text-gray-600">
        <thead className="bg-gray-50 text-xs uppercase text-gray-700">
          <tr>
            <th className="px-6 py-4 font-semibold">Mã CĐ</th>
            <th className="px-6 py-4 font-semibold">Tên Chế Độ Ăn</th>
            <th className="px-6 py-4 font-semibold">Khoa Phòng</th>
            <th className="px-6 py-4 font-semibold">Trạng thái</th>
            <th className="px-6 py-4 font-semibold">Mô tả</th>
            <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.map((item) => (
            <tr key={item.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 font-medium text-gray-900">{String(item.diet_code || '')}</td>
              <td className="px-6 py-4 font-medium">{String(item.diet_name || '')}</td>
              <td className="px-6 py-4 text-blue-600 font-medium">{getDeptName(item.department_id)}</td>
              <td className="px-6 py-4">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${item.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                  {item.status || 'N/A'}
                </span>
              </td>
              <td className="px-6 py-4 truncate max-w-[200px]" title={String(item.description || '')}>
                {String(item.description || '---')}
              </td>
              <td className="px-6 py-4 text-right">
                <div className="flex justify-end gap-2">
                  <button onClick={() => onEdit(item)} className="rounded p-1 text-blue-600 hover:bg-blue-50">
                    <Edit size={18} />
                  </button>
                  <button onClick={() => onDelete(item)} className="rounded p-1 text-red-600 hover:bg-red-50">
                    <Trash2 size={18} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}