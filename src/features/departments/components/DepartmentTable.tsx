import { Edit, Trash2 } from 'lucide-react';
import { Department } from '../types';

interface DepartmentTableProps {
  data: Department[];
  onEdit: (item: Department) => void;
  onDelete: (item: Department) => void;
}

export default function DepartmentTable({ data, onEdit, onDelete }: DepartmentTableProps) {
  if (!data || data.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không tìm thấy khoa phòng nào.</div>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-left text-sm text-gray-600">
        <thead className="bg-gray-50 text-xs uppercase text-gray-700">
          <tr>
            <th className="px-6 py-4 font-semibold">Mã Khoa</th>
            <th className="px-6 py-4 font-semibold">Tên Khoa</th>
            <th className="px-6 py-4 font-semibold">Vị trí (Tòa/Tầng)</th>
            <th className="px-6 py-4 font-semibold">Điều dưỡng trưởng</th>
            <th className="px-6 py-4 font-semibold">SĐT</th>
            <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.map((item) => (
            <tr key={item.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 font-medium text-gray-900">{String(item.department_code || '')}</td>
              <td className="px-6 py-4">{String(item.department_name || '')}</td>
              <td className="px-6 py-4">
                {item.building || item.floor ? `${item.building || ''} ${item.floor ? `- ${item.floor}` : ''}`.trim() : '---'}
              </td>
              <td className="px-6 py-4">{String(item.head_nurse || '---')}</td>
              <td className="px-6 py-4">{String(item.phone || '---')}</td>
              <td className="px-6 py-4 text-right">
                <div className="flex justify-end gap-2">
                  <button onClick={() => onEdit(item)} className="max-md:min-h-11 max-md:min-w-11 rounded p-1 text-blue-600 hover:bg-blue-50">
                    <Edit size={18} />
                  </button>
                  <button onClick={() => onDelete(item)} className="max-md:min-h-11 max-md:min-w-11 rounded p-1 text-red-600 hover:bg-red-50">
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
